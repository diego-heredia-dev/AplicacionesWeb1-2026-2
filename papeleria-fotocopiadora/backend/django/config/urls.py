from django.http import JsonResponse
from django.urls import path

from config.auth0 import requires_authentication


def health(request):
    return JsonResponse({"status": "ok"})


urlpatterns = [
    path("api/health", health),
]