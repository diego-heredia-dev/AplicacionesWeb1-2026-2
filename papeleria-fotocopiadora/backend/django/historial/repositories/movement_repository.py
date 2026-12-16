from datetime import datetime, time, timedelta

from django.utils import timezone

from historial.models import MovimientoInventario


def create_movement(variant, operation_type, previous_quantity, variation, resulting_quantity, user_auth0_sub, user_email, sale=None):
    return MovimientoInventario.objects.create(
        variante=variant,
        tipo_operacion=operation_type,
        cantidad_anterior=previous_quantity,
        variacion=variation,
        cantidad_resultante=resulting_quantity,
        usuario_auth0_sub=user_auth0_sub,
        usuario_email=user_email,
        venta=sale
    )


def get_inventory_movements(start_date, end_date):
    current_timezone = timezone.get_current_timezone()

    start_datetime = timezone.make_aware(
        datetime.combine(start_date, time.min),
        current_timezone
    )

    end_datetime = timezone.make_aware(
        datetime.combine(end_date + timedelta(days=1), time.min),
        current_timezone
    )

    return MovimientoInventario.objects.select_related(
        "variante",
        "variante__producto"
    ).filter(
        fecha__gte=start_datetime,
        fecha__lt=end_datetime
    ).order_by("-fecha", "-id")