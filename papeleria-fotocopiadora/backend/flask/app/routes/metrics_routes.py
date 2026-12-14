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
    limit = request.args.get("limit", default=10, type=int)

    if limit <= 0:
        return jsonify({"error": "El parametro limit debe ser mayor que cero"}), 400

    data = get_best_selling_products_data(limit)

    return jsonify({
        "products": data
    })