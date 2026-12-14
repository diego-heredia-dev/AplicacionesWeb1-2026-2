from datetime import datetime

from sqlalchemy import func

from app.extensions import db
from app.models import Venta, DetalleVenta


def get_monthly_sales(year):
    start_date = datetime(year, 1, 1)
    end_date = datetime(year + 1, 1, 1)

    return (
        db.session.query(
            func.extract("month", Venta.fecha).label("mes"),
            func.count(func.distinct(Venta.id)).label("cantidad_ventas"),
            func.sum(
                DetalleVenta.cantidad * DetalleVenta.precio_unitario
            ).label("total_ventas")
        )
        .join(DetalleVenta, DetalleVenta.venta_id == Venta.id)
        .filter(
            Venta.fecha_eliminacion.is_(None),
            Venta.fecha >= start_date,
            Venta.fecha < end_date
        )
        .group_by(func.extract("month", Venta.fecha))
        .order_by(func.extract("month", Venta.fecha))
        .all()
    )