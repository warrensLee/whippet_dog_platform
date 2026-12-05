from werkzeug.exceptions import HTTPException
from backend.utils.error_handler import logger
from flask import jsonify
import os
from flask import Blueprint
from .controller.authentication import auth_bp
from .controller.change_log import change_log_bp
from .controller.dog_owner import dog_owner_bp
from .controller.dog_title import dog_title_bp
from .controller.dog import dog_bp
from .controller.database import database_bp
from .controller.importer import import_bp
from .controller.meet import meet_bp
from .controller.meet_result import meet_result_bp
from .controller.person import person_bp
from .controller.stats import stats_bp
from .controller.title_type import title_type_bp
from .controller.user_role import user_role_bp
from backend.database import get_conn
from backend.utils.error_handler import handle_error

api_bp = Blueprint("api", __name__, url_prefix="/api")

main_bp = Blueprint("main", __name__)

@api_bp.get("/turnstile")
def turnstile():
    return os.environ["CF_TURNSTILE_SITE_KEY"], 200

@api_bp.get("/health")
def health():
    """Health check endpoint"""
    with get_conn() as conn:
        cur = conn.cursor(dictionary=True)
        try:
            cur.execute("SELECT 1;")
            cur.fetchall()
            return "OK", 200
        except Exception as e:
            return handle_error(e, "Database error")
        finally:
            cur.close()

def app_error_handler(error):
    logger.exception(f"{str(error)}")
    if isinstance(error, HTTPException):
      return jsonify({"ok": False, "error": error.description}), error.code 
    return jsonify({"ok":False, "error": "An internal server error has occurred"}), 500

def register_routes(app):
    """Register all blueprints with the Flask app"""
    app.register_blueprint(api_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(change_log_bp)
    app.register_blueprint(dog_owner_bp)
    app.register_blueprint(dog_title_bp)
    app.register_blueprint(dog_bp)
    app.register_blueprint(database_bp)
    app.register_blueprint(import_bp)
    app.register_blueprint(meet_bp)
    app.register_blueprint(meet_result_bp)
    app.register_blueprint(person_bp)
    app.register_blueprint(stats_bp)
    app.register_blueprint(title_type_bp)
    app.register_blueprint(user_role_bp)
    app.register_blueprint(main_bp)