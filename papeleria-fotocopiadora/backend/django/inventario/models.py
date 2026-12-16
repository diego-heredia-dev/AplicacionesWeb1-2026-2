from django.db import models
from django.db.models import Q


class Producto(models.Model):
    nombre = models.CharField(max_length=150, unique=True)
    fecha_eliminacion = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'productos'
        ordering = ['nombre']

    def __str__(self):
        return self.nombre


class VarianteProducto(models.Model):
    producto = models.ForeignKey(
        Producto,
        on_delete=models.PROTECT,
        related_name='variantes'
    )
    color = models.CharField(max_length=50, blank=True, default='')
    unidad_medida = models.CharField(max_length=30)
    cantidad = models.PositiveIntegerField(null=True, blank=True)
    precio_venta = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True
    )
    fecha_eliminacion = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'variantes_producto'
        ordering = ['producto__nombre', 'color']
        constraints = [
            models.UniqueConstraint(
                fields=['producto', 'color', 'unidad_medida'],
                name='uq_variante_producto_color_unidad'
            ),
            models.CheckConstraint(
                condition=Q(cantidad__isnull=True) | Q(cantidad__gte=0),
                name='ck_variante_cantidad_no_negativa'
            ),
            models.CheckConstraint(
                condition=Q(precio_venta__isnull=True) | Q(precio_venta__gte=0),
                name='ck_variante_precio_no_negativo'
            ),
        ]

    def __str__(self):
        return f'{self.producto.nombre} - {self.color} - {self.unidad_medida}'