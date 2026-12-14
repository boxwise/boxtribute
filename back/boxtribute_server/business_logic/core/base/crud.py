from ....models.definitions.base import Base
from ....models.utils import save_update_to_history


@save_update_to_history(
    fields=[
        Base.cyclic_credit_per_adult,
        Base.cyclic_credit_per_child,
        Base.cycle_start,
    ]
)
def update_base(
    *,
    id,
    base,
    user_id,
    now,
    cyclic_credit_per_adult=None,
    cyclic_credit_per_child=None,
):
    if cyclic_credit_per_adult is not None:
        base.cyclic_credit_per_adult = cyclic_credit_per_adult
    if cyclic_credit_per_child is not None:
        base.cyclic_credit_per_child = cyclic_credit_per_child
    if cyclic_credit_per_adult is not None or cyclic_credit_per_child is not None:
        base.cycle_start = now

    return base
