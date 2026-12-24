"""
poloxy_auto_sync.py
Paragon Poloxy ERP Automated Delivery Note Sync & Master Data Discovery Engine.
Uses the exact 5-step Poloxy ERP session protocol (same as Weekly Sales Report):
  1. POST /POLOXY/NewLogin
  2. POST /POLOXY/SetContext (module_id=10)
  3. POST /PROCESSINGC/GetContext
  4. POST /COMMON/SessionTraveller + GET ag_consignee_deliverynote_report.jsp
  5. POST /COMMON/Ag_consignee_deliverynote_rpt -> extracts rowData JSON

After fetching Delivery Notes, verifies every transaction against known Master Data:
  - Auto-detects & adds NEW Customers (custName / consignee)
  - Auto-detects & adds NEW Sales Centers / Depots (location_name)
  - Auto-detects & adds NEW Products / SKUs (i_des + primary/secondary UOM conversion)
  - Generates structured Notifications for the Dashboard Bell & Toast UI
  - Writes data/poloxy_live_state.json and js/poloxyLiveData.js
  - Supports --once, --interval 30 (or 60), and --from-excel <path>
"""

import argparse
import http.cookiejar
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from collections import defaultdict
from datetime import datetime
import openpyxl

sys.stdout.reconfigure(encoding='utf-8')

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, 'data')
STATE_JSON_PATH = os.path.join(DATA_DIR, 'poloxy_live_state.json')
LIVE_JS_PATH = os.path.join(BASE_DIR, 'js', 'poloxyLiveData.js')
SCHEMA_JS_PATH = os.path.join(BASE_DIR, 'js', 'erpSchemaData.js')
DEFAULT_EXCEL_OUT = os.path.join(DATA_DIR, 'Delivery Note Report.xlsx')


def load_env_files():
    candidates = [
        os.path.join(BASE_DIR, '.env'),
        os.path.join(os.path.dirname(BASE_DIR), 'Sales Report', '.env'),
        os.path.join(os.path.dirname(BASE_DIR), 'Sales_Dashboard', '.env'),
        os.path.join(os.path.dirname(BASE_DIR), '.env'),
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                with open(path, 'r', encoding='utf-8') as f:
                    for raw in f:
                        line = raw.strip()
                        if line and not line.startswith('#') and '=' in line:
                            k, v = line.split('=', 1)
                            os.environ.setdefault(k.strip(), v.strip().strip("'\""))
            except Exception:
                pass


def norm(val):
    return re.sub(r'[^a-z0-9]+', '', str(val or '').lower())


def clean(val):
    return re.sub(r'\s+', ' ', str(val or '')).strip()


def to_float(val):
    try:
        return float(val or 0)
    except Exception:
        return 0.0


def infer_channel_and_category(group_name, branch_name):
    g = clean(group_name).lower()
    b = clean(branch_name).lower()

    if 'key account' in g:
        if 'chicken' in b or 'process' in b:
            return 'KA', 'KA', 'KA_QSR_CHICKEN'
        return 'KA', 'KA', 'KA_HORECA_FROZEN'

    if 'modern trade' in g or 'mt' == g:
        if 'dairy' in b:
            return 'MT_DAIRY', 'MT', 'MT_DAIRY_LIQUID'
        if 'dry' in b:
            return 'MT_DRY_FOOD', 'MT', 'MT_DRY_BISCUIT'
        if 'egg' in b:
            return 'MT_EGG', 'MT', 'MT_EGG_BRANDED'
        if 'chicken' in b or 'process' in b:
            return 'MT_PROCESS_CHICKEN', 'MT', 'MT_CHK_FRESH'
        return 'MT_FROZEN', 'MT', 'MT_FRZ_SNACKS'

    # General Trade / Retail Customers
    if 'tea' in b:
        return 'GT_TEA', 'GT_TEA', 'GT_TEA_CTC'
    return 'GT_FROZEN', 'GT_FROZEN', 'GT_FRZ_SNACKS'


def load_known_master_sets():
    known_customers = set()
    known_centers = set()
    known_products = set()

    if os.path.exists(SCHEMA_JS_PATH):
        try:
            text = open(SCHEMA_JS_PATH, 'r', encoding='utf-8').read()
            m = re.search(r'const ERP_SCHEMA_DATA = (\{.*?\});', text, re.S)
            if m:
                schema = json.loads(m.group(1))
                for c in schema.get('customers', []):
                    known_customers.add(norm(c.get('name')))
                for sc in schema.get('salesCenters', []):
                    known_centers.add(norm(sc.get('name')))
                    known_centers.add(norm(sc.get('code')))
                for sku in schema.get('skus', []):
                    known_products.add(norm(sku.get('name')))
                    known_products.add(norm(sku.get('sku')))
        except Exception:
            pass

    prev_state = {}
    if os.path.exists(STATE_JSON_PATH):
        try:
            prev_state = json.load(open(STATE_JSON_PATH, 'r', encoding='utf-8'))
            for c in prev_state.get('discoveredCustomers', []):
                known_customers.add(norm(c.get('name')))
            for sc in prev_state.get('discoveredSalesCenters', []):
                known_centers.add(norm(sc.get('name')))
            for p in prev_state.get('discoveredProducts', []):
                known_products.add(norm(p.get('name')))
        except Exception:
            prev_state = {}

    return known_customers, known_centers, known_products, prev_state


def normalize_poloxy_date(val):
    """Accepts YYYY-MM-DD or DD/MM/YYYY and returns (DD/MM/YYYY, YYYY-MM-DD)."""
    if not val:
        return None, None
    txt = str(val).strip()
    for fmt in ('%Y-%m-%d', '%d/%m/%Y', '%d-%m-%Y'):
        try:
            dt = datetime.strptime(txt[:10], fmt)
            return dt.strftime('%d/%m/%Y'), dt.strftime('%Y-%m-%d')
        except Exception:
            continue
    return txt, txt


def fetch_poloxy_delivery_notes(start_date=None, end_date=None):
    load_env_files()
    base_url = os.environ.get('POLOXY_URL', 'http://erp.paragon.com.bd').rstrip('/')
    username = os.environ.get('POLOXY_USER', '').strip()
    password = os.environ.get('POLOXY_PASS', '').strip()

    if not username or not password:
        raise RuntimeError(
            'POLOXY_USER and POLOXY_PASS are not set. Add them in Vercel Environment Variables or local .env.'
        )

    now = datetime.now()
    if start_date:
        start_dmy, start_iso = normalize_poloxy_date(start_date)
    else:
        start_dmy, start_iso = f"01/{now.strftime('%m/%Y')}", now.strftime('%Y-%m-01')

    if end_date:
        end_dmy, end_iso = normalize_poloxy_date(end_date)
    else:
        end_dmy, end_iso = now.strftime('%d/%m/%Y'), now.strftime('%Y-%m-%d')

    start_date, end_date = start_dmy, end_dmy

    cj = http.cookiejar.CookieJar()
    opener = urllib.request.build_opener(
        urllib.request.HTTPCookieProcessor(cj),
        urllib.request.HTTPRedirectHandler(),
    )
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Origin': base_url,
    }

    # 1. Login
    login_url = f'{base_url}/POLOXY/NewLogin'
    req1 = urllib.request.Request(
        login_url,
        data=urllib.parse.urlencode({'uname': username, 'pwd': password}).encode('utf-8'),
        headers={**headers, 'Referer': f'{base_url}/POLOXY/jsp/login.jsp'},
    )
    resp1 = opener.open(req1, timeout=25)
    body1 = resp1.read().decode('utf-8', errors='ignore')
    if 'login.jsp' in resp1.url and 'Invalid' in body1:
        raise RuntimeError('Poloxy ERP login failed: invalid POLOXY_USER or POLOXY_PASS.')

    # 2. SetContext (Processing Module 10)
    set_ctx_url = f'{base_url}/POLOXY/SetContext'
    req2 = urllib.request.Request(
        set_ctx_url,
        data=urllib.parse.urlencode({'module_id': '10'}).encode('utf-8'),
        headers={**headers, 'Referer': f'{base_url}/POLOXY/jsp/welcome.jsp'},
    )
    html2 = opener.open(req2, timeout=25).read().decode('utf-8', errors='ignore')
    inputs1 = dict(
        re.findall(
            r'<input\s+type=[\'"]hidden[\'"]\s+name=[\'"]([^\'"]+)[\'"]\s+value=[\'"]([^\'"]*)[\'"]',
            html2,
            re.IGNORECASE,
        )
    )

    # 3. GetContext
    gc_url = f'{base_url}/PROCESSINGC/GetContext'
    req3 = urllib.request.Request(
        gc_url,
        data=urllib.parse.urlencode(inputs1).encode('utf-8'),
        headers={**headers, 'Referer': set_ctx_url},
    )
    resp3 = opener.open(req3, timeout=25)
    html3 = resp3.read().decode('utf-8', errors='ignore')
    inputs2 = dict(
        re.findall(
            r'<input\s+type=[\'"]hidden[\'"]\s+name=[\'"]([^\'"]+)[\'"]\s+value=[\'"]([^\'"]*)[\'"]',
            html3,
            re.IGNORECASE,
        )
    )

    # 4. SessionTraveller -> COMMON report JSP
    st_url = f'{base_url}/COMMON/SessionTraveller'
    opener.open(
        urllib.request.Request(
            st_url,
            data=urllib.parse.urlencode(inputs2).encode('utf-8'),
            headers={**headers, 'Referer': resp3.url},
        ),
        timeout=25,
    )
    report_jsp_url = f'{base_url}/COMMON/r_jsp/ag_consignee_deliverynote_report.jsp'
    opener.open(
        urllib.request.Request(report_jsp_url, headers={**headers, 'Referer': st_url}),
        timeout=25,
    )

    # 5. Query Delivery Note Report
    rpt_action_url = f'{base_url}/COMMON/Ag_consignee_deliverynote_rpt'
    form_data = {
        'Orderwise': 'Deliverywise',
        'chk1': 'ShowDetails',
        'data_fm_sale_branch': '',
        'fm_sale_branch': '',
        'fm_sale_start_dt': start_date,
        'fm_sale_end_dt': end_date,
        'fromm': '01/10/2022',
        'too': '31/12/2027',
        'max1': 'null',
        'fm_sale_dummy': 'null',
    }
    req5 = urllib.request.Request(
        rpt_action_url,
        data=urllib.parse.urlencode(form_data).encode('utf-8'),
        headers={
            **headers,
            'Referer': report_jsp_url,
            'Content-Type': 'application/x-www-form-urlencoded',
        },
    )
    html_result = opener.open(req5, timeout=120).read().decode('utf-8', errors='ignore')

    start_idx = html_result.find('rowData =[')
    prefix_len = len('rowData =[')
    if start_idx == -1:
        start_idx = html_result.find('rowData = [')
        prefix_len = len('rowData = [')
    if start_idx == -1:
        raise ValueError('Could not locate rowData table in Poloxy ERP response.')

    end_idx = html_result.find('];', start_idx)
    if end_idx == -1:
        raise ValueError('Could not locate end of rowData array in Poloxy response.')

    raw_json = html_result[start_idx + prefix_len : end_idx].strip().rstrip(',')
    rows = json.loads('[' + raw_json + ']')
    return rows, start_date, end_date, f'Poloxy ERP Live ({base_url})'


def load_rows_from_excel(excel_path):
    wb = openpyxl.load_workbook(excel_path, read_only=True, data_only=True)
    ws = wb.active
    header_row_idx = None
    headers = []
    for idx, r in enumerate(ws.iter_rows(min_row=1, max_row=15, values_only=True), 1):
        vals = [clean(x) for x in r]
        if 'Branch Name' in vals and ('Buyer' in vals or 'Consignee Name' in vals):
            header_row_idx = idx
            headers = vals
            break
    if not header_row_idx:
        wb.close()
        raise ValueError(f'Could not find Delivery Note header row in {excel_path}')

    col_map = {h: i for i, h in enumerate(headers)}
    rows = []
    for r in ws.iter_rows(min_row=header_row_idx + 1, values_only=True):
        def g(name):
            i = col_map.get(name)
            return r[i] if i is not None and i < len(r) else ''
        if not g('Item') and not g('Buyer') and not g('Consignee Name'):
            continue
        rows.append({
            'br_name': g('Branch Name'),
            'custName': g('Buyer'),
            'consignee': g('Consignee Name'),
            'entryDate': str(g('Delivery Note Date') or '')[:10],
            'group_name': g('Accounting Group'),
            'i_des': g('Item'),
            'location_name': g('Location'),
            'unit': g('Primary Unit'),
            'qty': g('Primary Unit Quantity'),
            'sec_unit': g('Secondary Unit'),
            'sec_qty': g('Secondary Unit Quantity'),
            'total_cost': g('Product Amount'),
            'total_amt': g('Total Amount'),
        })
    wb.close()
    now = datetime.now()
    dates = sorted([clean(r.get('entryDate'))[:10] for r in rows if clean(r.get('entryDate'))])
    if dates:
        s_dmy, _ = normalize_poloxy_date(dates[0])
        e_dmy, _ = normalize_poloxy_date(dates[-1])
    else:
        s_dmy, e_dmy = f"01/{now.strftime('%m/%Y')}", now.strftime('%d/%m/%Y')
    return rows, s_dmy, e_dmy, f'Delivery Note Excel ({os.path.basename(excel_path)})'


def verify_and_process_delivery_notes(rows, start_date, end_date, source_label, sync_mode='default', duration_sec=0.0):
    known_customers, known_centers, known_products, prev_state = load_known_master_sets()

    new_customers = []
    new_centers = []
    new_products = []
    new_notifications = []

    seen_new_cust = set()
    seen_new_sc = set()
    seen_new_prod = set()

    total_sales_bdt = 0.0
    sales_by_branch = defaultdict(float)
    sales_by_channel = defaultdict(float)
    sales_by_date = defaultdict(float)

    sync_ts = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    today_iso = datetime.now().strftime('%Y-%m-%d')

    for r in rows:
        br = clean(r.get('br_name'))
        buyer = clean(r.get('custName'))
        consignee = clean(r.get('consignee'))
        cust_display = consignee or buyer
        group = clean(r.get('group_name'))
        loc = clean(r.get('location_name'))
        item = clean(r.get('i_des'))
        amt = to_float(r.get('total_amt') or r.get('total_cost'))
        qty = to_float(r.get('qty'))
        sec_qty = to_float(r.get('sec_qty'))
        unit = clean(r.get('unit')) or 'PCS'
        sec_unit = clean(r.get('sec_unit')) or 'CTN'
        entry_date = clean(r.get('entryDate')) or today_iso

        ch_code, top_ch, cat_code = infer_channel_and_category(group, br)
        total_sales_bdt += amt
        if br:
            sales_by_branch[br] += amt
        sales_by_channel[ch_code] += amt
        sales_by_date[entry_date] += amt

        # 1. Verify New Customer from Delivery Note
        ckey = norm(cust_display)
        if cust_display and ckey and ckey not in known_customers and ckey not in seen_new_cust:
            seen_new_cust.add(ckey)
            erp_code = f'DN-C{len(known_customers) + len(new_customers) + 1:04d}'
            rec = {
                'erp_code': erp_code,
                'name': cust_display,
                'buyer': buyer,
                'sales_center_id': f'SC-{norm(loc)[:6].upper()}' if loc else 'SC-DHK-N',
                'region': loc or 'Poloxy Delivery Note',
                'territory': group or ch_code,
                'channel': ch_code,
                'top_channel': top_ch,
                'first_invoice_date': entry_date,
                'first_amount_bdt': round(amt, 2),
                'verified_from_poloxy': True,
                'discovered_at': sync_ts,
            }
            new_customers.append(rec)

        # 2. Verify New Sales Center / Depot (location_name)
        skey = norm(loc)
        if loc and skey and skey not in known_centers and skey not in seen_new_sc:
            seen_new_sc.add(skey)
            sc_code = f'SC-{re.sub(r"[^A-Z0-9]", "", loc.upper())[:8]}'
            rec_sc = {
                'id': sc_code,
                'code': sc_code,
                'name': loc,
                'region': loc,
                'channel_code': top_ch,
                'manager': 'Pending Assignment',
                'status': 'active',
                'verified_from_poloxy': True,
                'discovered_at': sync_ts,
            }
            new_centers.append(rec_sc)

        # 3. Verify New Product / SKU (i_des)
        pkey = norm(item)
        if item and pkey and pkey not in known_products and pkey not in seen_new_prod:
            seen_new_prod.add(pkey)
            conv_factor = round(qty / sec_qty, 2) if (sec_qty > 0 and qty > 0) else 12
            sku_code = f'DN-{re.sub(r"[^A-Z0-9]", "", item.upper())[:8]}'
            rec_p = {
                'sku': sku_code,
                'name': item,
                'category_id': cat_code,
                'channel_id': ch_code,
                'base_uom': unit,
                'conversion_uom': sec_unit,
                'conversion_factor': conv_factor,
                'verified_from_poloxy': True,
                'discovered_at': sync_ts,
            }
            new_products.append(rec_p)

    # Create rich actionable notifications for newly verified entities
    notif_seq = int(time.time())
    if new_customers:
        sample = ', '.join(c['name'] for c in new_customers[:3])
        extra = f' (+{len(new_customers) - 3} more)' if len(new_customers) > 3 else ''
        new_notifications.append({
            'id': f'ntf_cust_{notif_seq}',
            'type': 'new_customer',
            'severity': 'info',
            'title': f'🆕 {len(new_customers)} New Customer(s) Auto-Added from Poloxy',
            'message': f'Verified from Delivery Note: {sample}{extra}. Auto-added under Incharge review.',
            'targetTab': 'customers',
            'timestamp': sync_ts,
            'isRead': False,
        })
    if new_centers:
        sample = ', '.join(sc['name'] for sc in new_centers[:3])
        new_notifications.append({
            'id': f'ntf_sc_{notif_seq + 1}',
            'type': 'new_sales_center',
            'severity': 'warning',
            'title': f'🏢 {len(new_centers)} New Sales Center(s) Verified from Poloxy',
            'message': f'New delivery location(s) detected: {sample}. Added to Sales Centers master.',
            'targetTab': 'centers',
            'timestamp': sync_ts,
            'isRead': False,
        })
    if new_products:
        sample = ', '.join(p['name'] for p in new_products[:3])
        extra = f' (+{len(new_products) - 3} more)' if len(new_products) > 3 else ''
        new_notifications.append({
            'id': f'ntf_prod_{notif_seq + 2}',
            'type': 'new_product',
            'severity': 'success',
            'title': f'📦 {len(new_products)} New Product(s) Auto-Added from Poloxy',
            'message': f'Verified SKU(s) from Delivery Note: {sample}{extra}.',
            'targetTab': 'centers',
            'timestamp': sync_ts,
            'isRead': False,
        })

    new_notifications.append({
        'id': f'ntf_sync_{notif_seq + 3}',
        'type': 'sync_complete',
        'severity': 'success',
        'title': '✅ Poloxy Delivery Note Sync Completed',
        'message': f'Processed {len(rows):,} delivery note lines ({start_date} – {end_date}) • Total Sales: ৳{total_sales_bdt:,.0f}.',
        'targetTab': 'overview',
        'timestamp': sync_ts,
        'isRead': False,
    })

    # Merge with prior discovered items, notifications, and sync history
    merged_customers = (new_customers + prev_state.get('discoveredCustomers', []))[:200]
    merged_centers = (new_centers + prev_state.get('discoveredSalesCenters', []))[:50]
    merged_products = (new_products + prev_state.get('discoveredProducts', []))[:200]
    merged_notifs = (new_notifications + prev_state.get('notifications', []))[:50]

    start_dmy, start_iso = normalize_poloxy_date(start_date)
    end_dmy, end_iso = normalize_poloxy_date(end_date)

    history_entry = {
        'timestamp': sync_ts,
        'mode': sync_mode,
        'start': start_dmy,
        'end': end_dmy,
        'status': 'success',
        'transactions': len(rows),
        'totalSalesBDT': round(total_sales_bdt, 2),
        'newCustomers': len(new_customers),
        'newCenters': len(new_centers),
        'newProducts': len(new_products),
        'durationSec': round(duration_sec, 1),
        'source': source_label,
    }
    sync_history = ([history_entry] + prev_state.get('syncHistory', []))[:15]

    state_payload = {
        'ok': True,
        'syncStatus': 'success',
        'syncMode': sync_mode,
        'lastSyncAt': sync_ts,
        'durationSec': round(duration_sec, 1),
        'source': source_label,
        'dateRange': {
            'start': start_dmy,
            'end': end_dmy,
            'startIso': start_iso,
            'endIso': end_iso,
        },
        'metrics': {
            'transactionCount': len(rows),
            'totalSalesBDT': round(total_sales_bdt, 2),
            'newCustomersThisSync': len(new_customers),
            'newSalesCentersThisSync': len(new_centers),
            'newProductsThisSync': len(new_products),
            'salesByBranch': dict(sales_by_branch),
            'salesByChannel': dict(sales_by_channel),
            'salesByDate': dict(sorted(sales_by_date.items())),
        },
        'discoveredCustomers': merged_customers,
        'discoveredSalesCenters': merged_centers,
        'discoveredProducts': merged_products,
        'notifications': merged_notifs,
        'syncHistory': sync_history,
    }

    os.makedirs(DATA_DIR, exist_ok=True)
    with open(STATE_JSON_PATH, 'w', encoding='utf-8') as f:
        json.dump(state_payload, f, ensure_ascii=False, indent=2)

    js_bundle = (
        '/**\n'
        ' * poloxyLiveData.js — Auto-generated by poloxy_auto_sync.py\n'
        ' * Contains latest Poloxy Delivery Note sync metrics, auto-discovered entities, and notifications.\n'
        ' */\n'
        f'window.POLOXY_LIVE_STATE = {json.dumps(state_payload, ensure_ascii=False)};\n'
    )
    with open(LIVE_JS_PATH, 'w', encoding='utf-8') as f:
        f.write(js_bundle)

    return state_payload


def run_sync(start_date=None, end_date=None, from_excel=None, sync_mode='default'):
    t0 = time.time()
    if from_excel:
        rows, s_dt, e_dt, src = load_rows_from_excel(from_excel)
        mode_used = 'excel'
    else:
        rows, s_dt, e_dt, src = fetch_poloxy_delivery_notes(start_date, end_date)
        mode_used = sync_mode or ('custom' if (start_date or end_date) else 'default')
    elapsed = time.time() - t0
    result = verify_and_process_delivery_notes(rows, s_dt, e_dt, src, sync_mode=mode_used, duration_sec=elapsed)
    print(
        f"[{result['lastSyncAt']}] Sync OK ({src} | {s_dt} to {e_dt} | {elapsed:.1f}s): "
        f"{result['metrics']['transactionCount']:,} lines | "
        f"+{result['metrics']['newCustomersThisSync']} customers, "
        f"+{result['metrics']['newSalesCentersThisSync']} sales centers, "
        f"+{result['metrics']['newProductsThisSync']} products"
    )
    return result


def main():
    parser = argparse.ArgumentParser(description='Poloxy ERP Auto-Sync & Delivery Note Verifier')
    parser.add_argument('--once', action='store_true', help='Run a single sync and exit')
    parser.add_argument('--interval', type=int, default=30, choices=[30, 60], help='Auto-sync interval in minutes (30 or 60)')
    parser.add_argument('--start-date', dest='start_date', help='Start date DD/MM/YYYY')
    parser.add_argument('--end-date', dest='end_date', help='End date DD/MM/YYYY')
    parser.add_argument('--from-excel', dest='from_excel', help='Verify & sync from an existing Delivery Note Excel file')
    args = parser.parse_args()

    if args.once or args.from_excel:
        run_sync(args.start_date, args.end_date, args.from_excel)
        return

    print(f'Starting Poloxy ERP Auto-Sync Daemon (every {args.interval} minutes)... Press Ctrl+C to stop.')
    while True:
        try:
            run_sync(args.start_date, args.end_date)
        except Exception as exc:
            print(f'[{datetime.now().strftime("%Y-%m-%d %H:%M:%S")}] Sync error (will retry next cycle): {exc}', file=sys.stderr)
        time.sleep(args.interval * 60)


if __name__ == '__main__':
    main()
