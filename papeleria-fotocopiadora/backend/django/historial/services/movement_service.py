from historial.models import MovimientoInventario
from historial.repositories import movement_repository


def register_stock_change(variant, previous_quantity, variation, resulting_quantity, user_auth0_sub):
    operation_type = (
        MovimientoInventario.TipoOperacion.ENTRADA
        if variation > 0
        else MovimientoInventario.TipoOperacion.AJUSTE
    )

    return movement_repository.create_movement(
        variant=variant,
        operation_type=operation_type,
        previous_quantity=previous_quantity,
        variation=variation,
        resulting_quantity=resulting_quantity,
        user_auth0_sub=user_auth0_sub
    )