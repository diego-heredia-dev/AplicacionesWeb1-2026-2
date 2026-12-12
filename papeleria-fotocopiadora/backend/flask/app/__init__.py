from flask import Flask, jsonify, request

from .auth0 import requiere_autenticacion


def create_app():
    app = Flask(__name__)

    @app.get("/health")
    def health():
        return {"status": "ok"}

    @app.get("/auth-test")
    @requiere_autenticacion
    def auth_test():
        return jsonify({
            "mensaje": "Autenticacion exitosa.",
            "usuario": request.auth0_payload["sub"],
        })

    return app