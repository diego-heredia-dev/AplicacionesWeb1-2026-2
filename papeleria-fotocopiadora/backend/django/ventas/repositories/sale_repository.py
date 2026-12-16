from datetime import datetime, time, timedelta

from django.db.models import Prefetch
from django.utils import timezone

from ventas.models import Venta, DetalleVenta


def create_sale(user_auth0_sub, user_email):
    return Venta.objects.create(
        usuario_auth0_sub=user_auth0_sub,
        usuario_email=user_email
    )


def create_sale_detail(sale, variant, quantity, unit_price):
    return DetalleVenta.objects.create(
        venta=sale,
        variante=variant,
        cantidad=quantity,
        precio_unitario=unit_price
    )


def get_active_sales(start_date, end_date):
    current_timezone = timezone.get_current_timezone()

    start_datetime = timezone.make_aware(
        datetime.combine(start_date, time.min),
        current_timezone
    )

    end_datetime = timezone.make_aware(
        datetime.combine(end_date + timedelta(days=1), time.min),
        current_timezone
    )

    return Venta.objects.filter(
        fecha_eliminacion__isnull=True,
        fecha__gte=start_datetime,
        fecha__lt=end_datetime
    ).prefetch_related(
        Prefetch(
            "detalles",
            queryset=DetalleVenta.objects.select_related(
                "variante",
                "variante__producto"
            ).order_by("id")
        )
    ).order_by("-fecha", "-id")