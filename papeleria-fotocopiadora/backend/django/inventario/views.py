import json

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from config.auth0 import requires_permission
from inventario.exceptions import ProductNotFoundError, ProductValidationError
from inventario.services import product_service


@requires_permission("products:read")
def get_products(request):
    data = product_service.get_products()

    return JsonResponse(data, safe=False)


@requires_permission("products:create")
def create_product(request):
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse(
            {"error": "Invalid JSON body."},
            status=400
        )

    try:
        result = product_service.create_product(data)
    except ProductValidationError as error:
        return JsonResponse(
            {"error": str(error)},
            status=400
        )

    return JsonResponse(result, status=201)


@csrf_exempt
@require_http_methods(["GET", "POST"])
def products(request):
    if request.method == "GET":
        return get_products(request)

    return create_product(request)

@csrf_exempt
@require_http_methods(["PATCH"])
@requires_permission("products:update")
def update_product(request, product_id):
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse(
            {"error": "Invalid JSON body."},
            status=400
        )

    try:
        result = product_service.update_product(product_id, data)
    except ProductValidationError as error:
        return JsonResponse(
            {"error": str(error)},
            status=400
        )
    except ProductNotFoundError as error:
        return JsonResponse(
            {"error": str(error)},
            status=404
        )

    return JsonResponse(result, status=200)

@csrf_exempt
@require_http_methods(["PATCH"])
@requires_permission("products:update")
def update_variant(request, variant_id):
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse(
            {"error": "Invalid JSON body."},
            status=400
        )

    try:
        result = product_service.update_variant(variant_id, data)
    except ProductValidationError as error:
        return JsonResponse(
            {"error": str(error)},
            status=400
        )
    except ProductNotFoundError as error:
        return JsonResponse(
            {"error": str(error)},
            status=404
        )

    return JsonResponse(result, status=200)

@csrf_exempt
@require_http_methods(["DELETE"])
@requires_permission("products:delete")
def delete_product(request, product_id):
    try:
        product_service.delete_product(product_id)
    except ProductNotFoundError as error:
        return JsonResponse(
            {"error": str(error)},
            status=404
        )

    return JsonResponse({}, status=204)


@csrf_exempt
@require_http_methods(["DELETE"])
@requires_permission("products:delete")
def delete_variant(request, variant_id):
    try:
        product_service.delete_variant(variant_id)
    except ProductNotFoundError as error:
        return JsonResponse(
            {"error": str(error)},
            status=404
        )

    return JsonResponse({}, status=204)