"""
poloxy_auto_sync.py
Paragon Poloxy ERP Automated Delivery Note Sync & Weekly-Report-Aligned Analytics Engine.

Uses the EXACT same calculation rules as Paragon's Weekly Sales Report (generate_weekly_sales_ppt.py):
  - 5-step Poloxy ERP SSO session protocol (Ag_consignee_deliverynote_rpt)
  - Product Amount (`total_cost`) instead of invoice-repeated `total_amt`
  - Line-item deduplication `(dn_no, item, date, buyer, consignee, prim_qty, sec_qty, val)`
  - Product_Rules.json item-level category lookup, weight_factors, kiosk/Momo/Egg volume rules
  - Exact 7 Weekly Report categories: Frozen, Process Chicken (+ Bi-Product), Egg, Tea, Momo, Dry Food, Other
  - Official monthly targets from Product_Rules.json pro-rated to exact MTD days
  - Automatic Last Month Same Period (LMTD) comparison calculation for exact Growth %
  - Auto-discovery of new Customers, Sales Centers, and Products with actionable notifications
"""

import argparse
import calendar
import http.cookiejar
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from collections import defaultdict
from datetime import date, datetime, timedelta
import openpyxl

if hasattr(sys.stdout, 'reconfigure'):
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, 'data')
STATE_JSON_PATH = os.path.join(DATA_DIR, 'poloxy_live_state.json')
LIVE_JS_PATH = os.path.join(BASE_DIR, 'js', 'poloxyLiveData.js')
SCHEMA_JS_PATH = os.path.join(BASE_DIR, 'js', 'erpSchemaData.js')
PRODUCT_RULES_PATHS = [
    os.path.join(DATA_DIR, 'Product_Rules.json'),
    os.path.join(os.path.dirname(BASE_DIR), 'Sales Report', 'Product_Rules.json'),
]
SALES_REPORT_DIR = os.path.join(os.path.dirname(BASE_DIR), 'Sales Report')

WEEKLY_CAT_ORDER = ['Frozen', 'Process Chicken', 'Egg', 'Tea', 'Momo', 'Dry Food', 'Other']
WEEKLY_CAT_META = {
    'Frozen': {'id': 'cat_frozen', 'unit': 'Kg', 'color': '#3B82F6', 'kgFactor': 1.0},
    'Process Chicken': {'id': 'cat_chicken', 'unit': 'Kg', 'color': '#F59E0B', 'kgFactor': 1.0},
    'Egg': {'id': 'cat_egg', 'unit': 'Pcs', 'color': '#10B981', 'kgFactor': 0.0625},
    'Tea': {'id': 'cat_tea', 'unit': 'Kg', 'color': '#06B6D4', 'kgFactor': 1.0},
    'Momo': {'id': 'cat_momo', 'unit': 'Pcs', 'color': '#EC4899', 'kgFactor': 0.025},
    'Dry Food': {'id': 'cat_dry', 'unit': 'Pkt', 'color': '#6366F1', 'kgFactor': 0.5},
    'Other': {'id': 'cat_other', 'unit': 'Unit', 'color': '#94A3B8', 'kgFactor': 1.0},
}

DEFAULT_MONTHLY_TARGETS = {
    'Process Chicken': {'qty': 245341.7, 'val': 47463594.34},
    'Frozen': {'qty': 349576.38, 'val': 90952147.14},
    'Egg': {'qty': 4040202.0, 'val': 56104569.48},
    'Tea': {'qty': 60000.0, 'val': 21310483.75},
    'Momo': {'qty': 62267.0, 'val': 1809110.74},
    'Dry Food': {'qty': 160563.0, 'val': 34200022.0},
    'Other': {'qty': 0.0, 'val': 0.0},
}

# Poloxy Receipt Approval 1 Branches (exact Branch IDs from Report_AjaxAutoComplete)
COLLECTION_BRANCHES = [
    ('B0001', '01. Process Chicken', 'Process Chicken'),
    ('B0002', '02. Frozen Foods', 'Frozen'),
    ('B0003', '03. Branded Eggs', 'Egg'),
    ('B0004', '04. Tea', 'Tea'),
    ('B0005', '05. Dry Foods', 'Dry Food'),
]

RENT_PARTICULAR_RE = re.compile(
    r'\b(rent|rental|house\s*rent|office\s*rent|shop\s*rent|godown\s*rent|depot\s*rent|'
    r'warehouse\s*rent|space\s*rent|flat\s*rent|building\s*rent|vehicle\s*rent|'
    r'freezer\s*rent|cold\s*storage\s*rent|rent\s*receivable|rent\s*income|rent\s*a/c)\b',
    re.IGNORECASE,
)
NON_COLLECTION_LEDGER_RE = re.compile(
    r'provision\s+for\s+salary|salary\s+refund|wrong\s+card\s+refund|house\s*rent|office\s*rent|'
    r'godown\s*rent|warehouse\s*rent|shop\s*rent|flat\s*rent|space\s*rent|depot\s*rent',
    re.IGNORECASE,
)
RENT_NARRATION_START_RE = re.compile(
    r'^\s*(house|office|shop|godown|depot|warehouse|flat|space|building|vehicle|freezer|cold\s*storage)\s+rent\b',
    re.IGNORECASE,
)


def is_excluded_collection_entry(particular, narration):
    """
    Excludes rent & non-sales refund/provision ledgers without false positives on real
    customers (e.g. 'Mamar Bari Restuarent', 'Parents Enterprise', or Shwapno cheque narration).
    Returns (is_excluded: bool, reason: str).
    """
    p = clean(particular)
    n = clean(narration)
    if RENT_PARTICULAR_RE.search(p):
        return True, 'Rent Ledger (Particular)'
    if NON_COLLECTION_LEDGER_RE.search(p):
        return True, 'Non-Collection Ledger (Salary/Rent Refund)'
    if RENT_NARRATION_START_RE.search(n):
        return True, 'Rent Receipt (Narration)'
    return False, ''


def fetch_poloxy_collections(opener, base_url, headers, start_dmy, end_dmy):
    """
    Fetches live Customer Collection from Poloxy ERP:
      Reports -> Approval -> Receipt Approval 1 (/COMMON/dt_receiptApproval1)
    Across all 5 branches (01. Process Chicken .. 05. Dry Foods), Status=All,
    filtering out rent & non-collection refund entries with a full exclusion audit trail.
    """
    jsp_url = f'{base_url}/COMMON/accounting_r_jsp/dt_receiptApproval1.jsp'
    opener.open(urllib.request.Request(jsp_url, headers=headers), timeout=25)

    valid_rows = []
    excluded_rows = []

    for bid, bname, cat_name in COLLECTION_BRANCHES:
        params = {
            'checkd_id': '',
            'uncheckd_id': '',
            'frombranchreqname': bname,
            'frombranchreqid': bid,
            'statuselect': 'All',
            'branchreqstartdate': start_dmy,
            'branchreqendate': end_dmy,
            'fromm': '01/10/2022',
            'too': '31/12/2027',
            'display_hidden': '',
            'max1': 'null',
        }
        url = f'{base_url}/COMMON/dt_receiptApproval1?{urllib.parse.urlencode(params)}'
        html = opener.open(
            urllib.request.Request(url, headers={**headers, 'Referer': jsp_url}),
            timeout=60,
        ).read().decode('utf-8', errors='ignore')

        for tr in re.findall(r'<tr[^>]*>(.*?)</tr>', html, re.S | re.I):
            tds = [
                re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', td)).replace('&nbsp;', '').strip()
                for td in re.findall(r'<td[^>]*>(.*?)</td>', tr, re.S | re.I)
            ]
            if len(tds) < 9:
                continue
            dt_str = tds[0]
            if not re.match(r'^\d{2}/\d{2}/\d{4}$', dt_str):
                continue
            d = parse_any_date(dt_str)
            if not d:
                continue
            particular = clean(tds[2])
            inv_no = clean(tds[4])
            vouch_type = clean(tds[5])
            credit = to_float(tds[7])
            narration = clean(tds[8])
            if credit <= 0:
                continue

            excluded, reason = is_excluded_collection_entry(particular, narration)
            rec = {
                'date': d,
                'dateIso': d.strftime('%Y-%m-%d'),
                'dateDmy': dt_str,
                'branchId': bid,
                'branchName': bname,
                'category': cat_name,
                'particular': particular,
                'invoiceNo': inv_no,
                'vouchType': vouch_type,
                'amount': round(credit, 2),
                'narration': narration[:160],
            }
            if excluded:
                rec['reason'] = reason
                excluded_rows.append(rec)
            else:
                valid_rows.append(rec)

    return valid_rows, excluded_rows


def parse_dr_cr_amount(val_str):
    """Parses Poloxy '19,03,215.05 DR' / '67,42,413.29 CR' -> signed float (+DR, -CR)."""
    txt = clean(val_str)
    num = to_float(re.sub(r'[^0-9.]', '', txt))
    if txt.upper().endswith('CR'):
        return -num
    return num


def fetch_poloxy_receivables(opener, base_url, headers, start_dmy, end_dmy):
    """
    Fetches live Party-wise & Branch-wise Receivable Balance (dor) from Poloxy ERP:
      Reports -> Accounts -> Receivable Balance (dor) (/COMMON/Outstanding_Receivables_CrDr_Report)
    Across all 5 branches (01. Process Chicken .. 05. Dry Foods).
    Exact ledger formula: Closing = Opening + Debit - Credit (0.00 variance vs SUNDRY DEBTORS).
    """
    jsp_url = f'{base_url}/COMMON/accounting_r_jsp/outstanding_receivables_crdr_report.jsp'
    opener.open(urllib.request.Request(jsp_url, headers=headers), timeout=25)

    branches_out = []
    all_parties = []

    for bid, bname, cat_name in COLLECTION_BRANCHES:
        form = {
            'proj_name_disp': 'outstd_rec_crdr_form',
            'data_login_branch_ledger': bname,
            'login_branch_ledger': bid,
            'data_group_id': '',
            'group_id': '',
            'outstd_rec_crdr_start_dt': start_dmy,
            'outstd_rec_crdr_end_dt': end_dmy,
            'outstd_rec_crdr_fromm': '01/10/2022',
            'outstd_rec_crdr_too': '31/12/2027',
            'outstd_rec_crdr_dummy': 'null',
            'max1': 'null',
        }
        html = opener.open(
            urllib.request.Request(
                f'{base_url}/COMMON/Outstanding_Receivables_CrDr_Report',
                data=urllib.parse.urlencode(form).encode('utf-8'),
                headers={**headers, 'Referer': jsp_url, 'Content-Type': 'application/x-www-form-urlencoded'},
            ),
            timeout=60,
        ).read().decode('utf-8', errors='ignore')

        sundry = {'opening': 0.0, 'debit': 0.0, 'credit': 0.0, 'closing': 0.0}
        current_group = 'General Trade'
        branch_parties = []

        for tr_m in re.finditer(r'<tr([^>]*)>(.*?)</tr>', html, re.S | re.I):
            tr_attrs, tr_body = tr_m.group(1), tr_m.group(2)
            tds_raw = re.findall(r'<td([^>]*)>(.*?)</td>', tr_body, re.S | re.I)
            if len(tds_raw) != 5:
                continue
            tds = [
                re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', b)).replace('&nbsp;', '').strip()
                for _, b in tds_raw
            ]
            if not (tds[1].upper().endswith('DR') or tds[1].upper().endswith('CR')) and not (
                tds[4].upper().endswith('DR') or tds[4].upper().endswith('CR')
            ):
                continue

            name = clean(tds[0])
            op = round(parse_dr_cr_amount(tds[1]), 2)
            dr = round(to_float(re.sub(r'[^0-9.]', '', tds[2])), 2)
            cr = round(to_float(re.sub(r'[^0-9.]', '', tds[3])), 2)
            cl = round(parse_dr_cr_amount(tds[4]), 2)

            if name.upper() == 'SUNDRY DEBTORS':
                sundry = {'opening': op, 'debit': dr, 'credit': cr, 'closing': cl}
                continue

            is_group_row = bool(re.search(r'<b\b|<strong\b|font-weight\s*:\s*bold', tds_raw[0][1] + tr_attrs + tds_raw[0][0], re.I))
            if is_group_row:
                if name and name.upper() not in ('LOCAL CUSTOMERS', 'ACCOUNTS RECEIVABLES EXTERNAL CUSTOMERS'):
                    current_group = name
                continue

            if not name:
                continue

            # Exact carryover unpaid prior-period balance (>30d overdue proxy directly from ledger)
            prior_overdue = round(max(0.0, op - cr), 2) if (op > 0 and cl > 0) else 0.0
            current_0_30 = round(max(0.0, cl - prior_overdue), 2) if cl > 0 else 0.0
            ch_id, ch_nm = map_exec_channel_label(current_group, bname)

            p_rec = {
                'name': name,
                'branchId': bid,
                'branchName': bname,
                'category': cat_name,
                'group': current_group,
                'channelId': ch_id,
                'channelName': ch_nm,
                'opening': op,
                'debit': dr,
                'credit': cr,
                'closing': cl,
                'grossDue': round(max(0.0, cl), 2),
                'advanceCr': round(max(0.0, -cl), 2),
                'overdue30': prior_overdue,
                'current0_30': current_0_30,
            }
            branch_parties.append(p_rec)
            all_parties.append(p_rec)

        gross_due = round(sum(p['grossDue'] for p in branch_parties), 2)
        adv_cr = round(sum(p['advanceCr'] for p in branch_parties), 2)
        overdue_30 = round(sum(p['overdue30'] for p in branch_parties), 2)
        branches_out.append({
            'branchId': bid,
            'branchName': bname,
            'category': cat_name,
            'openingNet': sundry['opening'],
            'debit': sundry['debit'],
            'credit': sundry['credit'],
            'closingNet': sundry['closing'],
            'grossDue': gross_due,
            'advanceCr': adv_cr,
            'overdue30': overdue_30,
            'partyCount': len(branch_parties),
        })

    return {
        'source': 'Poloxy ERP Receivable Balance (dor) — 5 Branches (SUNDRY DEBTORS)',
        'byBranch': branches_out,
        'parties': all_parties,
    }


def load_env_files():
    candidates = [
        os.path.join(BASE_DIR, '.env'),
        os.path.join(SALES_REPORT_DIR, '.env'),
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


def load_product_rules():
    for path in PRODUCT_RULES_PATHS:
        if os.path.exists(path):
            try:
                with open(path, 'r', encoding='utf-8') as f:
                    return json.load(f)
            except Exception:
                pass
    return {
        'category_lookup': {},
        'weight_factors': {},
        'calculation_rules': {},
        'monthly_targets': DEFAULT_MONTHLY_TARGETS,
    }


def norm(val):
    return re.sub(r'[^a-z0-9]+', '', str(val or '').lower())


def clean(val):
    return re.sub(r'\s+', ' ', str(val or '')).strip()


def to_float(val):
    try:
        if val is None or val == '':
            return 0.0
        return float(str(val).replace(',', '').strip())
    except Exception:
        return 0.0


def parse_any_date(val):
    if not val:
        return None
    if isinstance(val, datetime):
        return val.date()
    if isinstance(val, date):
        return val
    s = str(val).strip()
    try:
        num = float(s)
        if num > 30000:
            return (datetime(1899, 12, 30) + timedelta(days=num)).date()
    except Exception:
        pass
    part = s.split()[0]
    for fmt in ('%Y-%m-%d', '%d/%m/%Y', '%d/%m/%y', '%d-%m-%Y', '%d-%b-%Y', '%Y/%m/%d'):
        try:
            return datetime.strptime(part, fmt).date()
        except Exception:
            continue
    return None


def normalize_poloxy_date(val):
    """Accepts YYYY-MM-DD, DD/MM/YYYY, DD/MM/YY, or date -> (DD/MM/YYYY, YYYY-MM-DD)."""
    dt = parse_any_date(val)
    if dt:
        return dt.strftime('%d/%m/%Y'), dt.strftime('%Y-%m-%d')
    txt = str(val or '').strip()
    return txt, txt


def compute_lmtd_dates(start_dt, end_dt):
    """Same calendar date window in previous month (matches Weekly Sales Report)."""
    prev_y = start_dt.year if start_dt.month > 1 else start_dt.year - 1
    prev_m = start_dt.month - 1 if start_dt.month > 1 else 12
    prev_max = calendar.monthrange(prev_y, prev_m)[1]
    prev_start = date(prev_y, prev_m, min(start_dt.day, prev_max))
    prev_end = date(prev_y, prev_m, min(end_dt.day, prev_max))
    return prev_start, prev_end


def infer_channel_and_category(group_name, branch_name):
    g = clean(group_name).lower()
    b = clean(branch_name).lower()

    if 'key account' in g or 'horeca' in g or 'corporate' in g or 'institution' in g:
        if 'chicken' in b or 'process' in b:
            return 'KA', 'KA', 'KA_QSR_CHICKEN'
        return 'KA', 'KA', 'KA_HORECA_FROZEN'

    if 'modern trade' in g or g == 'mt' or 'super shop' in g:
        if 'dairy' in b:
            return 'MT_DAIRY', 'MT', 'MT_DAIRY_LIQUID'
        if 'dry' in b:
            return 'MT_DRY_FOOD', 'MT', 'MT_DRY_BISCUIT'
        if 'egg' in b:
            return 'MT_EGG', 'MT', 'MT_EGG_BRANDED'
        if 'chicken' in b or 'process' in b:
            return 'MT_PROCESS_CHICKEN', 'MT', 'MT_CHK_FRESH'
        return 'MT_FROZEN', 'MT', 'MT_FRZ_SNACKS'

    if 'food outlet' in g or 'paragon mart' in g or 'outlet' in g:
        return 'FOOD_OUTLET', 'MT', 'MT_FRZ_SNACKS'

    if 'tea' in b:
        return 'GT_TEA', 'GT_TEA', 'GT_TEA_CTC'
    return 'GT_FROZEN', 'GT_FROZEN', 'GT_FRZ_SNACKS'


def map_exec_channel_label(group_name, branch_name):
    g = clean(group_name).lower()
    b = clean(branch_name).lower()
    if 'modern trade' in g or g == 'mt' or 'super shop' in g:
        return 'ch_mt', 'Modern Trade (MT)'
    if 'key account' in g or 'horeca' in g:
        return 'ch_ka', 'Key Accounts (KA / HoReCa)'
    if 'corporate' in g or 'institution' in g:
        return 'ch_corp', 'Corporate / Institutional'
    if 'food outlet' in g or 'paragon mart' in g or 'outlet' in g:
        return 'ch_outlet', 'Paragon Mart / Food Outlets'
    if 'export' in g:
        return 'ch_export', 'Export / Other Trade'
    if 'tea' in b:
        return 'ch_gt_tea', 'General Trade — Tea'
    return 'ch_gt', 'General Trade (GT)'


def classify_weekly_item(item, branch, buyer, consignee, prim_qty, sec_qty, rules):
    """Exact Weekly Sales Report category & volume formula."""
    cat_lookup = rules.get('category_lookup', {})
    wt_factors = rules.get('weight_factors', {})
    calc_rules = rules.get('calculation_rules', {})
    div_rules = calc_rules.get('division_rules', {})
    mult_rules = calc_rules.get('multiplication_rules', {})
    unit_rules = calc_rules.get('unit_selection_rules', {})

    kiosks_list = [k.strip().lower() for k in mult_rules.get('kiosks', rules.get('kiosks', []))]
    pm_momo_items = [m.strip().lower() for m in div_rules.get('pm_momo_items', rules.get('pm_momo_items', []))]
    pm_buyers = [b.strip().lower() for b in div_rules.get('pm_momo_buyers', ['paragon mart', 'paragon mart (e-commerce)'])]
    pm_momo_divisor = float(div_rules.get('pm_momo_divisor', rules.get('pm_momo_divisor', 40.0)))
    momo_1000gm_items = [m.strip().lower() for m in unit_rules.get('primary_unit_items', rules.get('momo_1000gm_items', []))]

    buyer_lower = buyer.lower()
    consignee_lower = consignee.lower()
    item_lower = item.lower()
    item_norm = re.sub(r'\s+', ' ', item_lower).strip()
    item_g = re.sub(r'(\d+)\s*gm\b', r'\1g', item_norm)
    item_gm = re.sub(r'(\d+)\s*g\b', r'\1gm', item_norm)

    ref_cat = cat_lookup.get(item_norm) or cat_lookup.get(item_g) or cat_lookup.get(item_gm) or cat_lookup.get(item_lower)
    ref_wt = wt_factors.get(item_norm) or wt_factors.get(item_g) or wt_factors.get(item_gm) or wt_factors.get(item_lower) or 1.0

    if ref_cat:
        cat = ref_cat
    elif branch.startswith('01.'):
        cat = 'Process Chicken'
    elif branch.startswith('02.'):
        cat = 'Frozen'
    elif branch.startswith('03.'):
        cat = 'Egg'
    elif branch.startswith('04.'):
        cat = 'Tea'
    elif branch.startswith('05.'):
        cat = 'Dry Food'
    elif branch.startswith('08.'):
        cat = 'Momo'
    else:
        cat = 'Other'

    if cat == 'Other':
        calc_qty = sec_qty if sec_qty > 0 else prim_qty
    elif cat in ('Bi-Product', 'Process Chicken'):
        calc_qty = prim_qty
    elif cat == 'Egg' and item not in ('Premium Loose Egg', 'Paragon White Egg Loose'):
        calc_qty = sec_qty
    elif any(k in buyer_lower for k in kiosks_list) or any(k in consignee_lower for k in kiosks_list):
        calc_qty = prim_qty * float(ref_wt or 1.0)
    elif any(b in buyer_lower for b in pm_buyers) and (item_norm in pm_momo_items or item_lower in pm_momo_items):
        calc_qty = prim_qty / pm_momo_divisor
    elif any(m in item_lower for m in momo_1000gm_items):
        calc_qty = prim_qty
    else:
        calc_qty = sec_qty

    # Merge Bi-Product into Process Chicken exactly like generate_weekly_sales_ppt.py
    agg_cat = 'Process Chicken' if cat in ('Bi-Product', 'Process Chicken') else (cat if cat in WEEKLY_CAT_META else 'Other')
    return agg_cat, float(calc_qty or 0.0)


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


def create_poloxy_session():
    load_env_files()
    base_url = os.environ.get('POLOXY_URL', 'http://erp.paragon.com.bd').rstrip('/')
    username = os.environ.get('POLOXY_USER', '').strip()
    password = os.environ.get('POLOXY_PASS', '').strip()
    if not username or not password:
        raise RuntimeError(
            'POLOXY_USER and POLOXY_PASS are not set. Add them in Vercel Environment Variables or local .env.'
        )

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
    req1 = urllib.request.Request(
        f'{base_url}/POLOXY/NewLogin',
        data=urllib.parse.urlencode({'uname': username, 'pwd': password}).encode('utf-8'),
        headers={**headers, 'Referer': f'{base_url}/POLOXY/jsp/login.jsp'},
    )
    resp1 = opener.open(req1, timeout=25)
    body1 = resp1.read().decode('utf-8', errors='ignore')
    if 'login.jsp' in resp1.url and 'Invalid' in body1:
        raise RuntimeError('Poloxy ERP login failed: invalid POLOXY_USER or POLOXY_PASS.')

    # 2. SetContext
    set_ctx_url = f'{base_url}/POLOXY/SetContext'
    html2 = opener.open(
        urllib.request.Request(
            set_ctx_url,
            data=urllib.parse.urlencode({'module_id': '10'}).encode('utf-8'),
            headers={**headers, 'Referer': f'{base_url}/POLOXY/jsp/welcome.jsp'},
        ),
        timeout=25,
    ).read().decode('utf-8', errors='ignore')
    inputs1 = dict(re.findall(r'<input\s+type=[\'"]hidden[\'"]\s+name=[\'"]([^\'"]+)[\'"]\s+value=[\'"]([^\'"]*)[\'"]', html2, re.IGNORECASE))

    # 3. GetContext
    gc_url = f'{base_url}/PROCESSINGC/GetContext'
    resp3 = opener.open(
        urllib.request.Request(
            gc_url,
            data=urllib.parse.urlencode(inputs1).encode('utf-8'),
            headers={**headers, 'Referer': set_ctx_url},
        ),
        timeout=25,
    )
    html3 = resp3.read().decode('utf-8', errors='ignore')
    inputs2 = dict(re.findall(r'<input\s+type=[\'"]hidden[\'"]\s+name=[\'"]([^\'"]+)[\'"]\s+value=[\'"]([^\'"]*)[\'"]', html3, re.IGNORECASE))

    # 4. SessionTraveller -> COMMON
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
    opener.open(urllib.request.Request(report_jsp_url, headers={**headers, 'Referer': st_url}), timeout=25)

    return opener, base_url, headers, report_jsp_url


def query_poloxy_range(opener, base_url, headers, report_jsp_url, start_dmy, end_dmy):
    rpt_action_url = f'{base_url}/COMMON/Ag_consignee_deliverynote_rpt'
    form_data = {
        'Orderwise': 'Deliverywise',
        'chk1': 'ShowDetails',
        'data_fm_sale_branch': '',
        'fm_sale_branch': '',
        'fm_sale_start_dt': start_dmy,
        'fm_sale_end_dt': end_dmy,
        'fromm': '01/10/2022',
        'too': '31/12/2027',
        'max1': 'null',
        'fm_sale_dummy': 'null',
    }
    req = urllib.request.Request(
        rpt_action_url,
        data=urllib.parse.urlencode(form_data).encode('utf-8'),
        headers={
            **headers,
            'Referer': report_jsp_url,
            'Content-Type': 'application/x-www-form-urlencoded',
        },
    )
    html_result = opener.open(req, timeout=120).read().decode('utf-8', errors='ignore')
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
    return json.loads('[' + raw_json + ']')


def fetch_poloxy_delivery_notes(start_date=None, end_date=None, include_lmtd=True, include_receivables=True):
    now = datetime.now()
    if start_date:
        start_dmy, _ = normalize_poloxy_date(start_date)
    else:
        start_dmy = f"01/{now.strftime('%m/%Y')}"

    if end_date:
        end_dmy, _ = normalize_poloxy_date(end_date)
    else:
        end_dmy = now.strftime('%d/%m/%Y')

    opener, base_url, headers, report_jsp_url = create_poloxy_session()
    rows = query_poloxy_range(opener, base_url, headers, report_jsp_url, start_dmy, end_dmy)

    lmtd_rows = []
    s_dt = parse_any_date(start_dmy) or now.date().replace(day=1)
    e_dt = parse_any_date(end_dmy) or now.date()
    prev_s, prev_e = compute_lmtd_dates(s_dt, e_dt)
    prev_s_dmy = prev_s.strftime('%d/%m/%Y')
    prev_e_dmy = prev_e.strftime('%d/%m/%Y')

    if include_lmtd:
        local_prev_excel = find_local_month_excel(prev_s.year, prev_s.month)
        if local_prev_excel:
            try:
                all_prev_rows, _, _, _ = load_rows_from_excel(local_prev_excel)
                lmtd_rows = [
                    r for r in all_prev_rows
                    if (d := parse_any_date(r.get('entryDate'))) and prev_s <= d <= prev_e
                ]
            except Exception:
                lmtd_rows = []
        if not lmtd_rows:
            try:
                lmtd_rows = query_poloxy_range(opener, base_url, headers, report_jsp_url, prev_s_dmy, prev_e_dmy)
            except Exception:
                lmtd_rows = []

    # Fetch live Collections (Receipt Approval 1) for both Present & LMTD periods
    coll_rows, coll_excluded = [], []
    lmtd_coll_rows = []
    try:
        coll_rows, coll_excluded = fetch_poloxy_collections(opener, base_url, headers, start_dmy, end_dmy)
        if include_lmtd:
            lmtd_coll_rows, _ = fetch_poloxy_collections(opener, base_url, headers, prev_s_dmy, prev_e_dmy)
    except Exception as exc:
        print(f'[Notice] Receipt Approval 1 collection sync skipped: {exc}', file=sys.stderr)

    # Fetch live Receivables (dor) across all 5 branches (skipped on tight serverless timeouts if disabled)
    receivables_data = None
    if include_receivables and not os.environ.get('VERCEL'):
        try:
            receivables_data = fetch_poloxy_receivables(opener, base_url, headers, start_dmy, end_dmy)
        except Exception as exc:
            print(f'[Notice] Receivable Balance (dor) sync skipped: {exc}', file=sys.stderr)

    return (
        rows, start_dmy, end_dmy, f'Poloxy ERP Live ({base_url})',
        lmtd_rows, prev_s, prev_e,
        coll_rows, lmtd_coll_rows, coll_excluded,
        receivables_data,
    )


def find_local_month_excel(year, month):
    abbr = calendar.month_abbr[month]
    yy = str(year)[-2:]
    candidates = [
        os.path.join(SALES_REPORT_DIR, f'Delivery Note Report_{abbr}{yy}.xlsx'),
        os.path.join(DATA_DIR, f'Delivery Note Report_{abbr}{yy}.xlsx'),
    ]
    for p in candidates:
        if os.path.exists(p):
            return p
    return None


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
    last_meta = {'br_name': '', 'custName': '', 'entryDate': '', 'reference_id': '', 'group_name': '', 'consignee': '', 'location_name': ''}

    for r in ws.iter_rows(min_row=header_row_idx + 1, values_only=True):
        def g(name):
            i = col_map.get(name)
            return r[i] if i is not None and i < len(r) else ''

        if g('Branch Name'):
            last_meta['br_name'] = clean(g('Branch Name'))
        if g('Buyer'):
            last_meta['custName'] = clean(g('Buyer'))
        if g('Delivery Note Date'):
            d = parse_any_date(g('Delivery Note Date'))
            if d:
                last_meta['entryDate'] = d.strftime('%Y-%m-%d')
        if g('Tracking No'):
            last_meta['reference_id'] = clean(g('Tracking No'))
        if g('Accounting Group'):
            last_meta['group_name'] = clean(g('Accounting Group'))
        if g('Consignee Name'):
            last_meta['consignee'] = clean(g('Consignee Name'))
        if g('Location'):
            last_meta['location_name'] = clean(g('Location'))

        item = clean(g('Item'))
        if not item or item.lower() == 'total':
            continue

        rows.append({
            'br_name': last_meta['br_name'],
            'custName': last_meta['custName'],
            'consignee': last_meta['consignee'],
            'reference_id': last_meta['reference_id'],
            'entryDate': last_meta['entryDate'],
            'group_name': last_meta['group_name'],
            'i_des': item,
            'location_name': last_meta['location_name'],
            'unit': clean(g('Primary Unit')),
            'qty': g('Primary Unit Quantity'),
            'sec_unit': clean(g('Secondary Unit')),
            'sec_qty': g('Secondary Unit Quantity'),
            'total_cost': g('Product Amount'),
            'total_amt': g('Total Amount'),
        })
    wb.close()
    now = datetime.now()
    dates = sorted([d for r in rows if (d := parse_any_date(r.get('entryDate')))])
    if dates:
        s_dmy = dates[0].strftime('%d/%m/%Y')
        e_dmy = dates[-1].strftime('%d/%m/%Y')
    else:
        s_dmy, e_dmy = f"01/{now.strftime('%m/%Y')}", now.strftime('%d/%m/%Y')
    return rows, s_dmy, e_dmy, f'Delivery Note Excel ({os.path.basename(excel_path)})'


def normalize_and_dedup_rows(rows, rules, date_min=None, date_max=None):
    """Deduplicates & applies exact Weekly Sales Report total_cost + category/qty rules."""
    seen = set()
    cleaned = []
    for r in rows:
        item = clean(r.get('i_des'))
        if not item or item.lower() == 'total':
            continue
        d = parse_any_date(r.get('entryDate'))
        if not d:
            continue
        if date_min and d < date_min:
            continue
        if date_max and d > date_max:
            continue

        br = clean(r.get('br_name'))
        buyer = clean(r.get('custName'))
        consignee = clean(r.get('consignee'))
        dn_no = clean(r.get('reference_id') or r.get('docket_id'))
        group = clean(r.get('group_name'))
        loc = clean(r.get('location_name'))
        prim_qty = to_float(r.get('qty'))
        sec_qty = to_float(r.get('sec_qty'))
        # CRITICAL: Always use Product Amount (total_cost) — matches Weekly Sales Report 100%
        val = to_float(r.get('total_cost'))
        if val == 0.0 and r.get('total_cost') in (None, ''):
            val = to_float(r.get('total_amt'))

        key = (dn_no, item, d, buyer, consignee, prim_qty, sec_qty, val)
        if key in seen:
            continue
        seen.add(key)

        cat, calc_qty = classify_weekly_item(item, br, buyer, consignee, prim_qty, sec_qty, rules)
        ch_code, top_ch, cat_code = infer_channel_and_category(group, br)
        exec_ch_id, exec_ch_name = map_exec_channel_label(group, br)

        cleaned.append({
            'date': d,
            'dateIso': d.strftime('%Y-%m-%d'),
            'br': br,
            'buyer': buyer,
            'consignee': consignee,
            'custDisplay': consignee or buyer,
            'group': group,
            'loc': loc or 'Central Depot',
            'item': item,
            'unit': clean(r.get('unit')) or 'PCS',
            'sec_unit': clean(r.get('sec_unit')) or 'CTN',
            'prim_qty': prim_qty,
            'sec_qty': sec_qty,
            'cat': cat,
            'qty': calc_qty,
            'val': val,
            'ch_code': ch_code,
            'top_ch': top_ch,
            'cat_code': cat_code,
            'exec_ch_id': exec_ch_id,
            'exec_ch_name': exec_ch_name,
        })
    return cleaned


def build_weekly_aligned_summary(
    present_rows, lmtd_rows, start_dt, end_dt, prev_start_dt, prev_end_dt, rules,
    coll_rows=None, lmtd_coll_rows=None, coll_excluded=None, receivables_data=None
):
    monthly_targets = rules.get('monthly_targets') or DEFAULT_MONTHLY_TARGETS
    days_in_month = calendar.monthrange(end_dt.year, end_dt.month)[1]
    mtd_days = max(1, (end_dt - start_dt).days + 1)
    mtd_ratio = mtd_days / float(days_in_month)

    cat_mtd = {k: {'val': 0.0, 'qty': 0.0} for k in WEEKLY_CAT_ORDER}
    cat_lmtd = {k: {'val': 0.0, 'qty': 0.0} for k in WEEKLY_CAT_ORDER}
    cat_skus = {k: defaultdict(lambda: {'val': 0.0, 'qty': 0.0}) for k in WEEKLY_CAT_ORDER}
    cat_ch_split = {k: defaultdict(float) for k in WEEKLY_CAT_ORDER}

    ch_mtd = defaultdict(lambda: {'name': '', 'val': 0.0, 'volMT': 0.0, 'lmtdVal': 0.0, 'mtdColl': 0.0, 'lmtdColl': 0.0, 'txCount': 0})
    depot_mtd = defaultdict(lambda: {'name': '', 'val': 0.0, 'lmtdVal': 0.0, 'txCount': 0})
    cust_mtd = defaultdict(lambda: {'name': '', 'buyer': '', 'channelId': '', 'channelName': '', 'depot': '', 'val': 0.0, 'lmtdVal': 0.0, 'mtdColl': 0.0, 'lmtdColl': 0.0, 'txCount': 0})
    daily_map = defaultdict(lambda: {'val': 0.0, 'volMT': 0.0, 'coll': 0.0, 'txCount': 0})
    buyer_channel_lookup = {}

    for r in present_rows:
        c = r['cat']
        meta = WEEKLY_CAT_META[c]
        vol_mt = (r['qty'] * meta['kgFactor']) / 1000.0

        cat_mtd[c]['val'] += r['val']
        cat_mtd[c]['qty'] += r['qty']
        cat_skus[c][r['item']]['val'] += r['val']
        cat_skus[c][r['item']]['qty'] += r['qty']
        cat_ch_split[c][r['exec_ch_name']] += r['val']

        ch = ch_mtd[r['exec_ch_id']]
        ch['name'] = r['exec_ch_name']
        ch['val'] += r['val']
        ch['volMT'] += vol_mt
        ch['txCount'] += 1

        dep_id = 'dep_' + norm(r['loc'])[:14]
        dp = depot_mtd[dep_id]
        dp['name'] = r['loc']
        dp['val'] += r['val']
        dp['txCount'] += 1

        ckey = norm(r['custDisplay']) or norm(r['buyer'])
        bkey = norm(r['buyer'])
        if ckey:
            buyer_channel_lookup[ckey] = (r['exec_ch_id'], r['exec_ch_name'])
            cu = cust_mtd[ckey]
            cu['name'] = r['custDisplay'] or r['buyer']
            cu['buyer'] = r['buyer']
            cu['channelId'] = r['exec_ch_id']
            cu['channelName'] = r['exec_ch_name']
            cu['depot'] = r['loc']
            cu['val'] += r['val']
            cu['txCount'] += 1
        if bkey and bkey not in buyer_channel_lookup:
            buyer_channel_lookup[bkey] = (r['exec_ch_id'], r['exec_ch_name'])

        dy = daily_map[r['dateIso']]
        dy['val'] += r['val']
        dy['volMT'] += vol_mt
        dy['txCount'] += 1

    for r in lmtd_rows:
        c = r['cat']
        cat_lmtd[c]['val'] += r['val']
        cat_lmtd[c]['qty'] += r['qty']

        ch = ch_mtd[r['exec_ch_id']]
        if not ch['name']:
            ch['name'] = r['exec_ch_name']
        ch['lmtdVal'] += r['val']

        dep_id = 'dep_' + norm(r['loc'])[:14]
        dp = depot_mtd[dep_id]
        if not dp['name']:
            dp['name'] = r['loc']
        dp['lmtdVal'] += r['val']

        ckey = norm(r['custDisplay']) or norm(r['buyer'])
        bkey = norm(r['buyer'])
        if ckey and ckey not in buyer_channel_lookup:
            buyer_channel_lookup[ckey] = (r['exec_ch_id'], r['exec_ch_name'])
        if bkey and bkey not in buyer_channel_lookup:
            buyer_channel_lookup[bkey] = (r['exec_ch_id'], r['exec_ch_name'])
        if ckey and ckey in cust_mtd:
            cust_mtd[ckey]['lmtdVal'] += r['val']

    # Aggregate Live Collections from Poloxy Receipt Approval 1 (5 Branches, Rent Excluded)
    coll_rows = coll_rows or []
    lmtd_coll_rows = lmtd_coll_rows or []
    coll_excluded = coll_excluded or []

    branch_coll_mtd = {bname: {'branchId': bid, 'branchName': bname, 'category': cat_n, 'mtdColl': 0.0, 'lmtdColl': 0.0, 'count': 0} for bid, bname, cat_n in COLLECTION_BRANCHES}
    cust_coll_lookup = defaultdict(float)

    def resolve_coll_channel(particular, branch_name):
        pk = norm(particular)
        if pk in buyer_channel_lookup:
            return buyer_channel_lookup[pk]
        pl = particular.lower()
        if any(k in pl for k in ('shwapno', 'agora', 'meena bazar', 'unimart', 'daily shopping', 'prince bazar', 'lavender', 'dream', 'super shop', 'mart')):
            return ('ch_mt', 'Modern Trade (MT)')
        if any(k in pl for k in ('transcom', 'kfc', 'pizza', 'five star', 'hotel', 'radisson', 'westin', 'domino', 'biman', 'catering')):
            return ('ch_ka', 'Key Accounts (KA / HoReCa)')
        if 'tea' in branch_name.lower():
            return ('ch_gt_tea', 'General Trade — Tea')
        return ('ch_gt', 'General Trade (GT)')

    for cr in coll_rows:
        amt = float(cr.get('amount') or 0.0)
        bname = cr.get('branchName') or ''
        if bname in branch_coll_mtd:
            branch_coll_mtd[bname]['mtdColl'] += amt
            branch_coll_mtd[bname]['count'] += 1
        d_iso = cr.get('dateIso') or ''
        if d_iso:
            daily_map[d_iso]['coll'] += amt

        ch_id, ch_nm = resolve_coll_channel(cr.get('particular', ''), bname)
        ch = ch_mtd[ch_id]
        if not ch['name']:
            ch['name'] = ch_nm
        ch['mtdColl'] += amt

        pk = norm(cr.get('particular', ''))
        if pk:
            cust_coll_lookup[pk] += amt
            if pk in cust_mtd:
                cust_mtd[pk]['mtdColl'] += amt

    for cr in lmtd_coll_rows:
        amt = float(cr.get('amount') or 0.0)
        bname = cr.get('branchName') or ''
        if bname in branch_coll_mtd:
            branch_coll_mtd[bname]['lmtdColl'] += amt
        ch_id, ch_nm = resolve_coll_channel(cr.get('particular', ''), bname)
        ch = ch_mtd[ch_id]
        if not ch['name']:
            ch['name'] = ch_nm
        ch['lmtdColl'] += amt
        pk = norm(cr.get('particular', ''))
        if pk and pk in cust_mtd:
            cust_mtd[pk]['lmtdColl'] += amt

    # Second-pass match by Buyer name for multi-outlet chains (e.g., Shwapno / Agora / KFC)
    buyer_sales_totals = defaultdict(float)
    for cu in cust_mtd.values():
        bk = norm(cu['buyer'])
        if bk and bk in cust_coll_lookup and norm(cu['name']) != bk:
            buyer_sales_totals[bk] += cu['val']
    for cu in cust_mtd.values():
        bk = norm(cu['buyer'])
        if bk and buyer_sales_totals[bk] > 0 and cu['mtdColl'] == 0:
            cu['mtdColl'] = round(cust_coll_lookup[bk] * (cu['val'] / buyer_sales_totals[bk]), 2)

    total_mtd_val = sum(v['val'] for v in cat_mtd.values())
    total_lmtd_val = sum(v['val'] for v in cat_lmtd.values())
    total_mtd_coll = sum(v['mtdColl'] for v in branch_coll_mtd.values())
    total_lmtd_coll = sum(v['lmtdColl'] for v in branch_coll_mtd.values())
    total_excluded_coll = sum(float(x.get('amount') or 0.0) for x in coll_excluded)

    total_monthly_target = sum(float(monthly_targets.get(k, {}).get('val', 0.0)) for k in WEEKLY_CAT_ORDER)
    total_mtd_target = total_monthly_target * mtd_ratio
    total_ach = (total_mtd_val / total_mtd_target * 100.0) if total_mtd_target > 0 else 0.0
    total_growth = ((total_mtd_val - total_lmtd_val) / total_lmtd_val * 100.0) if total_lmtd_val > 0 else 0.0
    coll_growth = ((total_mtd_coll - total_lmtd_coll) / total_lmtd_coll * 100.0) if total_lmtd_coll > 0 else 0.0
    coll_efficiency = (total_mtd_coll / total_mtd_val * 100.0) if total_mtd_val > 0 else 0.0
    coll_ach = (total_mtd_coll / total_mtd_target * 100.0) if total_mtd_target > 0 else 0.0

    categories_out = []
    for k in WEEKLY_CAT_ORDER:
        meta = WEEKLY_CAT_META[k]
        mv = round(cat_mtd[k]['val'], 2)
        mq = round(cat_mtd[k]['qty'], 2)
        lv = round(cat_lmtd[k]['val'], 2)
        lq = round(cat_lmtd[k]['qty'], 2)
        mt_val = round(float(monthly_targets.get(k, {}).get('val', 0.0)), 2)
        mt_qty = round(float(monthly_targets.get(k, {}).get('qty', 0.0)), 2)
        mtd_t_val = round(mt_val * mtd_ratio, 2)
        mtd_t_qty = round(mt_qty * mtd_ratio, 2)
        ach_pct = round((mv / mtd_t_val * 100.0), 2) if mtd_t_val > 0 else 0.0
        vol_ach_pct = round((mq / mtd_t_qty * 100.0), 2) if mtd_t_qty > 0 else 0.0
        growth_pct = round(((mv - lv) / lv * 100.0), 2) if lv > 0 else 0.0
        share_pct = round((mv / total_mtd_val * 100.0), 2) if total_mtd_val > 0 else 0.0
        vol_mt = round((mq * meta['kgFactor']) / 1000.0, 2)
        lmtd_vol_mt = round((lq * meta['kgFactor']) / 1000.0, 2)
        top_skus = sorted(
            [{'sku': sk, 'value': round(sv['val'], 2), 'volPrimary': round(sv['qty'], 1)} for sk, sv in cat_skus[k].items()],
            key=lambda x: x['value'],
            reverse=True,
        )[:5]
        ch_split = sorted(
            [{'channel': cn, 'value': round(cv, 2)} for cn, cv in cat_ch_split[k].items()],
            key=lambda x: x['value'],
            reverse=True,
        )
        categories_out.append({
            'id': meta['id'],
            'name': k,
            'unit': meta['unit'],
            'color': meta['color'],
            'monthlyTargetVal': mt_val,
            'monthlyTargetQty': mt_qty,
            'mtdTargetVal': mtd_t_val,
            'mtdTargetQty': mtd_t_qty,
            'mtdVal': mv,
            'mtdQty': mq,
            'mtdVolMT': vol_mt,
            'lmtdVal': lv,
            'lmtdQty': lq,
            'lmtdVolMT': lmtd_vol_mt,
            'achPct': ach_pct,
            'volAchPct': vol_ach_pct,
            'growthPct': growth_pct,
            'sharePct': share_pct,
            'topSkus': top_skus,
            'channelSplit': ch_split,
        })

    # Aggregate Live Receivables (dor) across all 5 branches & channels
    rec_branches = (receivables_data or {}).get('byBranch', [])
    rec_parties = (receivables_data or {}).get('parties', [])

    ch_rec = defaultdict(lambda: {'openingNet': 0.0, 'closingNet': 0.0, 'grossDue': 0.0, 'advanceCr': 0.0, 'overdue30': 0.0, 'current0_30': 0.0})
    party_rec_map = defaultdict(lambda: {'opening': 0.0, 'closing': 0.0, 'grossDue': 0.0, 'overdue30': 0.0})
    for pr in rec_parties:
        cid = pr.get('channelId') or 'ch_gt'
        ch_rec[cid]['openingNet'] += pr['opening']
        ch_rec[cid]['closingNet'] += pr['closing']
        ch_rec[cid]['grossDue'] += pr['grossDue']
        ch_rec[cid]['advanceCr'] += pr['advanceCr']
        ch_rec[cid]['overdue30'] += pr['overdue30']
        ch_rec[cid]['current0_30'] += pr['current0_30']

        pk = norm(pr['name'])
        if pk:
            party_rec_map[pk]['opening'] += pr['opening']
            party_rec_map[pk]['closing'] += pr['closing']
            party_rec_map[pk]['grossDue'] += pr['grossDue']
            party_rec_map[pk]['overdue30'] += pr['overdue30']

    total_opening_net = round(sum(b['openingNet'] for b in rec_branches), 2)
    total_closing_net = round(sum(b['closingNet'] for b in rec_branches), 2)
    total_gross_due = round(sum(b['grossDue'] for b in rec_branches), 2)
    total_advance_cr = round(sum(b['advanceCr'] for b in rec_branches), 2)
    total_overdue_30 = round(sum(b['overdue30'] for b in rec_branches), 2)
    total_current_0_30 = round(max(0.0, total_gross_due - total_overdue_30), 2)

    top_receivable_parties = sorted(
        [p for p in rec_parties if p['grossDue'] > 0],
        key=lambda x: x['grossDue'],
        reverse=True,
    )[:30]

    channels_out = []
    for cid, cd in sorted(ch_mtd.items(), key=lambda kv: kv[1]['val'], reverse=True):
        if cd['val'] <= 0 and cd['lmtdVal'] <= 0 and cd['mtdColl'] <= 0 and ch_rec[cid]['grossDue'] <= 0:
            continue
        share = (cd['val'] / total_mtd_val) if total_mtd_val > 0 else 0.0
        ch_m_target = round(total_monthly_target * share, 2)
        ch_mtd_target = round(total_mtd_target * share, 2)
        g_pct = round(((cd['val'] - cd['lmtdVal']) / cd['lmtdVal'] * 100.0), 2) if cd['lmtdVal'] > 0 else 0.0
        cg_pct = round(((cd['mtdColl'] - cd['lmtdColl']) / cd['lmtdColl'] * 100.0), 2) if cd['lmtdColl'] > 0 else 0.0
        c_eff = round((cd['mtdColl'] / cd['val'] * 100.0), 1) if cd['val'] > 0 else 0.0
        rc = ch_rec[cid]
        channels_out.append({
            'id': cid,
            'name': cd['name'],
            'mtdVal': round(cd['val'], 2),
            'lmtdVal': round(cd['lmtdVal'], 2),
            'mtdColl': round(cd['mtdColl'], 2),
            'lmtdColl': round(cd['lmtdColl'], 2),
            'collGrowthPct': cg_pct,
            'collEfficiency': c_eff,
            'openingDue': round(rc['openingNet'], 2),
            'closingDue': round(rc['closingNet'], 2),
            'grossDue': round(rc['grossDue'], 2),
            'advanceCr': round(rc['advanceCr'], 2),
            'overdue30': round(rc['overdue30'], 2),
            'current0_30': round(rc['current0_30'], 2),
            'volMT': round(cd['volMT'], 2),
            'monthlyTargetVal': ch_m_target,
            'mtdTargetVal': ch_mtd_target,
            'growthPct': g_pct,
            'sharePct': round(share * 100.0, 2),
            'txCount': cd['txCount'],
        })

    depots_out = [
        {
            'id': did,
            'name': dd['name'],
            'mtdVal': round(dd['val'], 2),
            'lmtdVal': round(dd['lmtdVal'], 2),
            'txCount': dd['txCount'],
        }
        for did, dd in sorted(depot_mtd.items(), key=lambda kv: kv[1]['val'], reverse=True)
        if dd['val'] > 0
    ]

    top_customers_out = [
        {
            'id': f'pol_c_{idx + 1:03d}',
            'name': cu['name'],
            'buyer': cu['buyer'],
            'channelId': cu['channelId'],
            'channelName': cu['channelName'],
            'depot': cu['depot'],
            'mtdVal': round(cu['val'], 2),
            'lmtdVal': round(cu['lmtdVal'], 2),
            'mtdColl': round(cu['mtdColl'], 2),
            'lmtdColl': round(cu['lmtdColl'], 2),
            'growthPct': round(((cu['val'] - cu['lmtdVal']) / cu['lmtdVal'] * 100.0), 2) if cu['lmtdVal'] > 0 else 0.0,
            'txCount': cu['txCount'],
        }
        for idx, (_, cu) in enumerate(sorted(cust_mtd.items(), key=lambda kv: kv[1]['val'], reverse=True)[:40])
    ]

    daily_target_pace = round(total_monthly_target / float(days_in_month), 2)
    daily_series_out = []
    cum_val = 0.0
    cum_coll = 0.0
    for day_num in range(1, days_in_month + 1):
        cur_d = date(end_dt.year, end_dt.month, day_num)
        d_iso = cur_d.strftime('%Y-%m-%d')
        d_lbl = cur_d.strftime('%d %b')
        if start_dt <= cur_d <= end_dt:
            dv = round(daily_map[d_iso]['val'], 2)
            dmt = round(daily_map[d_iso]['volMT'], 2)
            dc = round(daily_map[d_iso]['coll'], 2)
            cum_val += dv
            cum_coll += dc
            daily_series_out.append({
                'day': day_num,
                'date': d_lbl,
                'dateIso': d_iso,
                'salesValue': dv,
                'salesVolumeMT': dmt,
                'collValue': dc,
                'cumSales': round(cum_val, 2),
                'cumColl': round(cum_coll, 2),
                'targetPace': daily_target_pace,
            })
        else:
            daily_series_out.append({
                'day': day_num,
                'date': d_lbl,
                'dateIso': d_iso,
                'salesValue': None,
                'salesVolumeMT': None,
                'collValue': None,
                'cumSales': None,
                'cumColl': None,
                'targetPace': daily_target_pace,
            })

    branch_collections_out = []
    for _, bname, cat_n in COLLECTION_BRANCHES:
        bc = branch_coll_mtd[bname]
        sales_match = cat_mtd.get(cat_n, {}).get('val', 0.0)
        bg = round(((bc['mtdColl'] - bc['lmtdColl']) / bc['lmtdColl'] * 100.0), 2) if bc['lmtdColl'] > 0 else 0.0
        beff = round((bc['mtdColl'] / sales_match * 100.0), 1) if sales_match > 0 else 0.0
        branch_collections_out.append({
            'branchId': bc['branchId'],
            'branchName': bname,
            'category': cat_n,
            'salesMtd': round(sales_match, 2),
            'mtdColl': round(bc['mtdColl'], 2),
            'lmtdColl': round(bc['lmtdColl'], 2),
            'collGrowthPct': bg,
            'collEfficiency': beff,
            'receiptCount': bc['count'],
        })

    return {
        'presentRange': {
            'start': start_dt.strftime('%d/%m/%Y'),
            'end': end_dt.strftime('%d/%m/%Y'),
            'startIso': start_dt.strftime('%Y-%m-%d'),
            'endIso': end_dt.strftime('%Y-%m-%d'),
            'label': f"{start_dt.strftime('%d %b')} – {end_dt.strftime('%d %b %Y')}",
            'daysCount': mtd_days,
            'daysInMonth': days_in_month,
        },
        'lmtdRange': {
            'start': prev_start_dt.strftime('%d/%m/%Y'),
            'end': prev_end_dt.strftime('%d/%m/%Y'),
            'startIso': prev_start_dt.strftime('%Y-%m-%d'),
            'endIso': prev_end_dt.strftime('%Y-%m-%d'),
            'label': f"{prev_start_dt.strftime('%d %b')} – {prev_end_dt.strftime('%d %b %Y')}",
        },
        'total': {
            'mtdVal': round(total_mtd_val, 2),
            'lmtdVal': round(total_lmtd_val, 2),
            'monthlyTargetVal': round(total_monthly_target, 2),
            'mtdTargetVal': round(total_mtd_target, 2),
            'achPct': round(total_ach, 2),
            'growthPct': round(total_growth, 2),
            'mtdVolMT': round(sum(c['mtdVolMT'] for c in categories_out), 2),
            'lmtdVolMT': round(sum(c['lmtdVolMT'] for c in categories_out), 2),
            'mtdColl': round(total_mtd_coll, 2),
            'lmtdColl': round(total_lmtd_coll, 2),
            'collGrowthPct': round(coll_growth, 2),
            'collEfficiency': round(coll_efficiency, 1),
            'collAchPct': round(coll_ach, 1),
            'netCollectionGap': round(total_mtd_val - total_mtd_coll, 2),
            'collReceiptCount': len(coll_rows),
            'excludedCollCount': len(coll_excluded),
            'excludedCollVal': round(total_excluded_coll, 2),
            'openingReceivablesNet': total_opening_net,
            'closingReceivablesNet': total_closing_net,
            'grossReceivablesDue': total_gross_due,
            'customerAdvancesCr': total_advance_cr,
            'overdue30Plus': total_overdue_30,
            'current0_30Due': total_current_0_30,
            'receivablePartyCount': len(rec_parties),
            'txCount': len(present_rows),
            'uniqueCustomers': len(cust_mtd),
        },
        'receivables': {
            'source': (receivables_data or {}).get('source', 'Poloxy ERP Receivable Balance (dor)'),
            'byBranch': rec_branches,
            'topParties': top_receivable_parties,
        },
        'collections': {
            'source': 'Poloxy ERP Receipt Approval 1 (5 Branches, Status=All, Rent Excluded)',
            'byBranch': branch_collections_out,
            'excludedEntries': [
                {
                    'date': e['dateDmy'],
                    'branch': e['branchName'],
                    'particular': e['particular'],
                    'amount': e['amount'],
                    'reason': e.get('reason', 'Excluded'),
                    'narration': e['narration'],
                }
                for e in coll_excluded[:30]
            ],
        },
        'categories': categories_out,
        'channels': channels_out,
        'depots': depots_out,
        'topCustomers': top_customers_out,
        'dailySeries': daily_series_out,
    }


def verify_and_process_delivery_notes(
    rows, start_date, end_date, source_label,
    sync_mode='default', duration_sec=0.0,
    lmtd_rows=None, prev_start_dt=None, prev_end_dt=None,
    coll_rows=None, lmtd_coll_rows=None, coll_excluded=None,
    receivables_data=None
):
    rules = load_product_rules()
    known_customers, known_centers, known_products, prev_state = load_known_master_sets()

    start_dmy, start_iso = normalize_poloxy_date(start_date)
    end_dmy, end_iso = normalize_poloxy_date(end_date)
    start_dt = parse_any_date(start_dmy) or date.today().replace(day=1)
    end_dt = parse_any_date(end_dmy) or date.today()
    if not prev_start_dt or not prev_end_dt:
        prev_start_dt, prev_end_dt = compute_lmtd_dates(start_dt, end_dt)

    # Preserve previous cached receivables if current call skipped receivables (e.g., quick Vercel sync)
    if receivables_data is None and prev_state.get('weeklyAligned', {}).get('receivables', {}).get('byBranch'):
        prev_rec = prev_state['weeklyAligned']['receivables']
        receivables_data = {
            'source': prev_rec.get('source', 'Poloxy ERP Receivable Balance (dor) [Cached]'),
            'byBranch': prev_rec.get('byBranch', []),
            'parties': prev_rec.get('topParties', []),
        }

    present_clean = normalize_and_dedup_rows(rows, rules, start_dt, end_dt)
    lmtd_clean = normalize_and_dedup_rows(lmtd_rows or [], rules, prev_start_dt, prev_end_dt)

    weekly_aligned = build_weekly_aligned_summary(
        present_clean, lmtd_clean, start_dt, end_dt, prev_start_dt, prev_end_dt, rules,
        coll_rows=coll_rows, lmtd_coll_rows=lmtd_coll_rows, coll_excluded=coll_excluded,
        receivables_data=receivables_data,
    )

    new_customers = []
    new_centers = []
    new_products = []
    new_notifications = []

    seen_new_cust = set()
    seen_new_sc = set()
    seen_new_prod = set()

    sales_by_branch = defaultdict(float)
    sales_by_channel = defaultdict(float)
    sales_by_date = defaultdict(float)

    sync_ts = datetime.now().strftime('%Y-%m-%d %H:%M:%S')

    for r in present_clean:
        if r['br']:
            sales_by_branch[r['br']] += r['val']
        sales_by_channel[r['ch_code']] += r['val']
        sales_by_date[r['dateIso']] += r['val']

        ckey = norm(r['custDisplay'])
        if r['custDisplay'] and ckey and ckey not in known_customers and ckey not in seen_new_cust:
            seen_new_cust.add(ckey)
            new_customers.append({
                'erp_code': f'DN-C{len(known_customers) + len(new_customers) + 1:04d}',
                'name': r['custDisplay'],
                'buyer': r['buyer'],
                'sales_center_id': f"SC-{norm(r['loc'])[:6].upper()}" if r['loc'] else 'SC-DHK-N',
                'region': r['loc'] or 'Poloxy Delivery Note',
                'territory': r['group'] or r['ch_code'],
                'channel': r['ch_code'],
                'top_channel': r['top_ch'],
                'first_invoice_date': r['dateIso'],
                'first_amount_bdt': round(r['val'], 2),
                'verified_from_poloxy': True,
                'discovered_at': sync_ts,
            })

        skey = norm(r['loc'])
        if r['loc'] and skey and skey not in known_centers and skey not in seen_new_sc:
            seen_new_sc.add(skey)
            sc_code = f"SC-{re.sub(r'[^A-Z0-9]', '', r['loc'].upper())[:8]}"
            new_centers.append({
                'id': sc_code,
                'code': sc_code,
                'name': r['loc'],
                'region': r['loc'],
                'channel_code': r['top_ch'],
                'manager': 'Pending Assignment',
                'status': 'active',
                'verified_from_poloxy': True,
                'discovered_at': sync_ts,
            })

        pkey = norm(r['item'])
        if r['item'] and pkey and pkey not in known_products and pkey not in seen_new_prod:
            seen_new_prod.add(pkey)
            conv_factor = round(r['prim_qty'] / r['sec_qty'], 2) if (r['sec_qty'] > 0 and r['prim_qty'] > 0) else 12
            sku_code = f"DN-{re.sub(r'[^A-Z0-9]', '', r['item'].upper())[:8]}"
            new_products.append({
                'sku': sku_code,
                'name': r['item'],
                'category_id': r['cat_code'],
                'channel_id': r['ch_code'],
                'base_uom': r['unit'],
                'conversion_uom': r['sec_unit'],
                'conversion_factor': conv_factor,
                'verified_from_poloxy': True,
                'discovered_at': sync_ts,
            })

    total_sales_bdt = weekly_aligned['total']['mtdVal']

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
            'message': f'New delivery location(s) detected: {sample}.',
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
            'message': f'Verified SKU(s): {sample}{extra}.',
            'targetTab': 'centers',
            'timestamp': sync_ts,
            'isRead': False,
        })

    new_notifications.append({
        'id': f'ntf_sync_{notif_seq + 3}',
        'type': 'sync_complete',
        'severity': 'success',
        'title': '✅ Poloxy Sync Completed (Weekly-Report Aligned)',
        'message': f"Synced {len(present_clean):,} lines ({start_dmy} – {end_dmy}) • MTD Sales: ৳{total_sales_bdt:,.0f} • Growth vs LMTD: {weekly_aligned['total']['growthPct']:+.2f}%.",
        'targetTab': 'overview',
        'timestamp': sync_ts,
        'isRead': False,
    })

    merged_customers = (new_customers + prev_state.get('discoveredCustomers', []))[:200]
    merged_centers = (new_centers + prev_state.get('discoveredSalesCenters', []))[:50]
    merged_products = (new_products + prev_state.get('discoveredProducts', []))[:200]
    merged_notifs = (new_notifications + prev_state.get('notifications', []))[:30]

    history_entry = {
        'timestamp': sync_ts,
        'mode': sync_mode,
        'start': start_dmy,
        'end': end_dmy,
        'status': 'success',
        'transactions': len(present_clean),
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
            'transactionCount': len(present_clean),
            'totalSalesBDT': round(total_sales_bdt, 2),
            'lmtdSalesBDT': weekly_aligned['total']['lmtdVal'],
            'salesGrowthPct': weekly_aligned['total']['growthPct'],
            'totalCollectionBDT': weekly_aligned['total']['mtdColl'],
            'lmtdCollectionBDT': weekly_aligned['total']['lmtdColl'],
            'collGrowthPct': weekly_aligned['total']['collGrowthPct'],
            'collEfficiency': weekly_aligned['total']['collEfficiency'],
            'collReceiptCount': weekly_aligned['total']['collReceiptCount'],
            'excludedCollCount': weekly_aligned['total']['excludedCollCount'],
            'excludedCollVal': weekly_aligned['total']['excludedCollVal'],
            'newCustomersThisSync': len(new_customers),
            'newSalesCentersThisSync': len(new_centers),
            'newProductsThisSync': len(new_products),
            'salesByBranch': dict(sales_by_branch),
            'salesByChannel': dict(sales_by_channel),
            'salesByDate': dict(sorted(sales_by_date.items())),
        },
        'weeklyAligned': weekly_aligned,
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
        ' * poloxyLiveData.js — Auto-generated by poloxy_auto_sync.py (Weekly Sales Report Aligned)\n'
        ' */\n'
        f'window.POLOXY_LIVE_STATE = {json.dumps(state_payload, ensure_ascii=False)};\n'
    )
    with open(LIVE_JS_PATH, 'w', encoding='utf-8') as f:
        f.write(js_bundle)

    return state_payload


def run_sync(start_date=None, end_date=None, from_excel=None, lmtd_excel=None, sync_mode='default', include_receivables=True):
    t0 = time.time()
    lmtd_rows = []
    coll_rows, lmtd_coll_rows, coll_excluded = [], [], []
    receivables_data = None
    prev_s = None
    prev_e = None

    if from_excel:
        rows, s_dt, e_dt, src = load_rows_from_excel(from_excel)
        mode_used = 'excel'
        start_d = parse_any_date(s_dt) or date.today().replace(day=1)
        end_d = parse_any_date(e_dt) or date.today()
        prev_s, prev_e = compute_lmtd_dates(start_d, end_d)
        prev_file = lmtd_excel or find_local_month_excel(prev_s.year, prev_s.month)
        if prev_file and os.path.exists(prev_file):
            lmtd_rows, _, _, _ = load_rows_from_excel(prev_file)
        # Also pull live Receipt Approval 1 Collections + Receivable Balance (dor) from Poloxy
        try:
            opener, base_url, headers, _ = create_poloxy_session()
            coll_rows, coll_excluded = fetch_poloxy_collections(opener, base_url, headers, s_dt, e_dt)
            lmtd_coll_rows, _ = fetch_poloxy_collections(
                opener, base_url, headers, prev_s.strftime('%d/%m/%Y'), prev_e.strftime('%d/%m/%Y')
            )
            if include_receivables and not os.environ.get('VERCEL'):
                receivables_data = fetch_poloxy_receivables(opener, base_url, headers, s_dt, e_dt)
            src = f'{src} + Poloxy Collection & Receivables'
        except Exception as exc:
            print(f'[Notice] Live collection/receivables fetch skipped in Excel mode: {exc}', file=sys.stderr)
    else:
        (
            rows, s_dt, e_dt, src,
            lmtd_rows, prev_s, prev_e,
            coll_rows, lmtd_coll_rows, coll_excluded,
            receivables_data,
        ) = fetch_poloxy_delivery_notes(
            start_date, end_date, include_lmtd=True, include_receivables=include_receivables
        )
        mode_used = sync_mode or ('custom' if (start_date or end_date) else 'default')

    elapsed = time.time() - t0
    result = verify_and_process_delivery_notes(
        rows, s_dt, e_dt, src,
        sync_mode=mode_used,
        duration_sec=elapsed,
        lmtd_rows=lmtd_rows,
        prev_start_dt=prev_s,
        prev_end_dt=prev_e,
        coll_rows=coll_rows,
        lmtd_coll_rows=lmtd_coll_rows,
        coll_excluded=coll_excluded,
        receivables_data=receivables_data,
    )
    wa = result['weeklyAligned']['total']
    print(
        f"[{result['lastSyncAt']}] Sync OK ({src} | {s_dt} to {e_dt} | {elapsed:.1f}s): "
        f"MTD Sales=৳{wa['mtdVal']:,.2f} ({wa['growthPct']:+.2f}%) | "
        f"MTD Coll=৳{wa['mtdColl']:,.2f} ({wa['collGrowthPct']:+.2f}%) | "
        f"Closing Rec(Net)=৳{wa['closingReceivablesNet']:,.2f} | Gross Due=৳{wa['grossReceivablesDue']:,.2f} | Overdue>30d=৳{wa['overdue30Plus']:,.2f}"
    )
    return result


def main():
    parser = argparse.ArgumentParser(description='Poloxy ERP Auto-Sync & Weekly-Report-Aligned Engine')
    parser.add_argument('--once', action='store_true', help='Run a single sync and exit')
    parser.add_argument('--interval', type=int, default=30, choices=[30, 60], help='Auto-sync interval in minutes')
    parser.add_argument('--start-date', dest='start_date', help='Start date DD/MM/YYYY or YYYY-MM-DD')
    parser.add_argument('--end-date', dest='end_date', help='End date DD/MM/YYYY or YYYY-MM-DD')
    parser.add_argument('--from-excel', dest='from_excel', help='Sync from an existing Delivery Note Excel file')
    parser.add_argument('--lmtd-excel', dest='lmtd_excel', help='Optional previous-month Delivery Note Excel for LMTD')
    args = parser.parse_args()

    if args.once or args.from_excel:
        run_sync(args.start_date, args.end_date, args.from_excel, args.lmtd_excel)
        return

    print(f'Starting Poloxy ERP Auto-Sync Daemon (every {args.interval} minutes)... Press Ctrl+C to stop.')
    while True:
        try:
            run_sync(args.start_date, args.end_date)
        except Exception as exc:
            print(f'[{datetime.now().strftime("%Y-%m-%d %H:%M:%S")}] Sync error: {exc}', file=sys.stderr)
        time.sleep(args.interval * 60)


if __name__ == '__main__':
    main()
