from django.http import JsonResponse
from django.urls import path

from config.auth0 import requires_authentication


def health(request):
    return JsonResponse({"status": "ok"})


@requires_authentication
def auth_test(request):
    return JsonResponse({
        "message": "Authentication successful.",
        "user": request.auth0_payload["sub"],
    })


urlpatterns = [
    path("api/health", health),
    path("api/auth-test", auth_test),
]