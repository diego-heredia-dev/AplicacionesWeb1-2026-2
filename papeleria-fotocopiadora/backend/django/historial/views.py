from django.http import JsonResponse
from django.utils.dateparse import parse_date
from django.views.decorators.http import require_http_methods

from config.auth0 import requires_permission
from historial.services import movement_service


@require_http_methods(["GET"])
@requires_permission("inventory-history:read")
def get_inventory_history(request):
    start_date = parse_date(request.GET.get("start_date", ""))
    end_date = parse_date(request.GET.get("end_date", ""))

    if start_date is None or end_date is None:
        return JsonResponse(
            {"error": "Valid start_date and end_date parameters are required."},
            status=400
        )

    if start_date > end_date:
        return JsonResponse(
            {"error": "start_date cannot be later than end_date."},
            status=400
        )

    data = movement_service.get_inventory_movements(
        start_date,
        end_date
    )

    return JsonResponse(data, safe=False)