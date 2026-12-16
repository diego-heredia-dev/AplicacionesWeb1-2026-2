from decimal import Decimal

from django.db import transaction

from historial.models import MovimientoInventario
from historial.services import movement_service
from inventario.repositories import product_repository
from ventas.exceptions import SaleValidationError, SaleVariantNotFoundError
from ventas.repositories import sale_repository


def create_sale(data, user_auth0_sub, user_email):
    if not isinstance(data, dict) or set(data) != {"detalles"}:
        raise SaleValidationError("Invalid request data.")

    details = data["detalles"]

    if not isinstance(details, list) or not details:
        raise SaleValidationError("At least one sale detail is required.")

    variant_ids = []
    quantities = {}

    for detail in details:
        if not isinstance(detail, dict) or set(detail) != {"variante_id", "cantidad"}:
            raise SaleValidationError("Invalid sale detail.")

        variant_id = detail["variante_id"]
        quantity = detail["cantidad"]

        if isinstance(variant_id, bool) or not isinstance(variant_id, int) or variant_id <= 0:
            raise SaleValidationError("Invalid variant ID.")

        if isinstance(quantity, bool) or not isinstance(quantity, int) or quantity <= 0:
            raise SaleValidationError("Invalid sale quantity.")

        if variant_id in quantities:
            raise SaleValidationError("Duplicate variant in sale.")

        variant_ids.append(variant_id)
        quantities[variant_id] = quantity

    with transaction.atomic():
        variants = product_repository.get_active_variants_by_ids_for_update(
            variant_ids
        )

        if len(variants) != len(variant_ids):
            raise SaleVariantNotFoundError("One or more variants were not found.")

        sale = sale_repository.create_sale(user_auth0_sub, user_email)
        total = Decimal("0.00")
        created_details = []

        for variant in variants:
            quantity = quantities[variant.id]

            if variant.cantidad is None:
                raise SaleValidationError(
                    "A variant has no initial stock quantity."
                )

            if variant.precio_venta is None:
                raise SaleValidationError(
                    "A variant has no sale price."
                )

            if quantity > variant.cantidad:
                raise SaleValidationError(
                    f"Insufficient stock for variant {variant.id}."
                )

            previous_quantity = variant.cantidad
            resulting_quantity = previous_quantity - quantity
            variation = -quantity
            unit_price = variant.precio_venta
            subtotal = unit_price * quantity

            sale_repository.create_sale_detail(
                sale=sale,
                variant=variant,
                quantity=quantity,
                unit_price=unit_price
            )

            variant.cantidad = resulting_quantity
            product_repository.save_variant(variant, ["cantidad"])

            movement_service.register_stock_change(
                variant=variant,
                previous_quantity=previous_quantity,
                variation=variation,
                resulting_quantity=resulting_quantity,
                user_auth0_sub=user_auth0_sub,
                user_email=user_email,
                operation_type=MovimientoInventario.TipoOperacion.VENTA,
                sale=sale
            )

            total += subtotal

            created_details.append({
                "variante_id": variant.id,
                "producto": variant.producto.nombre,
                "color": variant.color,
                "unidad_medida": variant.unidad_medida,
                "cantidad": quantity,
                "precio_unitario": str(unit_price),
                "subtotal": str(subtotal)
            })

    return {
        "id": sale.id,
        "fecha": sale.fecha.isoformat(),
        "detalles": created_details,
        "total": str(total)
    }

def get_sales(start_date, end_date):
    sales = sale_repository.get_active_sales(
        start_date,
        end_date
    )

    result = []

    for sale in sales:
        details = []
        total = Decimal("0.00")

        for detail in sale.detalles.all():
            subtotal = detail.subtotal
            total += subtotal

            details.append({
                "id": detail.id,
                "variante_id": detail.variante_id,
                "producto": {
                    "id": detail.variante.producto_id,
                    "nombre": detail.variante.producto.nombre
                },
                "variante": {
                    "id": detail.variante_id,
                    "color": detail.variante.color,
                    "unidad_medida": detail.variante.unidad_medida
                },
                "cantidad": detail.cantidad,
                "precio_unitario": str(detail.precio_unitario),
                "subtotal": str(subtotal)
            })

        result.append({
            "id": sale.id,
            "fecha": sale.fecha.isoformat(),
            "usuario_auth0_sub": sale.usuario_auth0_sub,
            "usuario_email": sale.usuario_email,
            "detalles": details,
            "total": str(total)
        })

    return result