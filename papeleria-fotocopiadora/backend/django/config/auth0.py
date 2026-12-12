import os

import jwt
from jwt import PyJWKClient

from functools import wraps

from django.http import JsonResponse
from jwt.exceptions import PyJWTError


AUTH0_DOMAIN = os.environ["AUTH0_DOMAIN"]
AUTH0_AUDIENCE = os.environ["AUTH0_AUDIENCE"]

AUTH0_ISSUER = f"https://{AUTH0_DOMAIN}/"
AUTH0_JWKS_URL = f"https://{AUTH0_DOMAIN}/.well-known/jwks.json"

jwks_client = PyJWKClient(AUTH0_JWKS_URL)


def validar_access_token(token):
    signing_key = jwks_client.get_signing_key_from_jwt(token)

    payload = jwt.decode(
        token,
        signing_key.key,
        algorithms=["RS256"],
        audience=AUTH0_AUDIENCE,
        issuer=AUTH0_ISSUER,
    )

    return payload

def requiere_autenticacion(view_func):
    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        authorization = request.headers.get("Authorization", "")
        scheme, _, token = authorization.partition(" ")

        if scheme.lower() != "bearer" or not token:
            return JsonResponse(
                {"error": "Se requiere autenticacion."},
                status=401,
            )

        try:
            request.auth0_payload = validar_access_token(token)
        except PyJWTError:
            return JsonResponse(
                {"error": "Access Token invalido o expirado."},
                status=401,
            )

        return view_func(request, *args, **kwargs)

    return wrapper