from ariadne import ObjectType
from ariadne.utils import convert_camel_case_to_snake

from ....authz import authorize
from ....enums import LocationType, TaggableObjectType, TagType
from ....graph_ql.filtering import derive_beneficiary_filter, derive_product_filter
from ....models.definitions.beneficiary import Beneficiary
from ....models.definitions.location import Location
from ....models.definitions.product import Product
from ....models.definitions.tag import Tag

base = ObjectType("Base")

BASE_ATTRIBUTE_FIELDS = (
    "lastModifiedOn",
    "deletedOn",
    "freeshopCurrencyName",
    "groupIdentifier",
    "adultAge",
    "daysToKeepInactiveBeneficiaries",
    "cyclicCreditPerAdult",
    "cyclicCreditPerChild",
    "trackingRegisteredBeneficiariesEnabled",
    "beneficiariesAsVolunteersEnabled",
    "beneficiaryEmailEnabled",
    "beneficiaryPhoneEnabled",
    "beneficiaryCustomTextField1Enabled",
    "beneficiaryCustomTextField2Enabled",
    "beneficiaryCustomNumberFieldEnabled",
    "beneficiaryCustomDateFieldEnabled",
    "beneficiaryCustomTextField1Name",
    "beneficiaryCustomTextField2Name",
    "beneficiaryCustomNumberFieldName",
    "beneficiaryCustomDateFieldName",
)


def _authorized_attribute_resolver(attribute_name):
    def resolver(base_obj, _):
        authorize(permission="base:read", base_id=base_obj.id)
        return getattr(base_obj, attribute_name)

    return resolver


# When resolving shipment source/target bases, users are permitted to view ID, name, and
# monetaryCurrencyCode for the opposite base but none of the opposite base's settings
for _field_name in BASE_ATTRIBUTE_FIELDS:
    base.set_field(
        _field_name,
        _authorized_attribute_resolver(convert_camel_case_to_snake(_field_name)),
    )


@base.field("organisation")
def resolve_base_organisation(base_obj, info):
    return info.context["organisation_loader"].load(base_obj.organisation_id)


@base.field("products")
def resolve_base_products(base_obj, _, filter_input=None):
    authorize(permission="product:read", base_id=base_obj.id)
    conditions = derive_product_filter(filter_input)
    return Product.select().where(Product.base == base_obj.id, *conditions)


@base.field("locations")
def resolve_base_locations(base_obj, _):
    authorize(permission="location:read", base_id=base_obj.id)
    return Location.select().where(
        Location.base == base_obj.id,
        Location.type == LocationType.ClassicLocation,
        Location.deleted_on.is_null(),
    )


@base.field("tags")
def resolve_base_tags(base_obj, _, resource_type=None):
    authorize(permission="tag:read", base_id=base_obj.id)

    filter_condition = True
    if resource_type == TaggableObjectType.Box:
        filter_condition = Tag.type << [TagType.Box, TagType.All]
    elif resource_type == TaggableObjectType.Beneficiary:
        filter_condition = Tag.type << [TagType.Beneficiary, TagType.All]

    return Tag.select().where(
        Tag.base == base_obj.id, Tag.deleted_on.is_null(), filter_condition
    )


@base.field("services")
def resolve_base_services(base_obj, info):
    authorize(permission="service:read", base_id=base_obj.id)
    return info.context["services_for_base_loader"].load(base_obj.id)


@base.field("familyHeads")
def resolve_base_family_heads(base_obj, _, filter_input=None):
    authorize(permission="beneficiary:read", base_id=base_obj.id)
    conditions, selection = derive_beneficiary_filter(filter_input)
    return list(
        selection.where(
            Beneficiary.base == base_obj.id,
            Beneficiary.family_head.is_null(),
            *conditions,
        ).iterator()
    )


@base.field("instockBoxesCount")
def resolve_base_instock_boxes_count(base_obj, info):
    return info.context["instock_boxes_count_for_base_loader"].load(base_obj.id)


@base.field("instockItemsCount")
def resolve_base_instock_items_count(base_obj, info):
    return info.context["instock_items_count_for_base_loader"].load(base_obj.id)
