import os
from functools import wraps

import jwt
from flask import jsonify, request
from jwt import PyJWKClient
from jwt.exceptions import PyJWTError


AUTH0_DOMAIN = os.environ["AUTH0_DOMAIN"]
AUTH0_AUDIENCE = os.environ["AUTH0_AUDIENCE"]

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
    def wrapper(*args, **kwargs):
        authorization = request.headers.get("Authorization", "")
        scheme, _, token = authorization.partition(" ")

        if scheme.lower() != "bearer" or not token:
            return jsonify({
                "error": "Authentication required."
            }), 401

        try:
            request.auth0_payload = validate_access_token(token)
        except PyJWTError:
            return jsonify({
                "error": "Invalid or expired access token."
            }), 401

        return view_func(*args, **kwargs)

    return wrapper

def requires_permission(permission):
    def decorator(view_func):
        @wraps(view_func)
        @requires_authentication
        def wrapper(*args, **kwargs):
            permissions = request.auth0_payload.get("permissions", [])

            if not isinstance(permissions, list) or permission not in permissions:
                return jsonify({
                    "error": "Insufficient permissions."
                }), 403

            return view_func(*args, **kwargs)

        return wrapper

    return decorator