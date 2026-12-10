"""Utility functions to support data model definitions."""

from datetime import date, datetime, timezone
from functools import wraps

import peewee
from flask import g
from peewee import SQL, DateField, ForeignKeyField, IntegerField, fn

from ..errors import ResourceDoesNotExist
from .definitions import Model
from .definitions.history import DbChangeHistory
from .definitions.product_category import ProductCategory
from .definitions.size_range import SizeRange
from .definitions.unit import Unit
from .fields import EnumCharField

# Batch size for bulk insert/update operations
BATCH_SIZE = 100

# Number of attempts when trying to a generate unique random sequence
RANDOM_SEQUENCE_GENERATION_ATTEMPTS = 10

HISTORY_CREATION_MESSAGE = "Record created"
HISTORY_DELETION_MESSAGE = "Record deleted"
HISTORY_RECOVER_MESSAGE = "Record recovered"


def utcnow():
    """Return current datetime in UTC, in second precision (the MySQL database is
    configured to not store any fractional seconds).
    """
    return datetime.now(tz=timezone.utc).replace(microsecond=0)


def convert_ids(concat_ids, converter=int):
    """Convert a string of comma-separated IDs (returned from GROUP_CONCAT) into a
    list using given convert (default: int).
    """
    return [converter(i) for i in (concat_ids or "").split(",") if i]


def format_sql(query):
    """Format the given Peewee query such that string parameters are properly quoted.
    Then the result can be used in a different DB query executor (GUI, script, ...).
    Use for testing only.
    """
    # The raw query has %s placeholders
    raw_query, raw_params = query.sql()
    params = []
    for raw_param in raw_params:
        if isinstance(raw_param, str):
            param = f'"{raw_param}"'
        elif raw_param is None:
            param = "NULL"
        else:
            param = raw_param
        params.append(param)
    return raw_query % tuple(params)


today = date.today()


def compute_age(date_of_birth):
    """Compute today's age given a person's date of birth."""
    if date_of_birth is None:
        return

    if isinstance(date_of_birth, DateField):
        # https://dev.mysql.com/doc/refman/8.0/en/date-calculations.html
        return fn.TIMESTAMPDIFF(SQL("YEAR"), date_of_birth, today.strftime("%Y-%m-%d"))

    # `date_of_birth` is a datetime.date instance.
    # Subtract 1 if current day is before birthday in current year
    return (
        today.year
        - date_of_birth.year
        - ((today.month, today.day) < (date_of_birth.month, date_of_birth.day))
    )


def compute_age_in_days(date_of_birth):
    """Compute today's age (in days) given a person's date of birth."""
    if date_of_birth is None:
        return

    today = date.today()

    if isinstance(date_of_birth, DateField):
        # https://dev.mysql.com/doc/refman/8.0/en/date-calculations.html
        return fn.DATEDIFF(today.strftime("%Y-%m-%d"), date_of_birth)

    # `date_of_birth` is a datetime.date instance.
    return (today - date_of_birth).days


def save_creation_to_history(f):
    """Utility for writing information about creating a resource to the history table,
    intended to decorate a function that creates a database resource (e.g. a box).

    The function runs the decorated function, effectively executing the creation. An
    entry in the history table is created.
    """
    return _save_to_history(f, HISTORY_CREATION_MESSAGE)


def safely_handle_deletion(f):
    """Using this decorator will set the `deleted_on` timestamp of the to-be-deleted
    model instance and save the changes (i.e. `save()` does not have to be called).
    """
    return _save_to_history(f, HISTORY_DELETION_MESSAGE)


def _save_to_history(f, changes):

    @wraps(f)
    def inner(*args, **kwargs):
        with DbChangeHistory._meta.database.atomic():
            # Use single timestamp for DbChangeHistory entry AND to pass to f for fields
            # like created_on
            if "now" in kwargs:
                # Use existing timestamp when f is called from another CRUD function,
                # e.g. create_tag from inside create_box
                now = kwargs["now"]
            else:
                now = utcnow()
                kwargs["now"] = now
            result = f(*args, **kwargs)

            # Skip creating history entry if e.g. UserError returned
            if not isinstance(result, Model):
                return result

            if changes == HISTORY_DELETION_MESSAGE:
                result.deleted_on = now
                result.save()

            DbChangeHistory.create(
                changes=changes,
                table_name=result._meta.table_name,
                record_id=result.id,
                user=g.user.id,
                ip=None,
                change_date=now,
            )

        return result

    return inner


def save_update_to_history(*, id_field_name="id", fields):
    """Utility for writing information about updating a resource to the history table,
    intended to decorate a function that updates a database resource (e.g. a box).

    The relevant fields are indicated by the `fields` list. The type of the updated
    resource (the model) is derived from the first field (hence all fields must stem
    from the same model).
    `id_field_name` refers to the name of the field used to identify the model instance
    that is being updated. In the signature of the decorated function an argument with
    identical name must exist. The decorated function must return the updated resource.

    The function fetches the resource (i.e. the old database row) first, and then runs
    the decorated function, effectively executing the modification. If fields were
    actually updated, an entry in the history table is created for each, and the
    last_modified_* fields are set on the updated resource.
    """

    def decorator(f):
        @wraps(f)
        def inner(*args, **kwargs):
            model = fields[0].model
            # e.g. Box.label_identifier
            id_field = getattr(model, id_field_name)
            # e.g. Box.get(Box.label_identifier == "123456")
            old_resource = model.get(id_field == kwargs[id_field_name])

            # Use single timestamp for DbChangeHistory entry AND to pass to f for fields
            # like last_modified_on
            if "now" in kwargs:
                # Use existing timestamp when f is called from another CRUD function,
                # e.g. update_box from inside create_box_from_box
                now = kwargs["now"]
            else:
                now = utcnow()
                kwargs["now"] = now

            # Prevent partial writes if f or the history creation fails
            with DbChangeHistory._meta.database.atomic():
                result = f(*args, **kwargs)
                # Skip creating history entry if e.g. UserError returned
                if not isinstance(result, Model):
                    return result

                entries = create_history_entries(
                    old_resource=old_resource,
                    new_resource=result,
                    fields=fields,
                    change_date=now,
                )
                DbChangeHistory.bulk_create(entries, batch_size=BATCH_SIZE)
                if entries:
                    result.last_modified_on = now
                    result.last_modified_by = kwargs["user_id"]
                result.save()

            return result

        return inner

    return decorator


def create_history_entries(*, old_resource, new_resource, fields, change_date):
    """Return history entries (DbChangeHistory objects) by comparing given fields of old
    and new resource. For identical values, no history entry is created.
    """
    model = fields[0].model
    entries = []
    for field in fields:
        field_class = field.__class__
        field_name = (
            # For ForeignKeyFields, avoid an additional DB lookup triggered by accessing
            # the field via getattr(resource, field.name)
            field.object_id_name
            if issubclass(field_class, ForeignKeyField)
            else field.name
        )
        old_value = getattr(old_resource, field_name)
        new_value = getattr(new_resource, field_name)

        if old_value == new_value:
            continue  # no change in value, hence no need for history entry

        entry = DbChangeHistory()
        entry.table_name = model._meta.table_name
        entry.record_id = new_resource.id
        entry.user = g.user.id
        entry.ip = None
        entry.change_date = change_date

        if model.__name__ == "Beneficiary" and field_name == "gender":
            old_value = "" if old_value is None else old_value.value
            new_value = "" if new_value is None else new_value.value
        elif issubclass(field_class, EnumCharField):
            old_value = old_value.value
            new_value = new_value.value

        if issubclass(field_class, (IntegerField, ForeignKeyField)):
            entry.from_int = old_value
            entry.to_int = new_value
            entry.changes = field.column_name

        elif field_name == "monetary_value":
            entry.from_float = None if old_value is None else float(old_value)
            entry.to_float = None if new_value is None else float(new_value)
            # Hard-code € for now; must pull Base.monetary_currency_code somehow
            old_expression = '""' if old_value is None else f"{round(old_value, 2)}€"
            new_expression = '""' if new_value is None else f"{round(new_value, 2)}€"
            entry.changes = f"""changed monetary value from {old_expression} \
to {new_expression}"""

        elif field_name == "measure_value" or field_name == "weight":
            # Using the measure value data alone does not create any meaningful change
            # message because unit information is missing.
            # Because it's A) tedious to bring the unit into message construction in the
            # HistoryForBoxLoader and B) possible that a unit change has happened after
            # a measure value change (which requires reconstructing the unit at the time
            # of the measure value change), a full (measure value + unit info) message
            # is created here and stored
            units = {u.id: u for u in Unit.select().namedtuples()}
            unit_field = (
                "weight_display_unit_id"
                if field_name == "weight"
                else "display_unit_id"
            )
            if old_value is None:
                entry.from_float = None
                old_expression = '""'
            else:
                entry.from_float = float(old_value)
                old_unit = units[getattr(old_resource, unit_field)]
                old_value = round(old_value * old_unit.conversion_factor, 2)
                old_expression = f"{old_value}{old_unit.symbol}"

            if new_value is None:
                entry.to_float = None
                new_expression = '""'
            else:
                entry.to_float = float(new_value)
                new_unit = units[getattr(new_resource, unit_field)]
                new_value = round(new_value * new_unit.conversion_factor, 2)
                new_expression = f"{new_value}{new_unit.symbol}"

            field_description = (
                "weight" if field_name == "weight" else "units of measure"
            )
            entry.changes = f"""changed {field_description} from \
{old_expression} to {new_expression}"""

        else:
            entry.changes = f"""{field.column_name} changed from "{old_value}" \
to "{new_value}";"""
        entries.append(entry)

    return entries


def handle_non_existing_resource(f):
    """Decorator to handle database error due to non-existing resource (e.g. selecting a
    resource by a non-existing PK, or trying to insert a FK reference to a field that
    does not exist).
    Find information about resource from peewee error message and return
    ResourceDoesNotExist.
    """

    @wraps(f)
    def inner(*args, **kwargs):
        try:
            return f(*args, **kwargs)

        except peewee.DoesNotExist as e:
            resource_name = e.__class__.__name__.removesuffix("DoesNotExist")
            return ResourceDoesNotExist(name=resource_name)

        except peewee.IntegrityError as e:
            error_message = e.args[1].lower()
            resource_name = None
            for model in [ProductCategory, SizeRange]:
                table_name = model._meta.table_name
                pattern = f"references `{table_name}`"
                if pattern in error_message:
                    resource_name = model.__name__
                    break

            if resource_name is None:
                # Indicate dev error: model should be listed above
                raise e

            # FK ID info could be pulled from kwargs
            return ResourceDoesNotExist(name=resource_name)

    return inner
