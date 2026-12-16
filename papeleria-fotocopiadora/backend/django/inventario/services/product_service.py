from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.utils import timezone

from inventario.repositories import product_repository
from inventario.exceptions import ProductNotFoundError, ProductValidationError
from historial.services import movement_service


def validate_sale_price(value):
    if value is None:
        return None

    if isinstance(value, bool):
        raise ProductValidationError("Invalid sale price.")

    try:
        price = Decimal(str(value))
    except (InvalidOperation, ValueError):
        raise ProductValidationError("Invalid sale price.")

    if not price.is_finite() or price < 0:
        raise ProductValidationError("Invalid sale price.")

    if price.as_tuple().exponent < -2 or price > Decimal("99999999.99"):
        raise ProductValidationError("Invalid sale price.")

    return price

def validate_quantity(value):
    if value is None:
        return None

    if isinstance(value, bool) or not isinstance(value, int) or value < 0:
        raise ProductValidationError("Invalid quantity.")

    return value

def validate_product_name(value):
    if not isinstance(value, str):
        raise ProductValidationError("Product name must be a string.")

    name = value.strip()

    if not name:
        raise ProductValidationError("Product name is required.")

    if len(name) > 150:
        raise ProductValidationError("Product name cannot exceed 150 characters.")

    return name

def validate_variants(value):
    if not isinstance(value, list) or not value:
        raise ProductValidationError("At least one variant is required.")

    validated_variants = []
    combinations = set()

    for variant in value:
        if not isinstance(variant, dict):
            raise ProductValidationError("Each variant must be an object.")

        color = variant.get("color", "")

        if not isinstance(color, str):
            raise ProductValidationError("Variant color must be a string.")

        color = color.strip()

        if len(color) > 50:
            raise ProductValidationError("Variant color cannot exceed 50 characters.")

        unit = variant.get("unidad_medida")

        if not isinstance(unit, str) or not unit.strip():
            raise ProductValidationError("Variant unit is required.")

        unit = unit.strip()

        if len(unit) > 30:
            raise ProductValidationError("Variant unit cannot exceed 30 characters.")

        quantity = validate_quantity(variant.get("cantidad"))
        sale_price = validate_sale_price(variant.get("precio_venta"))

        combination = (color, unit)

        if combination in combinations:
            raise ProductValidationError("Duplicate variant combination.")

        combinations.add(combination)

        validated_variants.append({
            "color": color,
            "unidad_medida": unit,
            "cantidad": quantity,
            "precio_venta": sale_price,
        })

    return validated_variants

def get_products():
    products = product_repository.get_active_products()

    return [
        {
            "id": product.id,
            "nombre": product.nombre,
            "variantes": [
                {
                    "id": variant.id,
                    "color": variant.color,
                    "unidad_medida": variant.unidad_medida,
                    "cantidad": variant.cantidad,
                    "precio_venta": (
                        str(variant.precio_venta)
                        if variant.precio_venta is not None
                        else None
                    ),
                }
                for variant in product.variantes.all()
            ],
        }
        for product in products
    ]

def create_product(data):
    if not isinstance(data, dict):
        raise ProductValidationError("Request body must be a JSON object.")

    name = validate_product_name(data.get("nombre"))
    variants_data = validate_variants(data.get("variantes"))

    with transaction.atomic():
        product = product_repository.get_product_by_name(name)
        restoring_product = False

        if product is None:
            product = product_repository.create_product(name)

        elif product.fecha_eliminacion is None:
            raise ProductValidationError("Product already exists.")

        else:
            product.fecha_eliminacion = None
            product_repository.save_product(
                product,
                ["fecha_eliminacion"]
            )
            restoring_product = True

        created_variants = []

        for variant_data in variants_data:
            variant = product_repository.get_variant_by_identity(
                product,
                variant_data["color"],
                variant_data["unidad_medida"]
            )

            if variant is None:
                variant = product_repository.create_variant(
                    product,
                    variant_data["color"],
                    variant_data["unidad_medida"],
                    variant_data["cantidad"],
                    variant_data["precio_venta"]
                )

            else:
                if variant.fecha_eliminacion is None and not restoring_product:
                    raise ProductValidationError("Variant already exists.")

                variant.fecha_eliminacion = None
                variant.cantidad = variant_data["cantidad"]
                variant.precio_venta = variant_data["precio_venta"]

                product_repository.save_variant(
                    variant,
                    ["fecha_eliminacion", "cantidad", "precio_venta"]
                )

            created_variants.append({
                "id": variant.id,
                "color": variant.color,
                "unidad_medida": variant.unidad_medida,
                "cantidad": variant.cantidad,
                "precio_venta": (
                    str(variant.precio_venta)
                    if variant.precio_venta is not None
                    else None
                )
            })

    return {
        "id": product.id,
        "nombre": product.nombre,
        "variantes": created_variants
    }

def update_product(product_id, data):
    if not isinstance(data, dict):
        raise ProductValidationError("Request body must be a JSON object.")

    if not data:
        raise ProductValidationError("No fields provided for update.")

    allowed_fields = {"nombre"}

    if not set(data).issubset(allowed_fields):
        raise ProductValidationError("Invalid fields provided.")

    name = validate_product_name(data.get("nombre"))

    product = product_repository.get_active_product_by_id(product_id)

    if product is None:
        raise ProductNotFoundError("Product not found.")

    if product_repository.product_name_exists(name, product.id):
        raise ProductValidationError("Product name already exists.")

    product.nombre = name

    product_repository.save_product(
        product,
        ["nombre"]
    )

    return {
        "id": product.id,
        "nombre": product.nombre
    }

def update_variant(variant_id, data):
    if not isinstance(data, dict):
        raise ProductValidationError("Request body must be a JSON object.")

    if not data:
        raise ProductValidationError("No fields provided for update.")

    allowed_fields = {"color", "unidad_medida"}

    if not set(data).issubset(allowed_fields):
        raise ProductValidationError("Invalid fields provided.")

    variant = product_repository.get_active_variant_by_id(variant_id)

    if variant is None:
        raise ProductNotFoundError("Variant not found.")

    color = data.get("color", variant.color)
    unit = data.get("unidad_medida", variant.unidad_medida)

    if not isinstance(color, str):
        raise ProductValidationError("Variant color must be a string.")

    color = color.strip()

    if len(color) > 50:
        raise ProductValidationError("Variant color cannot exceed 50 characters.")

    if not isinstance(unit, str) or not unit.strip():
        raise ProductValidationError("Variant unit is required.")

    unit = unit.strip()

    if len(unit) > 30:
        raise ProductValidationError("Variant unit cannot exceed 30 characters.")

    if product_repository.variant_identity_exists(
        variant.producto,
        color,
        unit,
        variant.id
    ):
        raise ProductValidationError("Variant combination already exists.")

    variant.color = color
    variant.unidad_medida = unit

    product_repository.save_variant(
        variant,
        ["color", "unidad_medida"]
    )

    return {
        "id": variant.id,
        "producto_id": variant.producto_id,
        "color": variant.color,
        "unidad_medida": variant.unidad_medida,
        "cantidad": variant.cantidad,
        "precio_venta": (
            str(variant.precio_venta)
            if variant.precio_venta is not None
            else None
        )
    }

def delete_product(product_id):
    product = product_repository.get_active_product_by_id(product_id)

    if product is None:
        raise ProductNotFoundError("Product not found.")

    product.fecha_eliminacion = timezone.now()

    product_repository.save_product(
        product,
        ["fecha_eliminacion"]
    )

def delete_variant(variant_id):
    variant = product_repository.get_active_variant_by_id(variant_id)

    if variant is None:
        raise ProductNotFoundError("Variant not found.")

    variant.fecha_eliminacion = timezone.now()

    product_repository.save_variant(
        variant,
        ["fecha_eliminacion"]
    )

def update_variant_price(variant_id, data):
    if not isinstance(data, dict) or set(data) != {"sale_price"}:
        raise ProductValidationError("Invalid request data.")

    variant = product_repository.get_active_variant_by_id(variant_id)

    if variant is None:
        raise ProductNotFoundError("Variant not found.")

    sale_price = validate_sale_price(data["sale_price"])

    variant.precio_venta = sale_price
    product_repository.save_variant(variant, ["precio_venta"])

    return {
        "id": variant.id,
        "sale_price": str(variant.precio_venta) if variant.precio_venta is not None else None
    }

def update_variant_stock(variant_id,data,user_auth0_sub,user_email):
    if not isinstance(data, dict) or set(data) != {"quantity"}:
        raise ProductValidationError("Invalid request data.")

    quantity = validate_quantity(data["quantity"])

    if quantity is None:
        raise ProductValidationError("Quantity cannot be null.")

    with transaction.atomic():
        variant = product_repository.get_active_variant_by_id_for_update(variant_id)

        if variant is None:
            raise ProductNotFoundError("Variant not found.")

        previous_quantity = variant.cantidad

        if previous_quantity is not None:
            variation = quantity - previous_quantity

            if variation == 0:
                return {
                    "id": variant.id,
                    "quantity": quantity
                }

        variant.cantidad = quantity
        product_repository.save_variant(variant, ["cantidad"])

        if previous_quantity is None:
            movement_service.register_stock_initialization(
                variant=variant,
                quantity=quantity,
                user_auth0_sub=user_auth0_sub,
                user_email=user_email
            )
        else:
            movement_service.register_stock_change(
                variant=variant,
                previous_quantity=previous_quantity,
                variation=variation,
                resulting_quantity=quantity,
                user_auth0_sub=user_auth0_sub,
                user_email=user_email
            )

    return {
        "id": variant.id,
        "quantity": quantity
    }

def add_variant(product_id,data,user_auth0_sub,user_email):
    if not isinstance(data, dict):
        raise ProductValidationError("Request body must be a JSON object.")

    allowed_fields = {
        "color",
        "unidad_medida",
        "cantidad",
        "precio_venta"
    }

    if not set(data).issubset(allowed_fields):
        raise ProductValidationError("Invalid fields provided.")

    variant_data = validate_variants([data])[0]

    with transaction.atomic():
        product = product_repository.get_active_product_by_id_for_update(
            product_id
        )

        if product is None:
            raise ProductNotFoundError("Product not found.")

        variant = product_repository.get_variant_by_identity(
            product,
            variant_data["color"],
            variant_data["unidad_medida"]
        )

        if variant is not None and variant.fecha_eliminacion is None:
            raise ProductValidationError("Variant already exists.")

        if variant is None:
            previous_quantity = None

            variant = product_repository.create_variant(
                product,
                variant_data["color"],
                variant_data["unidad_medida"],
                variant_data["cantidad"],
                variant_data["precio_venta"]
            )
        else:
            previous_quantity = variant.cantidad

            variant.fecha_eliminacion = None

            if previous_quantity is not None and variant_data["cantidad"] is None:
                new_quantity = previous_quantity
            else:
                new_quantity = variant_data["cantidad"]

            variant.cantidad = new_quantity
            variant.precio_venta = variant_data["precio_venta"]

            product_repository.save_variant(
                variant,
                ["fecha_eliminacion", "cantidad", "precio_venta"]
            )

        if variant.cantidad is not None:
            if previous_quantity is None:
                movement_service.register_stock_initialization(
                    variant=variant,
                    quantity=variant.cantidad,
                    user_auth0_sub=user_auth0_sub,
                    user_email=user_email
                )
            elif variant.cantidad != previous_quantity:
                variation = variant.cantidad - previous_quantity

                movement_service.register_stock_change(
                    variant=variant,
                    previous_quantity=previous_quantity,
                    variation=variation,
                    resulting_quantity=variant.cantidad,
                    user_auth0_sub=user_auth0_sub,
                    user_email=user_email
                )

    return {
        "id": variant.id,
        "producto_id": product.id,
        "color": variant.color,
        "unidad_medida": variant.unidad_medida,
        "cantidad": variant.cantidad,
        "precio_venta": (
            str(variant.precio_venta)
            if variant.precio_venta is not None
            else None
        )
    }