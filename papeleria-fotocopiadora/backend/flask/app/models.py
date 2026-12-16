from .extensions import db


class Producto(db.Model):
    __tablename__ = "productos"

    id = db.Column(db.BigInteger, primary_key=True)
    nombre = db.Column(db.String(150), unique=True, nullable=False)
    fecha_eliminacion = db.Column(db.DateTime, nullable=True)

    variantes = db.relationship(
        "VarianteProducto",
        back_populates="producto"
    )


class VarianteProducto(db.Model):
    __tablename__ = "variantes_producto"

    id = db.Column(db.BigInteger, primary_key=True)
    producto_id = db.Column(
        db.BigInteger,
        db.ForeignKey("productos.id"),
        nullable=False
    )
    color = db.Column(db.String(50), nullable=False, default="")
    unidad_medida = db.Column(db.String(30), nullable=False)
    cantidad = db.Column(db.BigInteger, nullable=True)
    precio_venta = db.Column(db.Numeric(10, 2), nullable=True)
    fecha_eliminacion = db.Column(db.DateTime, nullable=True)

    producto = db.relationship(
        "Producto",
        back_populates="variantes"
    )

    detalles_venta = db.relationship(
        "DetalleVenta",
        back_populates="variante"
    )


class Venta(db.Model):
    __tablename__ = "ventas"

    id = db.Column(db.BigInteger, primary_key=True)
    fecha = db.Column(db.DateTime, nullable=False)
    usuario_auth0_sub = db.Column(db.String(255), nullable=False)
    fecha_eliminacion = db.Column(db.DateTime, nullable=True)

    detalles = db.relationship(
        "DetalleVenta",
        back_populates="venta"
    )


class DetalleVenta(db.Model):
    __tablename__ = "detalles_venta"

    id = db.Column(db.BigInteger, primary_key=True)
    venta_id = db.Column(
        db.BigInteger,
        db.ForeignKey("ventas.id"),
        nullable=False
    )
    variante_id = db.Column(
        db.BigInteger,
        db.ForeignKey("variantes_producto.id"),
        nullable=False
    )
    cantidad = db.Column(db.BigInteger, nullable=False)
    precio_unitario = db.Column(db.Numeric(10, 2), nullable=False)

    venta = db.relationship(
        "Venta",
        back_populates="detalles"
    )
    variante = db.relationship(
        "VarianteProducto",
        back_populates="detalles_venta"
    )


class MovimientoInventario(db.Model):
    __tablename__ = "movimientos_inventario"

    id = db.Column(db.BigInteger, primary_key=True)
    variante_id = db.Column(
        db.BigInteger,
        db.ForeignKey("variantes_producto.id"),
        nullable=False
    )
    tipo_operacion = db.Column(db.String(20), nullable=False)
    cantidad_anterior = db.Column(db.BigInteger, nullable=False)
    variacion = db.Column(db.BigInteger, nullable=False)
    cantidad_resultante = db.Column(db.BigInteger, nullable=False)
    fecha = db.Column(db.DateTime, nullable=False)
    usuario_auth0_sub = db.Column(db.String(255), nullable=False)
    venta_id = db.Column(
        db.BigInteger,
        db.ForeignKey("ventas.id"),
        nullable=True
    )

    variante = db.relationship("VarianteProducto")
    venta = db.relationship("Venta")