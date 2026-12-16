from historial.models import MovimientoInventario
from historial.repositories import movement_repository

def register_stock_change(variant, previous_quantity, variation, resulting_quantity, user_auth0_sub, user_email, operation_type=None, sale=None):
    if operation_type is None:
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
        user_auth0_sub=user_auth0_sub,
        user_email=user_email,
        sale=sale
    )

def get_inventory_movements(start_date, end_date):
    movements = movement_repository.get_inventory_movements(
        start_date,
        end_date
    )

    return [
        {
            "id": movement.id,
            "fecha": movement.fecha.isoformat(),
            "tipo_operacion": movement.tipo_operacion,
            "cantidad_anterior": movement.cantidad_anterior,
            "variacion": movement.variacion,
            "cantidad_resultante": movement.cantidad_resultante,
            "usuario_auth0_sub": movement.usuario_auth0_sub,
            "usuario_email": movement.usuario_email,
            "producto": {
                "id": movement.variante.producto_id,
                "nombre": movement.variante.producto.nombre
            },
            "variante": {
                "id": movement.variante_id,
                "color": movement.variante.color,
                "unidad_medida": movement.variante.unidad_medida
            },
            "venta_id": movement.venta_id
        }
        for movement in movements
    ]

def register_stock_initialization(variant,quantity,user_auth0_sub,user_email):
    return register_stock_change(
        variant=variant,
        previous_quantity=None,
        variation=None,
        resulting_quantity=quantity,
        user_auth0_sub=user_auth0_sub,
        user_email=user_email,
        operation_type=MovimientoInventario.TipoOperacion.INICIALIZACION
    )