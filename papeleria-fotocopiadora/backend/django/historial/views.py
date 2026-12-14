from django.http import JsonResponse
from django.views.decorators.http import require_http_methods

from config.auth0 import requires_permission
from historial.services import movement_service


@require_http_methods(["GET"])
@requires_permission("inventory-history:read")
def get_inventory_history(request):
    data = movement_service.get_inventory_movements()
    return JsonResponse(data, safe=False)