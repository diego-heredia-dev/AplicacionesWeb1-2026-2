from django.db import models
from django.db.models import F, Q


class MovimientoInventario(models.Model):

    class TipoOperacion(models.TextChoices):
        ENTRADA = 'entrada', 'Entrada'
        AJUSTE = 'ajuste', 'Ajuste'
        VENTA = 'venta', 'Venta'
        REVERSIÓN_VENTA = 'reversion_venta', 'Reversión de venta'
        INICIALIZACION = 'inicializacion', 'Inicialización'
    
    variante = models.ForeignKey(
        'inventario.VarianteProducto',
        on_delete=models.PROTECT,
        related_name='movimientos'
    )
    tipo_operacion = models.CharField(
        max_length=20,
        choices=TipoOperacion.choices
    )
    cantidad_anterior = models.PositiveIntegerField(null=True, blank=True)
    variacion = models.IntegerField(null=True, blank=True)
    cantidad_resultante = models.PositiveIntegerField()
    fecha = models.DateTimeField(auto_now_add=True)
    usuario_auth0_sub = models.CharField(max_length=255)
    usuario_email = models.EmailField(
        max_length=254,
        null=True,
        blank=True
    )
    
    venta = models.ForeignKey(
        'ventas.Venta',
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='movimientos_inventario'
    )
    
    class Meta:
        db_table = 'movimientos_inventario'
        ordering = ['-fecha']
        indexes = [
            models.Index(
                fields=['variante', '-fecha'],
                name='idx_mov_variante_fecha'
            ),
            models.Index(
                fields=['-fecha'],
                name='idx_mov_fecha'
            ),
        ]
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(
                        tipo_operacion='inicializacion',
                        cantidad_anterior__isnull=True,
                        variacion__isnull=True
                    )
                    |
                    (
                        ~Q(tipo_operacion='inicializacion')
                        & Q(cantidad_anterior__isnull=False)
                        & Q(variacion__isnull=False)
                        & Q(cantidad_resultante=F('cantidad_anterior') + F('variacion'))
                    )
                ),
                name='ck_mov_cantidad_resultante'
            ),
        ]

    def __str__(self):
        return f'{self.variante} - {self.tipo_operacion} - {self.fecha}'