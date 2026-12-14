import operator
from datetime import timedelta
from functools import reduce

from ..enums import ProductTypeFilter, TaggableObjectType
from ..models.definitions.base import Base
from ..models.definitions.beneficiary import Beneficiary
from ..models.definitions.box import Box
from ..models.definitions.product import Product
from ..models.definitions.tags_relation import TagsRelation
from ..models.utils import compute_age


def derive_beneficiary_filter(filter_input, selection=None):
    """Derive filter conditions for select-query from given filter parameters, along
    with corresponding model selection. If no parameters given, return empty
    conditions (i.e. no filtering applied) and `Beneficiary.select()`.
    """
    if selection is None:
        selection = Beneficiary.select()
    if not filter_input:
        return [], selection

    conditions = []
    created_from = filter_input.get("created_from")
    if created_from is not None:
        conditions.append(Beneficiary.created_on >= created_from)

    created_until = filter_input.get("created_until")
    if created_until is not None:
        # The date is inclusive, hence compare to the start of the following day
        conditions.append(Beneficiary.created_on < created_until + timedelta(days=1))

    genders = filter_input.get("genders")
    if genders:
        conditions.append(Beneficiary.gender << genders)

    tag_ids = filter_input.get("tag_ids")
    if tag_ids:
        selection = selection.join(
            TagsRelation,
            src=Beneficiary,
            on=(
                (TagsRelation.object_type == TaggableObjectType.Beneficiary)
                & (TagsRelation.object_id == Beneficiary.id)
                & (TagsRelation.tag << tag_ids)
                & (TagsRelation.deleted_on.is_null())
            ),
        ).distinct()

    excluded_tag_ids = filter_input.get("excluded_tag_ids")
    if excluded_tag_ids:
        conditions.append(
            Beneficiary.id.not_in(
                TagsRelation.select(TagsRelation.object_id).where(
                    TagsRelation.object_type == TaggableObjectType.Beneficiary,
                    TagsRelation.tag << excluded_tag_ids,
                    TagsRelation.deleted_on.is_null(),
                )
            )
        )

    age_ranges = filter_input.get("age_ranges")
    if age_ranges is not None:
        valid_age_conditions = [
            (r["min"] <= compute_age(Beneficiary.date_of_birth))
            & (compute_age(Beneficiary.date_of_birth) <= r["max"])
            for r in age_ranges
            if r["min"] <= r["max"] and r["min"] >= 0
        ]
        if valid_age_conditions:
            conditions.append(reduce(operator.or_, valid_age_conditions))
    is_volunteer = filter_input.get("is_volunteer")
    if is_volunteer is not None:
        conditions.append(
            Beneficiary.is_volunteer if is_volunteer else ~Beneficiary.is_volunteer
        )

    registered = filter_input.get("registered")
    if registered is not None:
        conditions.append(
            ~Beneficiary.not_registered if registered else Beneficiary.not_registered
        )

    signed = filter_input.get("signed")
    if signed is not None:
        conditions.append(Beneficiary.signed if signed else ~Beneficiary.signed)

    deactivated = filter_input.get("deactivated")
    if deactivated is not None:
        # By default, the 'deleted_on' DateTimeField is '0000-00-00 00:00:00' which
        # evaluates to both NULL and NOT NULL. Hence in order to find actual dates
        # (indicating deactivated beneficiaries) use >0 instead of IS NOT NULL
        conditions.append(
            Beneficiary.deleted_on > 0
            if deactivated
            else (Beneficiary.deleted_on.is_null() | ~Beneficiary.deleted_on)
        )

    pattern = filter_input.get("pattern")
    if pattern is not None:
        conditions.append(
            (Beneficiary.last_name.contains(pattern))
            | (Beneficiary.first_name.contains(pattern))
            | (Beneficiary.comment.contains(pattern))
            | (Beneficiary.email.contains(pattern))
            | (Beneficiary.phone_number.contains(pattern))
            | (Beneficiary.custom_text_field_1.contains(pattern))
            | (Beneficiary.custom_text_field_2.contains(pattern))
            | (Beneficiary.group_identifier == pattern)
        )
    return conditions, selection


def derive_box_filter(filter_input, selection=None):
    """Derive filter conditions for select-query from given filter parameters, along
    with corresponding model selection. If no parameters given, return empty conditions
    (i.e. no filtering applied) and `Box.select()`.
    """
    if selection is None:
        selection = Box.select()
    if not filter_input:
        return [], selection

    join_with_product_required = False
    conditions = []
    states = filter_input.get("states")
    if states:
        conditions.append(Box.state << states)

    pattern = filter_input.get("pattern")
    if pattern:
        conditions.append(
            (
                Box.comment.contains(pattern)
                | Box.label_identifier.contains(pattern)
                | Product.name.contains(pattern)
            )
        )
        join_with_product_required = True

    created_from = filter_input.get("created_from")
    if created_from is not None:
        conditions.append(Box.created_on >= created_from)

    created_until = filter_input.get("created_until")
    if created_until is not None:
        # The date is inclusive, hence compare to the start of the following day
        conditions.append(Box.created_on < created_until + timedelta(days=1))

    last_modified_from = filter_input.get("last_modified_from")
    if last_modified_from is not None:
        conditions.append(Box.last_modified_on >= last_modified_from)

    last_modified_until = filter_input.get("last_modified_until")
    if last_modified_until is not None:
        # The date is inclusive, hence compare to the start of the following day
        conditions.append(
            Box.last_modified_on < last_modified_until + timedelta(days=1)
        )

    product_gender = filter_input.get("product_gender")
    if product_gender is not None:
        conditions.append(Box.product.gender == product_gender)
        join_with_product_required = True

    product_genders = filter_input.get("product_genders")
    if product_genders:
        conditions.append(Box.product.gender << product_genders)
        join_with_product_required = True

    product_category_id = filter_input.get("product_category_id")
    if product_category_id is not None:
        conditions.append(Box.product.category == product_category_id)
        join_with_product_required = True

    product_category_ids = filter_input.get("product_category_ids")
    if product_category_ids:
        conditions.append(Box.product.category << product_category_ids)
        join_with_product_required = True

    product_id = filter_input.get("product_id")
    if product_id is not None:
        conditions.append(Box.product == product_id)

    product_ids = filter_input.get("product_ids")
    if product_ids:
        conditions.append(Box.product << product_ids)

    size_id = filter_input.get("size_id")
    if size_id is not None:
        conditions.append(Box.size == size_id)

    size_ids = filter_input.get("size_ids")
    if size_ids:
        conditions.append(Box.size << size_ids)

    tag_ids = filter_input.get("tag_ids")
    if tag_ids is not None:
        selection = selection.join(
            TagsRelation,
            src=Box,
            on=(
                (TagsRelation.object_type == TaggableObjectType.Box)
                & (TagsRelation.object_id == Box.id)
                & (TagsRelation.tag << tag_ids)
                & (TagsRelation.deleted_on.is_null())
            ),
        ).distinct()

    excluded_tag_ids = filter_input.get("excluded_tag_ids")
    if excluded_tag_ids:
        conditions.append(
            Box.id.not_in(
                TagsRelation.select(TagsRelation.object_id).where(
                    TagsRelation.object_type == TaggableObjectType.Box,
                    TagsRelation.tag << excluded_tag_ids,
                    TagsRelation.deleted_on.is_null(),
                )
            )
        )

    location_ids = filter_input.get("location_ids")
    if location_ids:
        conditions.append(Box.location << location_ids)

    if join_with_product_required:
        selection = selection.join(Product, src=Box)

    return conditions, selection


def derive_product_filter(filter_input):
    """Derive filter condition for select-query from given filter parameters. If no
    parameters given, return empty conditions (i.e. no filtering applied).
    """
    include_deleted = False
    type_filter = ProductTypeFilter.All
    if filter_input:
        include_deleted = filter_input.get("include_deleted")
        type_filter = filter_input.get("type", ProductTypeFilter.All)

    conditions = []

    if include_deleted is not True:
        conditions.append(
            # work-around for 0000-00-00 00:00:00 datetime fields in database
            (Product.deleted_on.is_null() | (Product.deleted_on == 0)),
        )

    if type_filter == ProductTypeFilter.Custom:
        conditions.append(Product.standard_product.is_null())
    elif type_filter == ProductTypeFilter.StandardInstantiation:
        conditions.append(Product.standard_product.is_null(False))

    return conditions


def derive_base_filter(filter_input):
    """Derive filter condition for select-query from given filter parameters. If no
    parameters given, return empty conditions (i.e. no filtering applied).
    """
    include_deleted = False
    if filter_input:
        include_deleted = filter_input.get("include_deleted")

    conditions = []

    if include_deleted is not True:
        conditions.append(
            # work-around for 0000-00-00 00:00:00 datetime fields in database
            (Base.deleted_on.is_null() | (Base.deleted_on == 0)),
        )

    return conditions
