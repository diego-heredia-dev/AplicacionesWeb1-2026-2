from flask import Flask, jsonify, request

from .auth0 import requires_authentication


def create_app():
    app = Flask(__name__)

    @app.get("/health")
    def health():
        return {"status": "ok"}

    return app