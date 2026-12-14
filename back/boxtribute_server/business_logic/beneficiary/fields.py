from ariadne import ObjectType

from ...authz import authorize
from ...models.utils import compute_age_in_days

beneficiary = ObjectType("Beneficiary")


@beneficiary.field("familyHead")
def resolve_beneficiary_family_head(beneficiary_obj, info):
    return info.context["family_heads_for_beneficiary_loader"].load(
        beneficiary_obj.family_head_id
    )


@beneficiary.field("familyMembers")
def resolve_beneficiary_family_members(beneficiary_obj, info):
    return info.context["family_members_for_beneficiary_loader"].load(
        beneficiary_obj.id
    )


@beneficiary.field("tags")
def resolve_beneficiary_tags(beneficiary_obj, info):
    authorize(permission="tag:read", base_id=beneficiary_obj.base_id)
    return info.context["tags_for_beneficiary_loader"].load(beneficiary_obj.id)


@beneficiary.field("balance")
def resolve_beneficiary_balance(beneficiary_obj, info):
    return info.context["balance_for_beneficiary_loader"].load(beneficiary_obj.id)


@beneficiary.field("transactions")
def resolve_beneficiary_transactions(beneficiary_obj, info):
    return info.context["transactions_for_beneficiary_loader"].load(beneficiary_obj.id)


@beneficiary.field("serviceUsages")
def resolve_beneficiary_service_usages(beneficiary_obj, info):
    return info.context["service_usages_for_beneficiary_loader"].load(
        beneficiary_obj.id
    )


@beneficiary.field("registered")
def resolve_beneficiary_registered(beneficiary_obj, _):
    return not beneficiary_obj.not_registered


@beneficiary.field("languages")
def resolve_beneficiary_languages(beneficiary_obj, info):
    return info.context["languages_for_beneficiary_loader"].load(beneficiary_obj.id)


@beneficiary.field("age")
def resolve_beneficiary_age(beneficiary_obj, _):
    return compute_age_in_days(beneficiary_obj.date_of_birth)


@beneficiary.field("deactivatedOn")
def resolve_beneficiary_active(beneficiary_obj, _):
    return beneficiary_obj.deleted_on


@beneficiary.field("base")
def resolve_beneficiary_base(beneficiary_obj, info):
    authorize(permission="base:read", base_id=beneficiary_obj.base_id)
    return info.context["base_loader"].load(beneficiary_obj.base_id)


@beneficiary.field("createdBy")
def resolve_beneficiary_created_by(beneficiary_obj, info):
    return info.context["user_loader"].load(beneficiary_obj.created_by_id)


@beneficiary.field("lastModifiedBy")
def resolve_beneficiary_last_modified_by(beneficiary_obj, info):
    return info.context["user_loader"].load(beneficiary_obj.last_modified_by_id)
