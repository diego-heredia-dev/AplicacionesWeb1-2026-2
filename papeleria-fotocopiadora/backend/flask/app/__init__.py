from flask import Flask, jsonify, request

from .auth0 import requires_authentication


def create_app():
    app = Flask(__name__)

    @app.get("/health")
    def health():
        return {"status": "ok"}

    @app.get("/auth-test")
    @requires_authentication
    def auth_test():
        return jsonify({
            "message": "Authentication successful.",
            "user": request.auth0_payload["sub"],
        })

    return app