"""
server_app.py — Production Flask Backend & Vercel Serverless Entrypoint
Mirrors Paragon Production & Store Plan architecture (vercel.json -> api/index.py -> Flask app).
Works identically on:
  1. Vercel Free Serverless (@vercel/python)
  2. Local Windows PC / Office LAN (with built-in 30m/60m background Poloxy auto-sync)
"""

import io
import json
import os
import threading
import time
from datetime import datetime, timedelta
from flask import Flask, jsonify, request, send_file, send_from_directory

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
IS_VERCEL = bool(os.environ.get('VERCEL') or os.environ.get('VERCEL_ENV'))

import poloxy_auto_sync
import excel_exporter

# On Vercel, repository filesystem is read-only; keep runtime cache in /tmp
TMP_STATE_PATH = '/tmp/poloxy_live_state.json' if IS_VERCEL else poloxy_auto_sync.STATE_JSON_PATH

app = Flask(__name__, static_folder=None)

SYNC_LOCK = threading.Lock()
SYNC_STATE = {
    'intervalMinutes': 30,
    'isSyncing': False,
    'lastSyncAt': None,
    'nextSyncAt': None,
    'lastError': None,
    'environment': 'vercel' if IS_VERCEL else 'local',
}


@app.after_request
def add_headers(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'
    if request.path.startswith('/api/') or request.path.endswith(('.html', '.js', '.css', '.json')):
        response.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate'
    return response


def read_live_state():
    # Prefer newer /tmp runtime cache on Vercel if present, else repo data/poloxy_live_state.json
    candidates = [TMP_STATE_PATH, poloxy_auto_sync.STATE_JSON_PATH]
    for path in candidates:
        if path and os.path.exists(path):
            try:
                with open(path, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                    if data:
                        return data
            except Exception:
                continue
    return {
        'ok': True,
        'lastSyncAt': None,
        'source': 'Awaiting first sync',
        'metrics': {},
        'discoveredCustomers': [],
        'discoveredSalesCenters': [],
        'discoveredProducts': [],
        'notifications': [],
    }


def execute_sync(source_excel=None, start_date=None, end_date=None, sync_mode='default'):
    with SYNC_LOCK:
        if SYNC_STATE['isSyncing']:
            return {'ok': False, 'error': 'Sync already in progress'}
        SYNC_STATE['isSyncing'] = True
        SYNC_STATE['lastError'] = None

    t0 = time.time()
    try:
        if IS_VERCEL:
            (
                rows, s_dt, e_dt, src,
                lmtd_rows, prev_s, prev_e,
                coll_rows, lmtd_coll_rows, coll_excluded,
                receivables_data,
            ) = poloxy_auto_sync.fetch_poloxy_delivery_notes(
                start_date, end_date, include_lmtd=True, include_receivables=False
            )
            orig_state_path = poloxy_auto_sync.STATE_JSON_PATH
            orig_data_dir = poloxy_auto_sync.DATA_DIR
            orig_live_js = poloxy_auto_sync.LIVE_JS_PATH
            try:
                poloxy_auto_sync.DATA_DIR = '/tmp'
                poloxy_auto_sync.STATE_JSON_PATH = TMP_STATE_PATH
                poloxy_auto_sync.LIVE_JS_PATH = '/tmp/poloxyLiveData.js'
                result = poloxy_auto_sync.verify_and_process_delivery_notes(
                    rows, s_dt, e_dt, src,
                    sync_mode=sync_mode,
                    duration_sec=time.time() - t0,
                    lmtd_rows=lmtd_rows,
                    prev_start_dt=prev_s,
                    prev_end_dt=prev_e,
                    coll_rows=coll_rows,
                    lmtd_coll_rows=lmtd_coll_rows,
                    coll_excluded=coll_excluded,
                    receivables_data=receivables_data,
                )
            finally:
                poloxy_auto_sync.DATA_DIR = orig_data_dir
                poloxy_auto_sync.STATE_JSON_PATH = orig_state_path
                poloxy_auto_sync.LIVE_JS_PATH = orig_live_js
        else:
            result = poloxy_auto_sync.run_sync(
                start_date=start_date, end_date=end_date, from_excel=source_excel, sync_mode=sync_mode
            )

        SYNC_STATE['lastSyncAt'] = result.get('lastSyncAt')
        return result
    except Exception as exc:
        SYNC_STATE['lastError'] = str(exc)
        return {
            'ok': False,
            'syncStatus': 'error',
            'syncMode': sync_mode,
            'dateRange': {
                'start': start_date or 'MTD Start',
                'end': end_date or 'Today',
            },
            'error': str(exc),
            'timestamp': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
        }
    finally:
        SYNC_STATE['isSyncing'] = False
        if not IS_VERCEL and SYNC_STATE['intervalMinutes'] > 0:
            nxt = datetime.now() + timedelta(minutes=SYNC_STATE['intervalMinutes'])
            SYNC_STATE['nextSyncAt'] = nxt.strftime('%Y-%m-%d %H:%M:%S')


def local_auto_sync_worker():
    while True:
        interval = SYNC_STATE['intervalMinutes']
        if interval <= 0:
            SYNC_STATE['nextSyncAt'] = None
            time.sleep(15)
            continue

        nxt = datetime.now() + timedelta(minutes=interval)
        SYNC_STATE['nextSyncAt'] = nxt.strftime('%Y-%m-%d %H:%M:%S')
        slept = 0
        while slept < interval * 60:
            if SYNC_STATE['intervalMinutes'] != interval:
                break
            time.sleep(5)
            slept += 5
        if SYNC_STATE['intervalMinutes'] == interval and interval > 0:
            execute_sync()


# =============================================================================
# API ROUTES
# =============================================================================
@app.route('/api/health', methods=['GET'])
def api_health():
    return jsonify({
        'ok': True,
        'service': 'paragon-sales-dashboard',
        'environment': SYNC_STATE['environment'],
        'serverTime': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
    })


@app.route('/api/live-data', methods=['GET'])
def api_live_data():
    payload = read_live_state()
    payload['scheduler'] = dict(SYNC_STATE)
    return jsonify(payload)


@app.route('/api/poloxy-sync', methods=['POST', 'OPTIONS'])
def api_poloxy_sync():
    if request.method == 'OPTIONS':
        return ('', 204)
    body = request.get_json(silent=True) or {}
    mode = 'custom' if body.get('mode') == 'custom' else 'default'
    start_date = body.get('startDate') if mode == 'custom' else None
    end_date = body.get('endDate') if mode == 'custom' else None
    source_excel = body.get('fromExcel') if not IS_VERCEL else None
    result = execute_sync(
        source_excel=source_excel,
        start_date=start_date,
        end_date=end_date,
        sync_mode=mode,
    )
    result['scheduler'] = dict(SYNC_STATE)
    return jsonify(result), (200 if result.get('ok') else 500)


@app.route('/api/sync-config', methods=['POST', 'OPTIONS'])
def api_sync_config():
    if request.method == 'OPTIONS':
        return ('', 204)
    body = request.get_json(silent=True) or {}
    try:
        interval = int(body.get('intervalMinutes', 30))
    except Exception:
        return jsonify({'ok': False, 'error': 'Invalid intervalMinutes'}), 400
    if interval not in (0, 30, 60):
        return jsonify({'ok': False, 'error': 'Interval must be 0, 30, or 60 minutes'}), 400

    SYNC_STATE['intervalMinutes'] = interval
    SYNC_STATE['nextSyncAt'] = (
        (datetime.now() + timedelta(minutes=interval)).strftime('%Y-%m-%d %H:%M:%S')
        if interval > 0 and not IS_VERCEL
        else None
    )
    return jsonify({'ok': True, 'scheduler': dict(SYNC_STATE)})


@app.route('/api/export-excel', methods=['POST', 'OPTIONS'])
def api_export_excel():
    if request.method == 'OPTIONS':
        return ('', 204)
    body = request.get_json(silent=True) or {}
    export_type = body.get('type', 'single')
    filename = str(body.get('filename') or 'Paragon_Sales_Export.xlsx').strip()
    if not filename.lower().endswith('.xlsx'):
        filename += '.xlsx'

    try:
        if export_type == 'complete':
            xlsx_bytes = excel_exporter.build_complete_executive_workbook(body.get('data') or {})
        else:
            xlsx_bytes = excel_exporter.build_single_table_workbook(body)
        return send_file(
            io.BytesIO(xlsx_bytes),
            mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            as_attachment=True,
            download_name=filename,
        )
    except Exception as exc:
        return jsonify({'ok': False, 'error': str(exc)}), 500


# =============================================================================
# FRONTEND & STATIC ASSET ROUTES
# =============================================================================
@app.route('/')
def serve_root():
    return send_from_directory(BASE_DIR, 'index.html')


@app.route('/<path:filename>')
def serve_static_files(filename):
    # Prevent serving secrets, git metadata, or backend scripts publicly
    lower = filename.lower().lstrip('/')
    parts = lower.split('/')
    if (
        any(p.startswith('.') for p in parts)
        or lower.endswith(('.py', '.pyc', '.bat', '.ps1', '.rar', '.zip', '.xlsx', '.docx'))
        or lower.startswith('api/')
    ):
        return jsonify({'error': 'Forbidden'}), 403
    full_path = os.path.join(BASE_DIR, filename)
    if os.path.isfile(full_path):
        return send_from_directory(BASE_DIR, filename)
    return send_from_directory(BASE_DIR, 'index.html')


if __name__ == '__main__':
    port = int(os.environ.get('PORT', '8088'))
    if not IS_VERCEL:
        threading.Thread(target=local_auto_sync_worker, daemon=True).start()
    print('=' * 74)
    print('  PARAGON AGRO LTD. — SALES OPERATIONS DASHBOARD (FLASK + POLOXY SYNC)')
    print(f'  Local URL : http://localhost:{port}')
    print(f'  Auto-Sync : Every {SYNC_STATE["intervalMinutes"]} minutes (change in UI to 30m / 60m)')
    print('=' * 74)
    app.run(host='0.0.0.0', port=port, debug=False)
