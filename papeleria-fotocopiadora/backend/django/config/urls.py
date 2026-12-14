from django.http import JsonResponse
from django.urls import include, path


def health(request):
    return JsonResponse({"status": "ok"})


urlpatterns = [
    path("api/health", health),
    path("api/", include("inventario.urls")),
    path("api/", include("historial.urls")),
    path("api/", include("ventas.urls")),
]