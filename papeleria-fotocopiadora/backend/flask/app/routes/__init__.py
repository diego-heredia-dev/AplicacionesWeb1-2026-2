from flask import Blueprint

bp = Blueprint("metrics", __name__)

from . import metrics_routes