"""Representation of user errors that possibly occur during usage of the back-end."""


class UserError:
    pass


class ResourceDoesNotExist(UserError):
    def __init__(self, *, name, id=None):
        self.id = id
        self.name = name


class InvalidPrice(UserError):
    def __init__(self, *, value):
        self.value = value


class InvalidBoxState(UserError):
    def __init__(self, *, state):
        self.state = state


class InvalidNumberOfItems(UserError):
    def __init__(self, *, number_of_items):
        self.number_of_items = number_of_items


class InvalidDate(UserError):
    def __init__(self, *, date):
        self.date = date


class InvalidColor(UserError):
    def __init__(self, *, color):
        self.color = color


class InvalidBase(UserError):
    def __init__(self, *, ids):
        self.ids = ids


class EmptyName(UserError):
    _ = None


class InsufficientPermission(UserError):
    def __init__(self, *, name):
        self.name = name


class UnauthorizedForBase(UserError):
    def __init__(self, *, id, base):
        self.id = id
        self.name = ""
        self.organisation_name = ""
        if base is not None:
            self.name = base.name
            self.organisation_name = base.organisation.name


class BoxesStillAssignedToProduct(UserError):
    def __init__(self, *, label_identifiers):
        self.label_identifiers = label_identifiers


class StandardProductAlreadyEnabledForBase(UserError):
    def __init__(self, *, product_id):
        self.existing_standard_product_instantiation_id = product_id


class OutdatedStandardProductVersion(UserError):
    def __init__(self, product_id):
        self.most_recent_standard_product_id = product_id


class ProductTypeMismatch(UserError):
    def __init__(self, *, expected_type):
        self.expected_type = expected_type


class TagTypeMismatch(UserError):
    def __init__(self, *, expected_type):
        self.expected_type = expected_type


class TagBaseMismatch(UserError):
    _ = None


class ProductLocationBaseMismatch(UserError):
    _ = None


class DeletedBox(UserError):
    def __init__(self, *, label_identifier):
        self.label_identifier = label_identifier


class DeletedTag(UserError):
    def __init__(self, *, name):
        self.name = name


class DeletedBeneficiary(UserError):
    def __init__(self, *, id):
        self.id = id


class DeletedLocation(UserError):
    def __init__(self, *, name):
        self.name = name


class DeletedBase(UserError):
    def __init__(self, *, name):
        self.name = name


class ExpiredLink(UserError):
    def __init__(self, *, valid_until):
        self.valid_until = valid_until


class UnknownLink(UserError):
    def __init__(self, *, code):
        self.code = code


class DeletedProduct(UserError):
    def __init__(self, *, name):
        self.name = name


class InvalidFilterInput(UserError):
    _ = None


class ServiceBaseMismatch(UserError):
    _ = None


class DeletedService(UserError):
    def __init__(self, *, name):
        self.name = name


class FamilyHeadBaseMismatch(UserError):
    _ = None


class BeneficiaryBaseMismatch(UserError):
    _ = None


class SingleBeneficiaryForMerge(UserError):
    _ = None


class DeactivatedFamilyHead(UserError):
    def __init__(self, *, id):
        self.id = id


class FamilyHeadHasMembers(UserError):
    _ = None


class FamilyHeadIsMember(UserError):
    def __init__(self, *, id):
        self.id = id


class FamilyHeadSelfReference(UserError):
    _ = None


class BeneficiaryAlreadySigned(UserError):
    _ = None


class InvalidInitialCredit(UserError):
    def __init__(self, *, initial_credit):
        self.initial_credit = initial_credit


class InvalidEmail(UserError):
    def __init__(self, *, email):
        self.email = email
