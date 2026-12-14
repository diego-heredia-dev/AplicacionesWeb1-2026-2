from flask import Flask

from .config import Config
from .extensions import db


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    db.init_app(app)

    from .routes import bp as metrics_bp
    app.register_blueprint(metrics_bp)

    @app.get("/health")
    def health():
        return {"status": "ok"}

    return app