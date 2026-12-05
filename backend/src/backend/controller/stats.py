from flask import Blueprint, jsonify
from backend.classes.stats import Stats
from backend.utils.error_handler import handle_error

stats_bp = Blueprint('stats', __name__, url_prefix='/api/dog/stats')

stats_controller = Stats()

@stats_bp.get('/standings/ytd/<stat_type>/<int:year>')
def get_ytd_standings(stat_type, year):
    results = stats_controller.get_ytd_standings(stat_type, year)
    return jsonify({
        'success': True,
        'data': results,
        'stat_type': stat_type,
        'year': year,
        'count': len(results)
    }), 200

@stats_bp.get('/<cwa_number>')
@stats_bp.get('/<cwa_number>/year/<int:year>')
def get_dog_info(cwa_number, year=None):
    result = stats_controller.get_dog_info(cwa_number, year)
    if not result:
        return jsonify({'success': False, 'error': 'Dog not found'}), 404
    return jsonify({'success': True, 'data': result}), 200
    
