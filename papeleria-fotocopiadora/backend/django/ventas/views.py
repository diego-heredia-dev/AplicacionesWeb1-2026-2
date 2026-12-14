import json

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from config.auth0 import requires_permission
from ventas.exceptions import SaleValidationError, SaleVariantNotFoundError
from ventas.services import sale_service


@csrf_exempt
@require_http_methods(["POST"])
@requires_permission("sales:create")
def create_sale(request):
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({"error": "Invalid JSON body."}, status=400)

    try:
        result = sale_service.create_sale(
            data,
            request.auth0_payload["sub"]
        )
    except SaleValidationError as error:
        return JsonResponse({"error": str(error)}, status=400)
    except SaleVariantNotFoundError as error:
        return JsonResponse({"error": str(error)}, status=404)

    return JsonResponse(result, status=201)

@require_http_methods(["GET"])
@requires_permission("sales:read")
def get_sales(request):
    data = sale_service.get_sales()
    return JsonResponse(data, safe=False)

@csrf_exempt
@require_http_methods(["GET", "POST"])
def sales_endpoint(request):
    if request.method == "GET":
        return get_sales(request)

    return create_sale(request)