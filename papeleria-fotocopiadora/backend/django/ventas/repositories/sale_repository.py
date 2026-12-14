from ventas.models import Venta, DetalleVenta
from django.db.models import Prefetch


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

def get_active_sales():
    return Venta.objects.filter(
        fecha_eliminacion__isnull=True
    ).prefetch_related(
        Prefetch(
            "detalles",
            queryset=DetalleVenta.objects.select_related(
                "variante",
                "variante__producto"
            ).order_by("id")
        )
    ).order_by("-fecha", "-id")