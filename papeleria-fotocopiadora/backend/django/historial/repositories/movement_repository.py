from historial.models import MovimientoInventario


def create_movement(variant, operation_type, previous_quantity, variation, resulting_quantity, user_auth0_sub):
    return MovimientoInventario.objects.create(
        variante=variant,
        tipo_operacion=operation_type,
        cantidad_anterior=previous_quantity,
        variacion=variation,
        cantidad_resultante=resulting_quantity,
        usuario_auth0_sub=user_auth0_sub
    )