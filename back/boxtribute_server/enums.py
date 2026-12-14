"""Enumeration types used in the application.
Remember to adjust graph_ql/enums.py when adding a new class here.
"""

import enum


class LocationType(enum.Enum):
    ClassicLocation = "Warehouse"
    DistributionSpot = "MapDistroSpot"


class TransferAgreementState(enum.IntEnum):
    UnderReview = 1
    Accepted = enum.auto()
    Rejected = enum.auto()
    Canceled = enum.auto()
    Expired = enum.auto()


class TransferAgreementType(enum.IntEnum):
    SendingTo = 1
    ReceivingFrom = 2
    Bidirectional = enum.auto()


class ShipmentState(enum.IntEnum):
    Preparing = 1
    Sent = enum.auto()
    Receiving = enum.auto()
    Completed = enum.auto()
    Canceled = enum.auto()
    Lost = enum.auto()


class ShipmentDirection(enum.Enum):
    Outgoing = "Outgoing"
    Incoming = "Incoming"
    Indeterminate = "Indeterminate"


class BoxState(enum.IntEnum):
    """Representation of values of the `BoxState` data model."""

    InStock = 1
    Lost = enum.auto()
    MarkedForShipment = enum.auto()
    Receiving = enum.auto()
    Donated = enum.auto()
    Scrap = enum.auto()
    InTransit = enum.auto()
    NotDelivered = enum.auto()


class ProductGender(enum.IntEnum):
    """Representation of values of the `ProductGender` data model."""

    Women = 1
    Men = enum.auto()
    UnisexAdult = enum.auto()
    Girl = enum.auto()
    Boy = enum.auto()
    UnisexKid = enum.auto()
    BabyGirl = enum.auto()
    BabyBoy = enum.auto()
    UnisexBaby = enum.auto()
    none = enum.auto()
    TeenGirl = 12
    TeenBoy = enum.auto()


class Language(enum.IntEnum):
    """Representation of values of the `Language` data model."""

    nl = 1
    en = enum.auto()
    fr = enum.auto()
    de = enum.auto()
    ar = enum.auto()
    ckb = enum.auto()
    ur = 8
    ku = enum.auto()
    fa = enum.auto()
    ps = enum.auto()
    ti = enum.auto()
    am = enum.auto()
    ln = enum.auto()
    so = enum.auto()
    prs = enum.auto()
    it = enum.auto()
    tr = enum.auto()


class HumanGender(enum.Enum):
    Male = "M"
    Female = "F"
    Diverse = "D"


class TagType(enum.Enum):
    Box = "Stock"
    Beneficiary = "People"
    All = "All"


class TaggableObjectType(enum.Enum):
    Box = "Stock"
    Beneficiary = "People"


class TargetType(enum.IntEnum):
    OutgoingShipment = 1
    IncomingShipment = enum.auto()
    OutgoingLocation = enum.auto()
    BoxState = enum.auto()


class BeneficiaryReachType(enum.IntEnum):
    CreatedOrEdited = 1
    TagApplied = enum.auto()
    ServiceUsed = enum.auto()
    Checkout = enum.auto()


class ProductTypeFilter(enum.Enum):
    Custom = "Custom"
    StandardInstantiation = "StandardInstantiation"
    All = "All"


class ProductType(enum.IntEnum):
    Custom = 1
    StandardInstantiation = enum.auto()


class ShareableView(enum.IntEnum):
    StatvizDashboard = 1
    StockOverview = enum.auto()


class BoxSortField(enum.IntEnum):
    LabelIdentifier = 1
    LastModifiedOn = enum.auto()
    State = enum.auto()
    ProductName = enum.auto()
    CategoryName = enum.auto()
    ProductGender = enum.auto()
    SizeName = enum.auto()
    NumberOfItems = enum.auto()
    Weight = enum.auto()
    MonetaryValue = enum.auto()
    LocationName = enum.auto()
    Comment = enum.auto()
    Age = enum.auto()


class BeneficiarySortField(enum.IntEnum):
    LastName = 1
    FirstName = enum.auto()
    Gender = enum.auto()
    Age = enum.auto()
    GroupIdentifier = enum.auto()
    Balance = enum.auto()
    LastActiveOn = enum.auto()
    CreatedOn = enum.auto()
    Email = enum.auto()
    Phone = enum.auto()
    CustomTextField1 = enum.auto()
    CustomTextField2 = enum.auto()
