from flask import jsonify, request

from . import bp
from app.auth0 import requires_permission
from app.services.metrics_service import get_monthly_sales_data, get_best_selling_products_data

@bp.route("/sales/monthly/", methods=["GET"])
@requires_permission("metrics:read")
def monthly_sales():
    year = request.args.get("year", type=int)

    if year is None:
        return jsonify({"error": "El parametro year es obligatorio y debe ser un entero"}), 400

    data = get_monthly_sales_data(year)

    return jsonify({
        "year": year,
        "monthly_sales": data
    })


@bp.route("/products/best-selling/", methods=["GET"])
@requires_permission("metrics:read")
def best_selling_products():
    year = request.args.get("year", type=int)
    month = request.args.get("month", type=int)
    limit = request.args.get("limit", default=10, type=int)

    if year is None:
        return jsonify({"error": "El parametro year es obligatorio y debe ser un entero"}), 400

    if month is not None and not 1 <= month <= 12:
        return jsonify({"error": "El parametro month debe estar entre 1 y 12"}), 400

    if limit <= 0:
        return jsonify({"error": "El parametro limit debe ser mayor que cero"}), 400

    data = get_best_selling_products_data(year, month, limit)

    return jsonify({
        "year": year,
        "month": month,
        "products": data
    })