import os

import jwt
from jwt import PyJWKClient

from functools import wraps

from django.http import JsonResponse
from jwt.exceptions import PyJWTError


AUTH0_DOMAIN = os.environ["AUTH0_DOMAIN"]
AUTH0_AUDIENCE = os.environ["AUTH0_AUDIENCE"]
AUTH0_EMAIL_CLAIM = "https://papeleria-fotocopiadora-ticona/email"

AUTH0_ISSUER = f"https://{AUTH0_DOMAIN}/"
AUTH0_JWKS_URL = f"https://{AUTH0_DOMAIN}/.well-known/jwks.json"

jwks_client = PyJWKClient(AUTH0_JWKS_URL)


def validate_access_token(token):
    signing_key = jwks_client.get_signing_key_from_jwt(token)

    payload = jwt.decode(
        token,
        signing_key.key,
        algorithms=["RS256"],
        audience=AUTH0_AUDIENCE,
        issuer=AUTH0_ISSUER,
    )

    return payload


def requires_authentication(view_func):
    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        authorization = request.headers.get("Authorization", "")
        scheme, _, token = authorization.partition(" ")

        if scheme.lower() != "bearer" or not token:
            return JsonResponse(
                {"error": "Authentication required."},
                status=401,
            )

        try:
            request.auth0_payload = validate_access_token(token)
        except PyJWTError:
            return JsonResponse(
                {"error": "Invalid or expired access token."},
                status=401,
            )

        return view_func(request, *args, **kwargs)

    return wrapper

def requires_permission(permission):
    def decorator(view_func):
        @wraps(view_func)
        @requires_authentication
        def wrapper(request, *args, **kwargs):
            permissions = request.auth0_payload.get("permissions", [])

            if not isinstance(permissions, list) or permission not in permissions:
                return JsonResponse(
                    {"error": "Insufficient permissions."},
                    status=403,
                )

            return view_func(request, *args, **kwargs)

        return wrapper

    return decorator