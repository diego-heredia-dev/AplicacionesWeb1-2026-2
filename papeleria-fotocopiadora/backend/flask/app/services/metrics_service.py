from decimal import Decimal

from app.repositories.metrics_repository import get_monthly_sales, get_best_selling_products

def get_monthly_sales_data(year):
    sales = get_monthly_sales(year)

    monthly_sales = {
        int(row.mes): row
        for row in sales
    }

    result = []

    for month in range(1, 13):
        sale = monthly_sales.get(month)

        result.append({
            "month": month,
            "sales_count": sale.cantidad_ventas if sale else 0,
            "total_sales": str(
                sale.total_ventas if sale and sale.total_ventas is not None
                else Decimal("0.00")
            )
        })

    return result


def get_best_selling_products_data(year, month=None, limit=10):
    products = get_best_selling_products(year, month, limit)

    return [
        {
            "product_id": product.producto_id,
            "product": product.producto,
            "quantity_sold": product.cantidad_vendida
        }
        for product in products
    ]