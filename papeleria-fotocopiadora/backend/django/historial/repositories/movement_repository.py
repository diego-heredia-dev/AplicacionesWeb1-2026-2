from historial.models import MovimientoInventario


def create_movement(variant, operation_type, previous_quantity, variation, resulting_quantity, user_auth0_sub, sale=None):
    return MovimientoInventario.objects.create(
        variante=variant,
        tipo_operacion=operation_type,
        cantidad_anterior=previous_quantity,
        variacion=variation,
        cantidad_resultante=resulting_quantity,
        usuario_auth0_sub=user_auth0_sub,
        venta=sale
    )

def get_inventory_movements():
    return MovimientoInventario.objects.select_related(
        "variante",
        "variante__producto"
    ).order_by("-fecha", "-id")
