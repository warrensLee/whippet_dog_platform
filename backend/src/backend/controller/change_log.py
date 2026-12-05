from flask import Blueprint, jsonify
from backend.classes.change_log import ChangeLog
from backend.utils.auth_helpers import current_role, require_admin

change_log_bp = Blueprint("change_log", __name__, url_prefix="/api/change_log")


@change_log_bp.get("/get/<int:id>")
@require_admin
def get_change_log(id):
    change_log = ChangeLog.find_by_identifier(id)
    if not change_log:
        return jsonify({"ok": False, "error": "Change log does not exist"}), 404

    return jsonify({"ok": True, "data": change_log.to_dict()}), 200


@change_log_bp.get("/get")
@require_admin
def list_all_change_logs():
    change_logs = ChangeLog.list_all()
    return jsonify({"ok": True, "data": [c.to_dict() for c in change_logs]}), 200