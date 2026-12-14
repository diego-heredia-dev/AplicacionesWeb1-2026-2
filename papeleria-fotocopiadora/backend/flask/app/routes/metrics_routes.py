from flask import jsonify, request

from . import bp
from app.auth0 import requires_permission
from app.services.metrics_service import get_monthly_sales_data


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