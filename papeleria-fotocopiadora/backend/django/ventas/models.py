from django.db import models
from django.db.models import Q


class Venta(models.Model):
    fecha = models.DateTimeField(auto_now_add=True)
    usuario_auth0_sub = models.CharField(max_length=255)
    usuario_email = models.EmailField(
        max_length=254,
        null=True,
        blank=True
    )
    fecha_eliminacion = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'ventas'
        ordering = ['-fecha']

    def __str__(self):
        return f'Venta {self.id} - {self.fecha}'


class DetalleVenta(models.Model):
    venta = models.ForeignKey(
        Venta,
        on_delete=models.CASCADE,
        related_name='detalles'
    )
    variante = models.ForeignKey(
        'inventario.VarianteProducto',
        on_delete=models.PROTECT,
        related_name='detalles_venta'
    )
    cantidad = models.PositiveIntegerField()
    precio_unitario = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    class Meta:
        db_table = 'detalles_venta'
        constraints = [
            models.UniqueConstraint(
                fields=['venta', 'variante'],
                name='uq_detalle_venta_variante'
            ),
            models.CheckConstraint(
                condition=Q(cantidad__gt=0),
                name='ck_detalle_cantidad_positiva'
            ),
            models.CheckConstraint(
                condition=Q(precio_unitario__gte=0),
                name='ck_detalle_precio_no_negativo'
            ),
        ]

    def __str__(self):
        return f'{self.variante} - {self.cantidad} unidades'

    @property
    def subtotal(self):
        return self.cantidad * self.precio_unitario