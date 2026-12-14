from ventas.models import Venta, DetalleVenta


def create_sale(user_auth0_sub):
    return Venta.objects.create(
        usuario_auth0_sub=user_auth0_sub
    )


def create_sale_detail(sale, variant, quantity, unit_price):
    return DetalleVenta.objects.create(
        venta=sale,
        variante=variant,
        cantidad=quantity,
        precio_unitario=unit_price
    )