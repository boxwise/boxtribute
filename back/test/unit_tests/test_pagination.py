from types import SimpleNamespace

import pytest

from boxtribute_server.graph_ql.pagination import (
    Cursor,
    generate_page,
    pagination_parameters,
)


@pytest.mark.parametrize(
    "pagination_input, expected_forwards",
    [
        ({"first": 0}, True),
        ({"after": "MDAwMDAwMDI=", "first": 0}, True),
        ({"before": "MDAwMDAwMDI=", "last": 0}, False),
    ],
)
def test_pagination_parameters_preserves_zero_limit(
    pagination_input, expected_forwards
):
    cursor, limit = pagination_parameters(pagination_input)

    assert limit == 0
    assert cursor.forwards is expected_forwards


@pytest.mark.parametrize(
    "forwards, has_other_page, expected_previous, expected_next",
    [(True, False, False, True), (False, False, True, False)],
)
def test_zero_limit_page_is_empty_and_has_no_cursors(
    forwards, has_other_page, expected_previous, expected_next
):
    class StubCursor:
        def __init__(self):
            self.forwards = forwards

        def has_next_previous_page(self, *conditions, elements, **kwargs):
            return has_other_page

    page = generate_page(
        elements=[SimpleNamespace(id=1)],
        cursor=StubCursor(),
        limit=0,
        selection=SimpleNamespace(count=lambda: 1),
    )

    assert page["elements"] == []
    page_info = page["page_info"]
    assert page_info.has_previous_page is expected_previous
    assert page_info.has_next_page is expected_next
    assert page_info.start_cursor == ""
    assert page_info.end_cursor == ""
