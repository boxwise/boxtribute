import pytest
from auth import mock_user_for_request
from utils import assert_forbidden_request, assert_successful_request


@pytest.mark.parametrize(
    "resource",
    [
        # Test case 8.1.6b
        "box",
        "boxRow",
        # Test cases 99.1.4, 99.1.6
        "base",
        # Test cases 9.1.6, 9.1.7
        "beneficiary",
        "beneficiaryRow",
        # Test cases 8.1.16, 8.1.17
        "location",
        # Test cases 99.1.9b, 99.1.9c
        "organisation",
        # Test cases 8.1.23, 8.1.25
        "product",
        # Test cases 99.1.13, 99.1.14
        "productCategory",
        # Test case 99.1.16
        "sizeRange",
        # Test case 99.1.18
        "size",
        # Test cases 3.1.4, 3.1.5
        "shipment",
        # Test cases 4.1.4, 4.1.6
        "tag",
        # Test cases 2.1.5, 2.1.6
        "transferAgreement",
        # Test cases 10.1.4, 10.1.6
        "user",
    ],
)
def test_invalid_read_permissions(unauthorized, client, resource):
    """Verify missing resource:read permission when executing query."""
    # Build plural form
    resources = f"{resource}s"
    if resource.endswith("y"):
        resources = f"{resource[:-1]}ies"
    elif resource.endswith("x"):
        resources = f"{resource}es"

    query = f"""query {{ {resources} {{ id }} }}"""
    if resources == "beneficiaries":
        query = "query { beneficiaries { elements { id } } }"
    elif resources == "products":
        query = "query { products { elements { id } } }"
    elif resources == "boxes":
        query = "query { boxes(baseId: 1) { elements { id } } }"
    elif resources == "boxRows":
        query = "query { boxRows(baseId: 1) { page { id } } }"
    elif resources == "beneficiaryRows":
        query = "query { beneficiaryRows(baseId: 1) { page { id } } }"
    assert_forbidden_request(client, query, none_data=True)

    if resource in ["sizeRange", "size", "box", "boxRow", "beneficiaryRow"]:
        return

    query = f"""query {{ {resource}(id: 2) {{ id }} }}"""
    assert_forbidden_request(client, query)


def operation_name(operation):
    """Extract operation name from given string. The name is assumed to be the first
    word, followed by ( or whitespace.
    """
    return operation.split(" ")[0].strip("(\n")


@pytest.mark.parametrize(
    "query",
    [
        # Test case 8.1.3
        """box( labelIdentifier: "12345678") { id }""",
        # Test case 8.1.35
        """qrExists( code: "1337beef" )""",
        "exportBoxRowsToCsv( baseId: 1)",
        "exportBeneficiaryRowsToCsv( baseId: 1)",
    ],
    ids=operation_name,
)
def test_invalid_permission(unauthorized, client, query):
    """Verify missing resource:read permission."""
    assert_forbidden_request(client, f"query {{ {query} }}")


@pytest.mark.parametrize(
    "query",
    [
        # Test case 99.1.5
        """base( id: 2 ) { id }""",
        # Test case 8.1.18
        """location( id: 2 ) { id }""",  # ID of another_location fixture
        # Test case 4.1.5
        """tag( id: 4 ) { id }""",
        # Test case 8.1.4
        """box( labelIdentifier: "34567890" ) { id }""",
        # Test case 8.1.6c
        """boxes( baseId: 2 ) { totalCount }""",
        """boxRows( baseId: 2 ) { page { id } }""",
        "exportBoxRowsToCsv( baseId: 2 )",
        "exportBeneficiaryRowsToCsv( baseId: 2 )",
        # Test case 8.1.24
        """product( id: 2 ) { id }""",
        # Test case 9.1.8
        """beneficiary( id: 4 ) { id }""",
        """beneficiaryRows( baseId: 2 ) { page { id } }""",
        # Test case 3.1.6
        """shipment( id: 5 ) { id }""",
        """beneficiaryFigures( baseId: 2 ) { averageFamilySize }""",
    ],
    ids=operation_name,
)
def test_invalid_permission_for_given_resource_id(client, query):
    """Verify missing resource:read permission, or missing permission to access
    specified resource (i.e. base).
    """
    assert_forbidden_request(
        client,
        f"query {{ {query} }}",
        none_data=query.startswith(("boxes", "boxRows", "beneficiaryRows")),
    )


@pytest.mark.parametrize(
    "mutation",
    [
        # Test case 8.2.9
        """createBox(
            creationInput : {
                productId: 1,
                numberOfItems: 9999,
                locationId: 1,
                sizeId: 1,
                comment: ""
            }) {
            id
        }""",
        # Test case 8.2.17
        """updateBox(
            updateInput : {
                labelIdentifier: "12345678",
                comment: "let's try"
            }) {
            id
        }""",
        # Test case 8.2.33
        "createQrCode { id }",
        """createTransferAgreement(
            creationInput : {
                initiatingOrganisationId: 1,
                partnerOrganisationId: 2,
                initiatingOrganisationBaseIds: [1]
                type: Bidirectional
            }) { id }""",
        "acceptTransferAgreement( id: 1 ) { id }",
        "rejectTransferAgreement( id: 1 ) { id }",
        "cancelTransferAgreement( id: 1 ) { id }",
        """createShipment(
            creationInput : {
                sourceBaseId: 1,
                targetBaseId: 3,
                transferAgreementId: 1
            }) { id }""",
        "addBoxesToShipment( updateInput : { id: 1 }) { id }",
        "updateShipmentWhenReceiving( updateInput : { id: 1 }) { id }",
        "cancelShipment( id : 1 ) { id }",
        "markShipmentAsLost( id : 1 ) { id }",
        "sendShipment( id : 1 ) { id }",
        "startReceivingShipment( id : 1 ) { id }",
    ],
    ids=operation_name,
)
def test_invalid_write_permission(unauthorized, client, mutation):
    """Verify missing resource:write permission when executing mutation."""
    assert_forbidden_request(
        client, f"mutation {{ {mutation} }}", field=operation_name(mutation)
    )


@pytest.mark.parametrize(
    "mutation",
    [
        # test user does not have permission to access location ID 2 nor product ID 2
        # Test case 8.2.7
        """createBox(
            creationInput : {
                productId: 1,
                numberOfItems: 9999,
                locationId: 2,
                sizeId: 1,
                comment: ""
            }) { id }""",
        # Test case 8.2.8
        """createBox(
            creationInput : {
                productId: 2,
                numberOfItems: 9999,
                locationId: 1,
                sizeId: 1,
                comment: ""
            }) { id }""",
        # Test case 8.2.12
        """createBox(
            creationInput : {
                productId: 1,
                locationId: 1,
                sizeId: 1,
                tagIds: [4]
            }) { id }""",
        # Test case 8.2.18
        """updateBox(
            updateInput : { labelIdentifier: "34567890" }) { id }""",
        # Test case 8.2.16
        """updateBox(
            updateInput : {
                labelIdentifier: "12345678",
                locationId: 2
            }) { id }""",
        # Test case 8.2.15
        """updateBox(
            updateInput : {
                labelIdentifier: "12345678",
                productId: 2
            }) { id }""",
        # Test case 8.2.21
        """updateBox(
            updateInput : {
                labelIdentifier: "12345678",
                tagIds: [4]
            }) { id }""",
        # Test case 3.2.4c
        """createShipment(
            creationInput : {
                sourceBaseId: 3,
                targetBaseId: 4
            }) { id }""",
        """createShipment(
            creationInput : {
                sourceBaseId: 3,
                targetBaseId: 1
            }) { id }""",
    ],
    ids=operation_name,
)
def test_invalid_permission_when_mutating_box(client, mutation):
    assert_forbidden_request(
        client, f"mutation {{ {mutation} }}", field=operation_name(mutation)
    )


def test_invalid_permission_when_creating_box_with_tags(client, mocker):
    # Test case 8.2.11
    # Verify missing tags_relation:write permission
    mock_user_for_request(
        mocker, permissions=["location:read", "stock:write", "product:read"]
    )
    mutation = """mutation { createBox(
            creationInput : {
                productId: 1,
                locationId: 1,
                sizeId: 1,
                tagIds: [2]
            }) { id } }"""
    assert_forbidden_request(client, mutation)


def test_invalid_permission_for_location_boxes(client, mocker):
    # Test case 8.1.8
    # verify missing stock:read permission
    mock_user_for_request(mocker, permissions=["location:read"])
    query = "query { location(id: 1) { boxes { elements { id } } } }"
    assert_forbidden_request(client, query, value={"boxes": None})


def test_invalid_permission_for_qr_code_box(
    client,
    mocker,
    default_qr_code,
    another_qr_code_with_box,
    another_base,
    another_box,
    another_organisation,
):
    # Test case 8.2.33a
    # Verify missing stock:write permission
    mock_user_for_request(mocker, permissions=["qr:create"])
    label_identifier = another_box["label_identifier"]
    mutation = f"""mutation {{
        createQrCode(boxLabelIdentifier: "{label_identifier}") {{ id }} }}"""
    assert_forbidden_request(client, mutation)

    # Test case 8.1.10
    # Verify missing stock:read permission
    mock_user_for_request(mocker, permissions=["qr:read"])
    code = default_qr_code["code"]
    query = f"""query {{ qrCode(code: "{code}") {{
        ...on QrCode {{
            box {{ ...on InsufficientPermissionError {{ name }} }}
        }} }} }}"""
    response = assert_successful_request(client, query)
    assert response == {"box": {"name": "stock:read"}}

    # Test case 8.1.11
    # Verify missing base-specific stock:read permission (the QR code belongs to a box
    # from a base that the user is not authorized for. Hence it's especially prohibited
    # to access beneficiary data through a common tag)
    mock_user_for_request(
        mocker,
        permissions=[
            "qr:read",
            "stock:read",
            "tag:read",
            "tags_relation:read",
            "beneficiary:read",
        ],
        base_ids=[1],
    )
    code = another_qr_code_with_box["code"]  # the associated box is in base ID 3
    query = f"""query {{ qrCode(code: "{code}") {{
        ...on QrCode {{
            box {{
                ...on UnauthorizedForBaseError {{ id name organisationName }}
                ...on Box {{
                    tags {{ taggedResources {{ ...on Beneficiary {{ id }} }} }}
            }} }} }} }} }}"""
    response = assert_successful_request(client, query)
    assert response == {
        "box": {
            "id": "3",
            "name": another_base["name"],
            "organisationName": another_organisation["name"],
        }
    }


def test_invalid_permission_for_organisation_bases(
    client, mocker, default_organisation
):
    # verify missing base:read permission
    mock_user_for_request(mocker, permissions=["organisation:read"])
    org_id = default_organisation["id"]
    query = f"""query {{ organisation(id: "{org_id}") {{ bases {{ id }} }} }}"""
    assert_forbidden_request(client, query, value={"bases": None})


def test_invalid_permission_for_beneficiary_fields(client, mocker, default_beneficiary):
    # verify missing tag:read/transaction:read permission
    mock_user_for_request(mocker, permissions=["beneficiary:read"])
    id = default_beneficiary["id"]
    query = f"query {{ beneficiary(id: {id}) {{ balance }} }}"
    assert_forbidden_request(client, query, value={"balance": None})

    # Test case 4.1.8
    query = f"query {{ beneficiary(id: {id}) {{ tags {{ id }} }} }}"
    assert_forbidden_request(client, query, value={"tags": None})


def test_invalid_permission_for_base_locations(client, mocker):
    # verify missing location:read permission
    mock_user_for_request(mocker, permissions=["base:read"])
    query = "query { base(id: 1) { locations { id } } }"
    assert_forbidden_request(client, query, value=None)


@pytest.mark.parametrize(
    "field, expected",
    [
        # Non-null fields propagate the error up to `shipment`
        ("monetaryCurrencyCode", None),
        ("adultAge", None),
        # Nullable field only nulls itself
        (
            "beneficiaryCustomTextField1Name",
            {"targetBase": {"beneficiaryCustomTextField1Name": None}},
        ),
    ],
)
def test_invalid_permission_for_base_attribute_field(client, field, expected):
    # Shipment 1 goes from base 1 to base 3. The user has base:read only for base 1,
    # which passes the shipment's targetBase check but not the attribute check on
    # base 3.
    query = f"query {{ shipment(id: 1) {{ targetBase {{ {field} }} }} }}"
    assert_forbidden_request(client, query, value=expected)


def test_invalid_permission_for_tag_resources(client, mocker, tags):
    # Test case 4.1.7
    # verify missing tags_relation:read permission
    mock_user_for_request(mocker, permissions=["tag:read"])
    id = tags[0]["id"]
    query = f"query {{ tag(id: {id}) {{ taggedResources {{ ...on Box {{ id }} }} }} }}"
    assert_forbidden_request(client, query, value={"taggedResources": None})


@pytest.mark.parametrize("field", ["sourceBases", "targetBases"])
def test_invalid_permission_for_agreement_bases(client, mocker, field):
    # verify missing base:read permission
    mock_user_for_request(mocker, permissions=["transfer_agreement:read"])
    query = f"query {{ transferAgreement(id: 1) {{ {field} {{ id }} }} }}"
    assert_forbidden_request(client, query, value={field: None})


@pytest.mark.parametrize("field", ["sourceBase", "targetBase"])
def test_invalid_permission_for_shipment_base(client, mocker, field):
    # verify missing base:read permission
    mock_user_for_request(mocker, permissions=["shipment:read"])
    query = f"query {{ shipment(id: 1) {{ {field} {{ id }} }} }}"
    assert_forbidden_request(client, query)


@pytest.mark.parametrize("field", ["qrCode", "tags", "size"])
def test_invalid_permission_for_box_field(client, mocker, default_box, field):
    # Test case 8.1.9
    # verify missing field:read permission
    mock_user_for_request(mocker, permissions=["stock:read"])
    query = f"""query {{ box(labelIdentifier: "{default_box["label_identifier"]}")
                {{ {field} {{ id }} }} }}"""
    assert_forbidden_request(client, query, value={field: None})


@pytest.mark.parametrize(
    "field", ["sourceLocation", "targetLocation", "sourceProduct", "targetProduct"]
)
def test_invalid_permission_for_shipment_details_field(
    client, mocker, default_box, field
):
    # verify missing field:read permission
    mock_user_for_request(mocker, permissions=["shipment:read", "shipment_detail:read"])
    query = f"""query {{ shipment(id: 1) {{ details
                {{ {field} {{ id }} }} }} }}"""
    assert_forbidden_request(client, query, value={"details": [{field: None}]})


@pytest.mark.parametrize("resource", ["location", "product", "beneficiary"])
def test_invalid_permission_for_resource_base(
    client, mocker, default_product, resource
):
    # verify missing base:read permission
    mock_user_for_request(mocker, permissions=[f"{resource}:read"])
    query = f"""query {{ {resource}(id: 1)
                {{ base {{ id }} }} }}"""
    assert_forbidden_request(client, query, value={"base": None})


def test_invalid_permission_for_metrics(client, mocker):
    query = "query { metrics(organisationId: 2) { numberOfSales } }"
    assert_forbidden_request(client, query)


@pytest.mark.parametrize(
    "method",
    ["read", "write", "create", "edit", "delete"],
    ids=[
        "all-bases",
        "write-implies-read",
        "create-implies-read",
        "edit-implies-read",
        "delete-implies-read",
    ],
)
def test_permission_scope(client, mocker, method):
    mock_user_for_request(mocker, permissions=[f"base:{method}"])
    query = "query { bases { id } }"
    bases = assert_successful_request(client, query)
    assert bases == [{"id": "1"}]


def test_permission_for_god_user(
    client,
    mocker,
    default_users,
    products,
    shipments,
    transfer_agreements,
):
    mock_user_for_request(mocker, is_god=True)
    # Test case 10.1.1
    query = "query { users { id } }"
    users = assert_successful_request(client, query)
    assert len(users) == len(default_users)

    query = "query { products { totalCount } }"
    nr_products = assert_successful_request(client, query)["totalCount"]
    assert nr_products == len(products)

    query = "query { shipments { id } }"
    nr_shipments = len(assert_successful_request(client, query))
    assert nr_shipments == len(shipments)

    query = "query { transferAgreements { id } }"
    agreements = assert_successful_request(client, query)
    assert len(agreements) == len(transfer_agreements)


def test_invalid_permission_for_user_read(client, default_product, default_user):
    product_id = default_product["id"]
    query = f"query {{ product(id: {product_id}) {{ createdBy {{ name email }} }} }}"
    assert_forbidden_request(
        client,
        query,
        value={"createdBy": {"email": None, "name": default_user["name"]}},
    )


@pytest.mark.parametrize(
    "operation,mutation_input,field,response",
    [
        # Test case 8.2.40
        [
            "createCustomProduct",
            """creationInput:
            { baseId: 1, name: "a", categoryId: 12, sizeRangeId: 1, gender: none}""",
            "...on InsufficientPermissionError { name }",
            {"name": "product:write"},
        ],
        # Test case 8.2.50
        [
            "editCustomProduct",
            "editInput: { id: 1, price: 20 }",
            "...on InsufficientPermissionError { name }",
            {"name": "product:write"},
        ],
        # Test case 8.2.58
        [
            "deleteProduct",
            "id: 1",
            "...on InsufficientPermissionError { name }",
            {"name": "product:write"},
        ],
        # Test case 8.2.66
        [
            "enableStandardProduct",
            """enableInput: { baseId: 1, standardProductId: 2 }""",
            "...on InsufficientPermissionError { name }",
            {"name": "product:write"},
        ],
        # Test case 8.2.90
        [
            "enableStandardProducts",
            """enableInput: { baseId: 1, standardProductIds: [2] }""",
            "...on InsufficientPermissionError { name }",
            {"name": "product:write"},
        ],
        # Test case 8.2.74
        [
            "editStandardProductInstantiation",
            "editInput: { id: 5, price: 20 }",
            "...on InsufficientPermissionError { name }",
            {"name": "product:write"},
        ],
        # Test case 8.2.83
        [
            "disableStandardProduct",
            "instantiationId: 5",
            "...on InsufficientPermissionError { name }",
            {"name": "product:write"},
        ],
        # Test case 8.2.29
        [
            "deleteBoxes",
            'labelIdentifiers: ["12345678"]',
            "...on InsufficientPermissionError { name }",
            {"name": "stock:write"},
        ],
        # Test case 8.2.22e
        [
            "moveBoxesToLocation",
            'updateInput: { labelIdentifiers: ["12345678"], locationId: 1 }',
            "...on InsufficientPermissionError { name }",
            {"name": "stock:write"},
        ],
        # Test case 8.2.23e
        [
            "assignTagsToBoxes",
            'updateInput: { labelIdentifiers: ["12345678"], tagIds: [2] }',
            "...on InsufficientPermissionError { name }",
            {"name": "tags_relation:write"},
        ],
        # Test case 8.2.24e
        [
            "unassignTagsFromBoxes",
            'updateInput: { labelIdentifiers: ["12345678"], tagIds: [2] }',
            "...on InsufficientPermissionError { name }",
            {"name": "tags_relation:write"},
        ],
        # Test case 12.2.4
        [
            "createShareableLink",
            'creationInput: { baseId: 1, view: StatvizDashboard, validUntil: "2100-01-01"}',  # noqa
            "...on InsufficientPermissionError { name }",
            {"name": "shareable_link:create"},
        ],
        [
            "createBeneficiaries",
            "creationInput: { baseId: 1, beneficiaryData: []}",
            "...on InsufficientPermissionError { name }",
            {"name": "beneficiary:create"},
        ],
        # Test case 9.2.6
        [
            "createBeneficiary",
            """creationInput: { firstName: "First", lastName: "Last", baseId: 1,
                groupIdentifier: "1312" }""",
            "...on InsufficientPermissionError { name }",
            {"name": "beneficiary:create"},
        ],
        # Test case 9.2.11
        [
            "updateBeneficiary",
            'updateInput: { id: 3, firstName: "First" }',
            "...on InsufficientPermissionError { name }",
            {"name": "beneficiary:edit"},
        ],
        [
            "assignTagsToBeneficiaries",
            "updateInput: { ids: [3], tagIds: [3] }",
            "...on InsufficientPermissionError { name }",
            {"name": "tags_relation:write"},
        ],
        [
            "unassignTagsFromBeneficiaries",
            "updateInput: { ids: [3], tagIds: [3] }",
            "...on InsufficientPermissionError { name }",
            {"name": "tags_relation:write"},
        ],
        # Test case 9.2.21
        [
            "deactivateBeneficiaries",
            "ids: [3]",
            "...on InsufficientPermissionError { name }",
            {"name": "beneficiary:delete"},
        ],
        [
            "reactivateBeneficiaries",
            "ids: [3]",
            "...on InsufficientPermissionError { name }",
            {"name": "beneficiary:edit"},
        ],
        [
            "registerServicesForBeneficiaries",
            "updateInput: { ids: [3], serviceIds: [1] }",
            "...on InsufficientPermissionError { name }",
            {"name": "services_relation:create"},
        ],
        [
            "mergeBeneficiariesIntoFamily",
            "ids: [3, 6]",
            "...on InsufficientPermissionError { name }",
            {"name": "beneficiary:edit"},
        ],
        [
            "detachBeneficiariesFromFamily",
            "ids: [5]",
            "...on InsufficientPermissionError { name }",
            {"name": "beneficiary:edit"},
        ],
        [
            "adjustCreditForBeneficiaries",
            """updateInput: { baseId: 1, creditPerAdult: 1, creditPerChild: 1 }""",
            "...on InsufficientPermissionError { name }",
            {"name": "transaction:create"},
        ],
        # Test case 8.2.112
        [
            "createBoxes",
            'creationInput: [{ locationId: 1, productId: 1, sizeName: "L" }]',
            "...on InsufficientPermissionError { name }",
            {"name": "stock:write"},
        ],
        # Test case 4.2.8
        [
            "createTag",
            """creationInput: {
                name: "cool tag",
                color: "#aabbcc",
                type: All,
                baseId: 1
            }""",
            "...on InsufficientPermissionError { name }",
            {"name": "tag:write"},
        ],
        # Test case 4.2.7
        [
            "updateTag",
            "updateInput: { id: 1 }",
            "...on InsufficientPermissionError { name }",
            {"name": "tag:write"},
        ],
        # Test case 4.2.11
        [
            "deleteTag",
            "id: 1",
            "...on InsufficientPermissionError { name }",
            {"name": "tag:write"},
        ],
        # Test case 4.2.49
        [
            "deleteTags",
            "ids: [1, 2]",
            "...on InsufficientPermissionError { name }",
            {"name": "tag:write"},
        ],
        # Test case 8.2.96
        [
            "createBoxFromBox",
            """creationInput: {
                sourceBoxLabelIdentifier: "24682468",
                locationId: 1,
                numberOfItems: 1
            }""",
            "...on InsufficientPermissionError { name }",
            {"name": "stock:write"},
        ],
    ],
)
def test_mutate_insufficient_permission(
    unauthorized, client, operation, mutation_input, field, response
):
    mutation = f"mutation {{ {operation}({mutation_input}) {{ {field} }} }}"
    actual_response = assert_successful_request(client, mutation)
    assert actual_response == response


@pytest.mark.parametrize(
    "operation,mutation_input,field,response",
    [
        # Test case 8.2.39
        [
            "createCustomProduct",
            """creationInput:
            { baseId: 2, name: "a", categoryId: 12, sizeRangeId: 1, gender: none}""",
            "...on UnauthorizedForBaseError { id }",
            {"id": "2"},
        ],
        # Test case 8.2.49
        [
            "editCustomProduct",
            "editInput: { id: 2, price: 20 }",
            "...on UnauthorizedForBaseError { id }",
            {"id": "3"},
        ],
        # Test case 8.2.57
        [
            "deleteProduct",
            "id: 2",
            "...on UnauthorizedForBaseError { id }",
            {"id": "3"},
        ],
        # Test case 8.2.65
        [
            "enableStandardProduct",
            """enableInput: { baseId: 2, standardProductId: 2 }""",
            "...on UnauthorizedForBaseError { id }",
            {"id": "2"},
        ],
        # Test case 8.2.89
        [
            "enableStandardProducts",
            """enableInput: { baseId: 2, standardProductIds: [2] }""",
            "...on UnauthorizedForBaseError { id }",
            {"id": "2"},
        ],
        # Test case 8.2.73
        [
            "editStandardProductInstantiation",
            "editInput: { id: 7, price: 20 }",
            "...on UnauthorizedForBaseError { id }",
            {"id": "3"},
        ],
        # Test case 8.2.82
        [
            "disableStandardProduct",
            "instantiationId: 7",
            "...on UnauthorizedForBaseError { id }",
            {"id": "3"},
        ],
        # Test case 8.2.22f
        [
            "moveBoxesToLocation",
            'updateInput: { labelIdentifiers: ["12345678"], locationId: 2 }',
            "...on UnauthorizedForBaseError { id }",
            {"id": "3"},
        ],
        # Test case 8.2.23f
        [
            "assignTagsToBoxes",
            'updateInput: { labelIdentifiers: ["12345678"], tagIds: [4] }',
            "...on BoxesTagsOperationResult { tagErrorInfo { id error { ...on UnauthorizedForBaseError { id } } } }",  # noqa
            {"tagErrorInfo": [{"error": {"id": "2"}, "id": "4"}]},
        ],
        # Test case 8.2.24f
        [
            "unassignTagsFromBoxes",
            'updateInput: { labelIdentifiers: ["12345678"], tagIds: [4] }',
            "...on BoxesTagsOperationResult { tagErrorInfo { id error { ...on UnauthorizedForBaseError { id } } } }",  # noqa
            {"tagErrorInfo": [{"error": {"id": "2"}, "id": "4"}]},
        ],
        # Test case 12.2.5
        [
            "createShareableLink",
            'creationInput: { baseId: 3, view: StatvizDashboard, validUntil: "2100-01-01"}',  # noqa
            "...on UnauthorizedForBaseError { id }",
            {"id": "3"},
        ],
        [
            "createBeneficiaries",
            "creationInput: { baseId: 3, beneficiaryData: []}",
            "...on UnauthorizedForBaseError { id }",
            {"id": "3"},
        ],
        # Test case 9.2.6
        [
            "createBeneficiary",
            """creationInput: { firstName: "First", lastName: "Last", baseId: 2,
                groupIdentifier: "1312" }""",
            "...on UnauthorizedForBaseError { id }",
            {"id": "2"},
        ],
        # Test case 9.2.15
        [
            "updateBeneficiary",
            'updateInput: { id: 4, firstName: "First" }',
            "...on UnauthorizedForBaseError { id }",
            {"id": "3"},
        ],
        [
            "deactivateBeneficiaries",
            "ids: [4]",
            "...on BeneficiariesResult { invalidBeneficiaryIds }",
            {"invalidBeneficiaryIds": [4]},
        ],
        [
            "reactivateBeneficiaries",
            "ids: [4]",
            "...on BeneficiariesResult { invalidBeneficiaryIds }",
            {"invalidBeneficiaryIds": [4]},
        ],
        [
            "mergeBeneficiariesIntoFamily",
            "ids: [3, 6, 4]",
            "...on BeneficiariesResult { invalidBeneficiaryIds }",
            {"invalidBeneficiaryIds": [4]},
        ],
        [
            "detachBeneficiariesFromFamily",
            "ids: [4]",
            "...on BeneficiariesResult { invalidBeneficiaryIds }",
            {"invalidBeneficiaryIds": [4]},
        ],
        [
            "adjustCreditForBeneficiaries",
            """updateInput: { baseId: 2, creditPerAdult: 1, creditPerChild: 1 }""",
            "...on UnauthorizedForBaseError { id }",
            {"id": "2"},
        ],
        # Test case 8.2.111
        [
            "createBoxes",
            'creationInput: [{ locationId: 2, productId: 1, sizeName: "L" }]',
            "...on UnauthorizedForBaseError { id }",
            {"id": "3"},
        ],
        # Test case 4.2.2
        [
            "createTag",
            """creationInput: { name: "new tag", color: "#112233", type: All,
                baseId: 2 }""",
            "...on UnauthorizedForBaseError { id }",
            {"id": "2"},
        ],
        # Test case 4.2.6
        [
            "updateTag",
            'updateInput: { id: 4, name: "name" }',
            "...on UnauthorizedForBaseError { id }",
            {"id": "2"},
        ],
        # Test case 4.2.12
        [
            "deleteTag",
            "id: 4",
            "...on UnauthorizedForBaseError { id }",
            {"id": "2"},
        ],
        # Test case 8.2.94
        [
            "createBoxFromBox",
            """creationInput: {
                sourceBoxLabelIdentifier: "24682468",
                locationId: 2,
                numberOfItems: 1
            }""",
            "...on UnauthorizedForBaseError { id }",
            {"id": "3"},
        ],
        # Test case 8.2.95
        [
            "createBoxFromBox",
            """creationInput: {
                sourceBoxLabelIdentifier: "34567890",
                locationId: 1,
                numberOfItems: 1
            }""",
            "...on UnauthorizedForBaseError { id }",
            {"id": "3"},
        ],
    ],
)
def test_mutate_unauthorized_for_base(
    client, operation, mutation_input, field, response
):
    mutation = f"mutation {{ {operation}({mutation_input}) {{ {field} }} }}"
    actual_response = assert_successful_request(client, mutation)
    assert actual_response == response


@pytest.mark.parametrize(
    "operation,query_input,field,response",
    [
        # Test case 8.1.32
        [
            "qrCode",
            'code: "1337beef"',
            "...on InsufficientPermissionError { name }",
            {"name": "qr:read"},
        ],
        [
            "beneficiaryIds",
            "baseId: 1",
            "...on InsufficientPermissionError { name }",
            {"name": "beneficiary:read"},
        ],
        # Test case 8.1.43
        [
            "standardProduct",
            "id: 1",
            "...on InsufficientPermissionError { name }",
            {"name": "standard_product:read"},
        ],
        # Test case 8.1.44
        [
            "standardProducts",
            "",
            "...on InsufficientPermissionError { name }",
            {"name": "standard_product:read"},
        ],
    ],
)
def test_query_insufficient_permission(
    unauthorized, client, operation, query_input, field, response
):
    if query_input:
        query_input = f"({query_input})"
    query = f"query {{ {operation}{query_input} {{ {field} }} }}"
    actual_response = assert_successful_request(client, query)
    assert actual_response == response


@pytest.mark.parametrize(
    "operation,query_input,field,response",
    [
        [
            "beneficiaryIds",
            "baseId: 3",
            "...on UnauthorizedForBaseError { id }",
            {"id": "3"},
        ],
        # Test case 8.1.46
        [
            "standardProducts",
            "baseId: 3",
            "...on UnauthorizedForBaseError { id }",
            {"id": "3"},
        ],
    ],
)
def test_query_unauthorized_for_base(client, operation, query_input, field, response):
    query = f"query {{ {operation}({query_input}) {{ {field} }} }}"
    actual_response = assert_successful_request(client, query)
    assert actual_response == response
