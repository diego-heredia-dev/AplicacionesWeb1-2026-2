from datetime import datetime

from sqlalchemy import func

from app.extensions import db
from app.models import Venta, DetalleVenta, Producto, VarianteProducto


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

from datetime import datetime

def get_best_selling_products(year, month=None, limit=10):
    if month is not None:
        start_date = datetime(year, month, 1)

        if month == 12:
            end_date = datetime(year + 1, 1, 1)
        else:
            end_date = datetime(year, month + 1, 1)
    else:
        start_date = datetime(year, 1, 1)
        end_date = datetime(year + 1, 1, 1)

    return (
        db.session.query(
            Producto.id.label("producto_id"),
            Producto.nombre.label("producto"),
            func.sum(DetalleVenta.cantidad).label("cantidad_vendida")
        )
        .join(VarianteProducto, VarianteProducto.producto_id == Producto.id)
        .join(DetalleVenta, DetalleVenta.variante_id == VarianteProducto.id)
        .join(Venta, Venta.id == DetalleVenta.venta_id)
        .filter(
            Venta.fecha_eliminacion.is_(None),
            Venta.fecha >= start_date,
            Venta.fecha < end_date
        )
        .group_by(Producto.id, Producto.nombre)
        .order_by(func.sum(DetalleVenta.cantidad).desc())
        .limit(limit)
        .all()
    )