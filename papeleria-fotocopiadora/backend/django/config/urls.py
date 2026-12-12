from django.http import JsonResponse
from django.urls import path

from config.auth0 import requiere_autenticacion


def health(request):
    return JsonResponse({"status": "ok"})


@requiere_autenticacion
def auth_test(request):
    return JsonResponse({
        "mensaje": "Autenticacion exitosa.",
        "usuario": request.auth0_payload["sub"],
    })


urlpatterns = [
    path("api/health", health),
    path("api/auth-test", auth_test),
]