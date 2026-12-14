"""Computation of various metrics"""

import os
from collections import Counter
from datetime import datetime, timedelta, timezone

from peewee import SQL, NodeList, fn
from sentry_sdk import capture_message as emit_sentry_message

from ...cli.service import ServiceBase
from ...enums import HumanGender, TaggableObjectType
from ...models.definitions.base import Base
from ...models.definitions.beneficiary import Beneficiary
from ...models.definitions.box import Box
from ...models.definitions.history import DbChangeHistory
from ...models.definitions.location import Location
from ...models.definitions.organisation import Organisation
from ...models.definitions.services_relation import ServicesRelation
from ...models.definitions.tags_relation import TagsRelation
from ...models.definitions.transaction import Transaction
from ...models.definitions.user import User
from ...models.definitions.usergroup import Usergroup
from ...models.utils import HISTORY_CREATION_MESSAGE, HISTORY_DELETION_MESSAGE, utcnow
from ...utils import in_production_environment


def _build_range_filter(field, *, low, high):
    """Construct filter for range on specified model field, if at least one of `low` or
    `high` is given.
    Otherwise return True for non-effective filtering.
    """
    filter_ = True
    if low and high:
        filter_ = field.between(low, high)
    elif low:
        filter_ = field > low
    elif high:
        filter_ = field < high
    return filter_


def compute_number_of_families_served(*, organisation_id, after, before):
    """Construct filter for date range, if at least one of `after` or `before` is given.
    Compute number of families managed by `organisation_id` that were served in that
    date range (default to all time).
    """
    date_filter = _build_range_filter(Transaction.created_on, low=after, high=before)
    return (
        # Transactions are always assigned to the family head
        Transaction.select(Transaction.beneficiary.distinct())
        .join(Beneficiary)
        .join(Base)
        .where(
            Base.organisation == organisation_id,
            date_filter,
            Transaction.amount > 0,
        )
        # Multiple transactions for one checkout should be counted once
        .group_by(Transaction.beneficiary, Transaction.created_on)
        .count()
    )


def compute_number_of_sales(*, organisation_id, after, before):
    """Construct filter for date range, if at least one of `after` or `before` is given.
    Compute number of sales performed by `organisation_id` in that date range (default
    to all time).
    """
    date_filter = _build_range_filter(Transaction.created_on, low=after, high=before)
    return (
        Transaction.select(fn.sum(Transaction.amount))
        .join(Beneficiary)
        .join(Base)
        .where(
            (date_filter)
            & (Base.organisation == organisation_id)
            & (Transaction.value >= 0)
        )
        .scalar()  # returns None if no Transactions selected
        or 0
    )


def exclude_test_organisation():
    if in_production_environment():
        return (Organisation.id != 1) | Organisation.id.is_null()
    return True


def number_of_boxes_created_between(start, end):
    return _number_of_boxes_or_items_created_between(start, end)


def number_of_items_in_boxes_created_between(start, end):
    return _number_of_boxes_or_items_created_between(start, end, items_number=True)


def _number_of_boxes_or_items_created_between(start, end, items_number=False):
    if items_number:
        # NULL item counts (boxes with no items recorded) are treated as 0 via COALESCE
        field = fn.COALESCE(fn.SUM(Box.number_of_items), 0)
    else:
        field = fn.COUNT(Box.id)
    return (
        Box.select(
            Organisation.id.alias("organisation_id"),
            Organisation.name.alias("organisation_name"),
            Base.id.alias("base_id"),
            Base.name.alias("base_name"),
            field.alias("number"),
        )
        .join(Location)
        .join(Base)
        .join(Organisation)
        .where(
            Box.created_on >= start,
            Box.created_on <= end,
            exclude_test_organisation(),
        )
        .group_by(Organisation.id, Base.id)
    ).dicts()


def number_of_beneficiaries_registered_between(start, end):
    # Beneficiaries might be hard-deleted from the people table, hence we have to use
    # the history table for reliable information about their creation. However some
    # beneficiaries might have been directly imported into the DB without creating
    # history entries, we then fallback to using Beneficiary.created_on. Unfortunately,
    # if these beneficiaries are fully-deleted, we lose their information and the
    # statistic becomes imprecise. A fix will come with https://trello.com/c/SYHi6Rj8
    RegisteredBeneficiaries = (
        DbChangeHistory.select(DbChangeHistory.record_id.alias("id")).where(
            DbChangeHistory.table_name == Beneficiary._meta.table_name,
            DbChangeHistory.change_date >= start,
            DbChangeHistory.change_date <= end,
            DbChangeHistory.changes == HISTORY_CREATION_MESSAGE,
        )
    ) | (
        # created acc. to people table (contains info for some beneficiaries
        # directly imported to the DB but misses permanently deleted beneficiaries)
        Beneficiary.select(Beneficiary.id).where(
            Beneficiary.created_on >= start,
            Beneficiary.created_on <= end,
        )
    )
    return (
        Beneficiary.select(
            Organisation.id.alias("organisation_id"),
            Organisation.name.alias("organisation_name"),
            Base.id.alias("base_id"),
            Base.name.alias("base_name"),
            fn.COUNT(RegisteredBeneficiaries.c.id).alias("number"),
        )
        .from_(RegisteredBeneficiaries)
        .left_outer_join(
            Beneficiary, on=(Beneficiary.id == RegisteredBeneficiaries.c.id)
        )
        .left_outer_join(Base)
        .left_outer_join(Organisation)
        .where(exclude_test_organisation())
        .group_by(Organisation.id, Base.id)
        .order_by(Organisation.id, Base.id)
    ).dicts()


def number_of_beneficiaries_reached_between(start, end):
    # Return UNION of five sources of beneficiaries reached in given time span
    # Known issues with this statistic as of 2025.12.15:
    # - Deleted bene's create issues in the transactions table (NULL people_id for free
    #   shop checkouts)
    # - Deleted bene's are not associated with a base (creates attribution errors)
    # - Does not account for the case where there are special free shop distributions
    #   for children (around 3% of total transactions)
    # - There are 19 beneficiaries who have themselves as both a child and head of the
    #   family, and we did not identify the error in the data capture yet (last case was
    #   in 2023).
    # Though the DbChangeHistory, Transaction, ServicesRelation models have one-to-many
    # relationships with Beneficiary we don't have to use DISTINCT because UNION takes
    # care of removing the duplicates
    ReachedBeneficiaries = (
        (
            # created/edited (persistently logged in history table)
            DbChangeHistory.select(DbChangeHistory.record_id.alias("id")).where(
                DbChangeHistory.table_name == Beneficiary._meta.table_name,
                DbChangeHistory.change_date >= start,
                DbChangeHistory.change_date <= end,
                # Exclude "Record deleted [by dailyroutine|without undelete]"
                ~DbChangeHistory.changes.startswith(HISTORY_DELETION_MESSAGE),
            )
        )
        | (
            # created acc. to people table (contains info for some beneficiaries
            # directly imported to the DB but misses permanently deleted beneficiaries)
            Beneficiary.select(Beneficiary.id).where(
                Beneficiary.created_on >= start,
                Beneficiary.created_on <= end,
            )
        )
        | (
            # involved in transactions (family heads)
            Transaction.select(Transaction.beneficiary.alias("id")).where(
                Transaction.created_on >= start,
                Transaction.created_on <= end,
                Transaction.amount > 0,
                # Exclude transactions of permanently deleted beneficiaries
                Transaction.beneficiary.is_null(False),
            )
        )
        | (
            # indirectly involved in transactions (family members)
            Beneficiary.select(Beneficiary.id).where(
                fn.EXISTS(
                    Transaction.select().where(
                        Transaction.beneficiary == Beneficiary.family_head,
                        Transaction.created_on >= start,
                        Transaction.created_on <= end,
                        Transaction.amount > 0,
                    )
                ),
                # Filter out beneficiaries registered as their own family heads
                Beneficiary.id != Beneficiary.family_head,
            )
        )
        | (
            # involved in services
            # If a beneficiary is registered twice for the same service than you have
            # the same pair of beneficiary/service but a different created_on
            ServicesRelation.select(ServicesRelation.beneficiary.alias("id")).where(
                ServicesRelation.created_on >= start,
                ServicesRelation.created_on <= end,
            )
        )
        | (
            TagsRelation.select(TagsRelation.object_id.alias("id")).where(
                TagsRelation.object_type == TaggableObjectType.Beneficiary,
                TagsRelation.created_on >= start,
                TagsRelation.created_on <= end,
            )
        )
    )
    return (
        Beneficiary.select(
            Organisation.id.alias("organisation_id"),
            Organisation.name.alias("organisation_name"),
            Base.id.alias("base_id"),
            Base.name.alias("base_name"),
            fn.COUNT(ReachedBeneficiaries.c.id).alias("number"),
        )
        .from_(ReachedBeneficiaries)
        .left_outer_join(Beneficiary, on=(Beneficiary.id == ReachedBeneficiaries.c.id))
        .left_outer_join(Base)
        .left_outer_join(Organisation)
        .where(exclude_test_organisation())
        .group_by(Organisation.id, Base.id)
    ).dicts()


def compute_total(data):
    return sum(row["number"] for row in data)


def get_time_span(
    *,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
    duration_days: int | None = None,
) -> tuple[datetime, datetime]:
    """
    Calculates a time span (start_date, end_date) given one or two of three possible
    inputs.

    :param start_date: The start date (earlier than the end date)
    :param end_date: The end date
    :param duration_days: The duration in days (integer).
    :return: A tuple (calculated_start_date, calculated_end_date).
    :raises ValueError: If insufficient or contradictory arguments are provided.
    """
    # 1. Start and End Date are provided (Highest Priority)
    if start_date and end_date:
        if start_date > end_date:
            raise ValueError("Start date cannot be after the end date.")
        return (start_date, end_date)

    # 2. Start Date and Duration are provided
    elif start_date and duration_days is not None:
        if duration_days < 0:
            raise ValueError("Duration cannot be negative.")
        calculated_end_date = start_date + timedelta(days=duration_days)
        return (start_date, calculated_end_date)

    # 3. End Date and Duration are provided
    elif end_date and duration_days is not None:
        if duration_days < 0:
            raise ValueError("Duration cannot be negative.")
        calculated_start_date = end_date - timedelta(days=duration_days)
        return (calculated_start_date, end_date)

    # 4. Only Duration provided, end date defaults to today
    elif duration_days is not None:
        if duration_days < 0:
            raise ValueError("Duration cannot be negative.")
        end_date = utcnow()
        calculated_start_date = end_date - timedelta(days=duration_days)
        return (calculated_start_date, end_date)

    # 5. Only Start Date provided, end date defaults to today
    elif start_date is not None:
        start_date = start_date.replace(tzinfo=timezone.utc)
        end_date = utcnow()
        if start_date > end_date:
            raise ValueError("Start date cannot be after the end date.")
        return (start_date, end_date)

    # 5. Insufficient parameters
    else:
        raise ValueError("Insufficient arguments")


def get_data_for_number_of_logged_in_users(end_date):
    """Find users who logged in within the last two years by querying the Auth0
    management API.

    Returns a list with a single value:
        - `users` is a list of user dictionaries returned by Auth0, each
          containing "last_login" (as a datetime) and "organisation_id"
    On error while querying Auth0, returns empty lists to allow callers to safely skip
    processing in that iteration without failing the cron job.
    """
    domain = os.environ["AUTH0_MANAGEMENT_API_DOMAIN"]
    client_id = os.environ["AUTH0_MANAGEMENT_API_CLIENT_ID"]
    secret = os.environ["AUTH0_MANAGEMENT_API_CLIENT_SECRET"]

    auth0_service = ServiceBase.connect(
        domain=domain, client_id=client_id, secret=secret
    )

    two_years_ago = end_date - timedelta(days=2 * 365)
    query = f"last_login:[{two_years_ago.isoformat()} TO *]"
    fields = ["app_metadata", "last_login"]
    try:
        users = auth0_service.get_users(query=query, fields=fields)
    except Exception as e:
        emit_sentry_message(f"Error querying Auth0 user data: {e}", level="warning")
        return [[]]

    valid_users = []
    for user in users:
        last_login = user.get("last_login")
        app_metadata = user.get("app_metadata", {})
        org_id = app_metadata.get("organisation_id")
        if org_id:
            try:
                org_id = int(org_id)
            except (ValueError, TypeError):
                continue
            valid_users.append({"last_login": last_login, "organisation_id": org_id})

    return [valid_users]


def _get_organisation_base_info(earliest_deleted_on, org_ids):
    """Fetch organisation and base data from database.

    For multi-base organisations, the base with smallest ID serves as base_id, and
    the concatenated base names (of bases active within the last year) are
    base_name.
    """
    return {
        row["organisation_id"]: row
        for row in (
            Organisation.select(
                Organisation.id.alias("organisation_id"),
                Organisation.name.alias("organisation_name"),
                fn.MIN(Base.id).alias("base_id"),
                fn.GROUP_CONCAT(NodeList((Base.name, SQL("ORDER BY"), Base.id))).alias(
                    "base_name"
                ),
            )
            .left_outer_join(Base)
            .where(
                Organisation.id << org_ids,
                Base.deleted_on.is_null() | (Base.deleted_on >= earliest_deleted_on),
                exclude_test_organisation(),
            )
            .group_by(Organisation.id)
        ).dicts()
    }


def number_of_logged_in_users_between(start, end, users):
    """Compute number of logged-in users per organisation between start and end dates.

    Returns a list of dicts with organisation ID, organisation name, base ID,
    base name, and number of users logged in.

    IMPORTANT NOTE: although this function takes an `end` parameter (for keeping the
    same call signature as the other metric functions), it ONLY provides correct output
    if `end` is the current moment. This is due to lacking historical login information
    of users (we only have the latest login-date available).
    """
    # Filter users by last_login date range
    filtered_users = [user for user in users if start <= user["last_login"] <= end]

    # Count users by organisation ID
    user_counts = Counter(user["organisation_id"] for user in filtered_users)
    org_ids = list(user_counts.keys())

    # Note: For multi-base organisations, it's not directly possible to determine the
    # base that the user was logged in to.
    one_year_ago = end - timedelta(days=365)
    org_base_info = _get_organisation_base_info(one_year_ago, org_ids)

    # Build result with user counts (default to 0 for organisations not present among
    # filtered users)
    result = []
    for org_id, row in org_base_info.items():
        result.append(row | {"number": user_counts[org_id]})
    return result


def number_of_active_users_between(start, end):
    """Compute number of active users per organisation between start and end dates.
    "Active" means creating or modifying boxes, beneficiaries, products, and other
    entities, as logged in the history table.

    Returns a list of dicts with organisation ID, organisation name, base ID,
    base name, and number of users being active.

    For multi-base organisations, it's not possible to determine the base which the
    user was active in (see also _get_organisation_base_info docstring above).
    """
    ActiveUsers = (
        DbChangeHistory.select(DbChangeHistory.user.alias("user_id"))
        .where(
            DbChangeHistory.user.is_null(False),
            DbChangeHistory.change_date >= start,
            DbChangeHistory.change_date <= end,
        )
        .group_by(DbChangeHistory.user)
    )

    # Step 1: count distinct active users per organisation, WITHOUT joining Base.
    # User -> Usergroup -> Organisation is a many-to-one chain, so no fan-out occurs
    # here and no .distinct() is required on the user count.
    user_counts = {
        row["organisation_id"]: row["number"]
        for row in (
            DbChangeHistory.select(
                Organisation.id.alias("organisation_id"),
                fn.COUNT(ActiveUsers.c.user_id).alias("number"),
            )
            .from_(ActiveUsers)
            .left_outer_join(User, on=(User.id == ActiveUsers.c.user_id))
            .left_outer_join(Usergroup)
            .left_outer_join(Organisation)
            .where(exclude_test_organisation())
            .group_by(Organisation.id)
        ).dicts()
    }
    org_ids = list(user_counts.keys())

    # Step 2: fetch base info per organisation independently (no join to users), so
    # the one-to-many Organisation -> Base relationship can't multiply user rows.
    one_year_ago = end - timedelta(days=365)
    org_base_info = _get_organisation_base_info(one_year_ago, org_ids)

    # Step 3: merge the two results by organisation_id.
    result = []
    for org_id, row in org_base_info.items():
        result.append(
            {
                "organisation_id": org_id,
                "organisation_name": row.get("organisation_name"),
                "base_id": row.get("base_id"),
                "base_name": row.get("base_name"),
                "number": user_counts.get(org_id, 0),
            }
        )
    return result


def beneficiary_figures(base_id):
    # Family head gender (select first row even though there's only one in total)
    gender_distribution = (
        Beneficiary.select(
            fn.IFNULL(
                fn.SUM(fn.IF(Beneficiary.gender == HumanGender.Male, 1, 0)), 0
            ).alias("Male"),
            fn.IFNULL(
                fn.SUM(fn.IF(Beneficiary.gender == HumanGender.Female, 1, 0)), 0
            ).alias("Female"),
            fn.IFNULL(
                fn.SUM(fn.IF(Beneficiary.gender == HumanGender.Diverse, 1, 0)), 0
            ).alias("Diverse"),
        )
        .where(Beneficiary.family_head.is_null(), Beneficiary.base == base_id)
        .dicts()
    )[0]
    # Select largest (order by value which is at index 1 of every key-value pair)
    gender_majority = max(gender_distribution.items(), key=lambda kv: kv[1])[0]

    # Average family size
    number_of_family_heads = sum(gender_distribution.values())
    number_of_beneficiaries = (
        Beneficiary.select().where(Beneficiary.base == base_id).count()
    )

    if number_of_family_heads == 0:
        return {
            "major_family_head_gender": HumanGender.Diverse,
            "major_family_head_gender_percentage": 0.0,
            "average_family_size": 0.0,
            "average_items_per_visit_per_beneficiary": 0.0,
            "average_total_items_per_beneficiary": 0.0,
            "new_registrations_last_30_days": 0,
            "percentage_without_freeshop_visit_last_90_days": 0.0,
        }

    # Freeshop figures
    Visits = (
        Transaction.select(
            fn.SUM(Transaction.amount).alias("number_of_items"),
            Transaction.beneficiary.alias("beneficiary"),
        )
        .join(
            Beneficiary,
            on=(
                (Beneficiary.id == Transaction.beneficiary)
                & (Beneficiary.base == base_id)
            ),
        )
        .where(Transaction.amount > 0)
        .group_by(Transaction.beneficiary, Transaction.created_on)
    )
    avg_items_per_visit_per_beneficiary = (
        Transaction.select(fn.AVG(Visits.c.number_of_items)).from_(Visits).scalar() or 0
    )
    avg_total_items_per_beneficiary = (
        Transaction.select(
            fn.SUM(Visits.c.number_of_items)
            / fn.IFNULL(fn.COUNT(Visits.c.beneficiary.distinct()), 0)
        )
        .from_(Visits)
        .scalar()
        or 0
    )

    # No visit in last 90 days or more
    now = utcnow()
    ninety_days_ago = now - timedelta(days=90)
    RecentVisitors = (
        Transaction.select(Beneficiary.id)
        .join(
            Beneficiary,
            on=(
                (Beneficiary.id == Transaction.beneficiary)
                & (Beneficiary.base == base_id)
            ),
        )
        .where(Transaction.created_on > ninety_days_ago, Transaction.amount > 0)
        .group_by(Beneficiary.id)
    )
    Inhabitants = Beneficiary.alias()
    number_of_beneficiaries_without_recent_visit = (
        Inhabitants.select()
        .left_outer_join(RecentVisitors, on=(Inhabitants.id == RecentVisitors.c.id))
        .where(
            Inhabitants.base == base_id,
            Inhabitants.family_head.is_null(),
            RecentVisitors.c.id.is_null(),
        )
        .count()
    )

    # Registrations
    thirty_days_ago = now - timedelta(days=30)
    nr_registrations = (
        Beneficiary.select()
        .where(
            Beneficiary.base == base_id,
            Beneficiary.created_on >= thirty_days_ago,
        )
        .count()
    )

    # fmt: off
    return {
        "major_family_head_gender": HumanGender[gender_majority],
        "major_family_head_gender_percentage":
            gender_distribution[gender_majority] / number_of_family_heads,
        "average_family_size": number_of_beneficiaries / number_of_family_heads,
        "average_items_per_visit_per_beneficiary": avg_items_per_visit_per_beneficiary,
        "average_total_items_per_beneficiary": avg_total_items_per_beneficiary,
        "new_registrations_last_30_days": nr_registrations,
        "percentage_without_freeshop_visit_last_90_days":
            number_of_beneficiaries_without_recent_visit / number_of_family_heads,
    }
    # fmt: on
