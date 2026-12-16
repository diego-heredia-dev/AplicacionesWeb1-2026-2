from django.db.models import Prefetch

from inventario.models import Producto, VarianteProducto


def get_active_products():
    return Producto.objects.filter(
        fecha_eliminacion__isnull=True
    ).prefetch_related(
        Prefetch(
            "variantes",
            queryset=VarianteProducto.objects.filter(
                fecha_eliminacion__isnull=True
            )
        )
    )


def get_product_by_name(name):
    return Producto.objects.filter(nombre=name).first()


def create_product(name):
    return Producto.objects.create(nombre=name)


def get_variant_by_identity(product, color, unit):
    return VarianteProducto.objects.filter(
        producto=product,
        color=color,
        unidad_medida=unit
    ).first()


def create_variant(product, color, unit, quantity, sale_price):
    return VarianteProducto.objects.create(
        producto=product,
        color=color,
        unidad_medida=unit,
        cantidad=quantity,
        precio_venta=sale_price
    )


def save_product(product, update_fields):
    product.save(update_fields=update_fields)


def save_variant(variant, update_fields):
    variant.save(update_fields=update_fields)

def get_active_product_by_id(product_id):
    return Producto.objects.filter(
        id=product_id,
        fecha_eliminacion__isnull=True
    ).first()

def product_name_exists(name, exclude_id):
    return Producto.objects.filter(
        nombre=name
    ).exclude(
        id=exclude_id
    ).exists()

def get_active_variant_by_id(variant_id):
    return VarianteProducto.objects.filter(
        id=variant_id,
        fecha_eliminacion__isnull=True,
        producto__fecha_eliminacion__isnull=True
    ).first()


def variant_identity_exists(product, color, unit, exclude_id):
    return VarianteProducto.objects.filter(
        producto=product,
        color=color,
        unidad_medida=unit
    ).exclude(
        id=exclude_id
    ).exists()

def get_active_variant_by_id_for_update(variant_id):
    return VarianteProducto.objects.select_for_update().filter(
        id=variant_id,
        fecha_eliminacion__isnull=True,
        producto__fecha_eliminacion__isnull=True
    ).first()

def get_active_variants_by_ids_for_update(variant_ids):
    return list(
        VarianteProducto.objects.select_for_update()
        .select_related("producto")
        .filter(
            id__in=variant_ids,
            fecha_eliminacion__isnull=True,
            producto__fecha_eliminacion__isnull=True
        )
        .order_by("id")
    )

def get_active_product_by_id_for_update(product_id):
    return Producto.objects.select_for_update().filter(
        id=product_id,
        fecha_eliminacion__isnull=True
    ).first()