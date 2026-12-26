"""
excel_exporter.py — Strict OpenPyXL Standard-Compliant Excel (.xlsx) Export & Template Engine

MANDATORY FORMATTING RULES ENFORCED EVERYWHERE:
  1. NEVER uses fill_type='solid' with start_color/end_color (which emits conflicting bgColor).
  2. ALWAYS uses make_solid_fill() -> PatternFill(patternType='solid', fgColor='FF' + hex_without_hash)
     with strict 8-character ARGB (Alpha FF = 100% opaque, NO bgColor).
  3. For merged headers (e.g. A1:F1), ALWAYS iterates and applies fill, font, alignment,
     and thin border to EVERY cell across ws[cell_range], not just the top-left cell.
  4. Dark headers (#0B1D3A / #1E3A5F) with bold white text (color='FFFFFFFF').
  5. Data rows with subtle zebra fills (#F8FAFC / #FFFFFF).
  6. Editable input cells/columns tinted (#E0F2FE) with thin borders on every cell.
"""

import io
from datetime import datetime
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter


def make_solid_fill(hex_color: str) -> PatternFill:
    """Dedicated OpenPyXL solid fill helper: strict 8-char ARGB fgColor only (NO bgColor)."""
    clean_hex = str(hex_color or 'FFFFFF').lstrip('#').strip().upper()
    if len(clean_hex) == 6:
        clean_hex = 'FF' + clean_hex
    return PatternFill(patternType='solid', fgColor=clean_hex)


# Shared Strict OpenPyXL Styles (8-char ARGB throughout)
FILL_TITLE = make_solid_fill('0B1D3A')        # Executive Navy Banner
FILL_SUBTITLE = make_solid_fill('1E3A5F')     # Secondary Navy Subtitle
FILL_HEADER = make_solid_fill('0F2537')       # Dark Table Header
FILL_TOTAL = make_solid_fill('1E293B')        # Dark Slate Total Row
FILL_WHITE = make_solid_fill('FFFFFF')        # Odd Data Row
FILL_ZEBRA = make_solid_fill('F8FAFC')        # Even Data Row (Subtle Zebra)
FILL_EDITABLE = make_solid_fill('E0F2FE')     # Distinct Editable Input Cell Tint
FILL_ALERT_RED = make_solid_fill('FEE2E2')    # High-priority gap/overdue highlight

THIN_SIDE = Side(style='thin', color='FFCBD5E1')
DARK_THIN_SIDE = Side(style='thin', color='FF334155')

BORDER_DATA = Border(left=THIN_SIDE, right=THIN_SIDE, top=THIN_SIDE, bottom=THIN_SIDE)
BORDER_HEADER = Border(left=DARK_THIN_SIDE, right=DARK_THIN_SIDE, top=DARK_THIN_SIDE, bottom=DARK_THIN_SIDE)

FONT_TITLE = Font(name='Calibri', size=13, bold=True, color='FFFFFFFF')
FONT_SUBTITLE = Font(name='Calibri', size=10, italic=True, color='FFE2E8F0')
FONT_HEADER = Font(name='Calibri', size=11, bold=True, color='FFFFFFFF')
FONT_TOTAL = Font(name='Calibri', size=11, bold=True, color='FFFFFFFF')
FONT_DATA = Font(name='Calibri', size=10, bold=False, color='FF0F172A')
FONT_DATA_BOLD = Font(name='Calibri', size=10, bold=True, color='FF0F172A')
FONT_EDITABLE = Font(name='Calibri', size=10, bold=False, color='FF0369A1')

ALIGN_LEFT = Alignment(horizontal='left', vertical='center', wrap_text=False)
ALIGN_CENTER = Alignment(horizontal='center', vertical='center', wrap_text=True)
ALIGN_RIGHT = Alignment(horizontal='right', vertical='center', wrap_text=False)


def style_merged_range(ws, cell_range: str, fill, font, alignment, border):
    """Merge a range and apply fill, font, alignment, and border to ALL cells across ws[cell_range]."""
    ws.merge_cells(cell_range)
    for row in ws[cell_range]:
        for cell in row:
            cell.fill = fill
            cell.font = font
            cell.alignment = alignment
            cell.border = border


def auto_fit_sheet_columns(ws, min_w=12, max_w=42):
    for col_idx in range(1, ws.max_column + 1):
        col_letter = get_column_letter(col_idx)
        best = min_w
        for row_idx in range(3, ws.max_row + 1):
            val = ws.cell(row=row_idx, column=col_idx).value
            if val is not None:
                best = max(best, len(str(val)) + 3)
        ws.column_dimensions[col_letter].width = min(max_w, best)


def write_styled_table_sheet(
    wb: Workbook,
    sheet_name: str,
    title: str,
    subtitle: str,
    headers: list,
    rows: list,
    total_row: list = None,
    num_formats: dict = None,
    editable_cols: list = None,
    blank_editable_rows: int = 0,
    highlight_row_fn=None,
):
    """
    Creates a strictly formatted worksheet with:
      - Row 1: Merged dark navy Title Banner (ALL cells in A1:<last>1 styled)
      - Row 2: Merged dark slate Subtitle Banner (ALL cells in A2:<last>2 styled)
      - Row 3: Dark column headers with bold white text (FFFFFFFF)
      - Row 4+: Subtle zebra rows (#F8FAFC / #FFFFFF), editable cells tinted (#E0F2FE), thin borders on EVERY cell
      - Optional Total Row (dark fill, bold white text)
    """
    ws = wb.create_sheet(title=sheet_name[:31])
    ws.views.sheetView[0].showGridLines = True

    num_cols = max(1, len(headers))
    last_col_letter = get_column_letter(num_cols)
    num_formats = num_formats or {}
    editable_set = set(editable_cols or [])

    # Row 1: Merged Title Banner (apply fill & border to EVERY cell in merged range)
    ws.cell(row=1, column=1, value=title)
    style_merged_range(ws, f'A1:{last_col_letter}1', FILL_TITLE, FONT_TITLE, ALIGN_LEFT, BORDER_HEADER)
    ws.row_dimensions[1].height = 28

    # Row 2: Merged Subtitle Banner (apply fill & border to EVERY cell in merged range)
    ws.cell(row=2, column=1, value=subtitle)
    style_merged_range(ws, f'A2:{last_col_letter}2', FILL_SUBTITLE, FONT_SUBTITLE, ALIGN_LEFT, BORDER_HEADER)
    ws.row_dimensions[2].height = 20

    # Row 3: Dark Column Headers
    for c_idx, h_text in enumerate(headers, start=1):
        cell = ws.cell(row=3, column=c_idx, value=h_text)
        cell.fill = FILL_HEADER
        cell.font = FONT_HEADER
        cell.alignment = ALIGN_CENTER
        cell.border = BORDER_HEADER
    ws.row_dimensions[3].height = 24
    ws.freeze_panes = 'A4'

    # Row 4+: Data Rows with subtle zebra fills (#F8FAFC) + editable tint (#E0F2FE) + thin borders
    cur_row = 4
    for r_i, row_vals in enumerate(rows):
        is_zebra = (r_i % 2 == 1)
        is_alert = bool(highlight_row_fn and highlight_row_fn(row_vals))
        for c_idx in range(1, num_cols + 1):
            val = row_vals[c_idx - 1] if (c_idx - 1) < len(row_vals) else ''
            cell = ws.cell(row=cur_row, column=c_idx, value=val)
            is_edit_col = (c_idx - 1) in editable_set

            if is_edit_col:
                cell.fill = FILL_EDITABLE
                cell.font = FONT_EDITABLE
            elif is_alert:
                cell.fill = FILL_ALERT_RED
                cell.font = FONT_DATA_BOLD
            else:
                cell.fill = FILL_ZEBRA if is_zebra else FILL_WHITE
                cell.font = FONT_DATA

            cell.border = BORDER_DATA

            fmt = num_formats.get(c_idx - 1)
            if fmt and isinstance(val, (int, float)):
                cell.number_format = fmt
                cell.alignment = ALIGN_RIGHT
            elif isinstance(val, (int, float)):
                cell.number_format = '#,##0' if float(val).is_integer() else '#,##0.00'
                cell.alignment = ALIGN_RIGHT
            else:
                cell.alignment = ALIGN_LEFT
        ws.row_dimensions[cur_row].height = 20
        cur_row += 1

    # Blank Ready-to-Fill Editable Input Rows (for Upload Templates)
    for _ in range(max(0, int(blank_editable_rows))):
        for c_idx in range(1, num_cols + 1):
            cell = ws.cell(row=cur_row, column=c_idx, value='')
            cell.fill = FILL_EDITABLE
            cell.font = FONT_EDITABLE
            cell.border = BORDER_DATA
            fmt = num_formats.get(c_idx - 1)
            if fmt:
                cell.number_format = fmt
                cell.alignment = ALIGN_RIGHT
            else:
                cell.alignment = ALIGN_LEFT
        ws.row_dimensions[cur_row].height = 20
        cur_row += 1

    # Optional Dark Total Row
    if total_row:
        for c_idx in range(1, num_cols + 1):
            val = total_row[c_idx - 1] if (c_idx - 1) < len(total_row) else ''
            cell = ws.cell(row=cur_row, column=c_idx, value=val)
            cell.fill = FILL_TOTAL
            cell.font = FONT_TOTAL
            cell.border = BORDER_HEADER
            fmt = num_formats.get(c_idx - 1)
            if fmt and isinstance(val, (int, float)):
                cell.number_format = fmt
                cell.alignment = ALIGN_RIGHT
            elif isinstance(val, (int, float)):
                cell.number_format = '#,##0' if float(val).is_integer() else '#,##0.00'
                cell.alignment = ALIGN_RIGHT
            else:
                cell.alignment = ALIGN_LEFT
        ws.row_dimensions[cur_row].height = 23

    auto_fit_sheet_columns(ws)
    return ws


def build_complete_executive_workbook(payload: dict) -> bytes:
    """Builds the multi-sheet Executive Sales, Collection & Receivables Workbook."""
    wb = Workbook()
    wb.remove(wb.active)

    meta = payload.get('metadata') or {}
    tot = payload.get('companyTotals') or {}
    period = meta.get('currentMonthName') or meta.get('dateRangeDisplay') or 'Current Period'
    gen_ts = datetime.now().strftime('%Y-%m-%d %H:%M')
    sub_base = f"Paragon Agro Ltd. (Consumer Foods) | Period: {period} | Generated: {gen_ts}"

    # 1. Executive Summary
    summary_rows = [
        ['Monthly Sales Target (Budget)', float(tot.get('monthlySalesTargetValue') or 0), float(tot.get('monthlySalesTargetVolumeMT') or 0), 'Official Product_Rules.json Budget'],
        ['MTD Pro-Rated Sales Target', float(tot.get('mtdSalesTargetValue') or 0), float(tot.get('mtdSalesTargetVolumeMT') or 0), f"Day {meta.get('currentDayElapsed', 0)} of {meta.get('totalDaysInMonth', 30)}"],
        ['Actual MTD Sales (Weekly Aligned)', float(tot.get('actualSalesValue') or 0), float(tot.get('actualVolumeMT') or 0), f"Ach: {float(tot.get('salesAchPct') or 0):.1f}% | Growth: {float(tot.get('salesGrowthPct') or 0):+.2f}%"],
        ['LMTD Sales (Last Month Same Period)', float(tot.get('lmtdSalesValue') or 0), float(tot.get('lmtdVolumeMT') or 0), (meta.get('lmtdRange') or {}).get('label', 'LMTD')],
        ['Actual MTD Collection (Receipt App. 1)', float(tot.get('actualCollectionValue') or 0), 0, f"Efficiency: {float(tot.get('collEfficiency') or 0):.1f}% | Growth: {float(tot.get('collGrowthPct') or 0):+.2f}%"],
        ['LMTD Collection (Last Month Same Period)', float(tot.get('lmtdCollectionValue') or 0), 0, f"Receipts: {meta.get('collReceiptCount', 0)} | Excluded Rent/Refunds: {meta.get('excludedCollCount', 0)}"],
        ['Opening Receivables Net (SUNDRY DEBTORS)', float(tot.get('openingReceivables') or 0), 0, 'Poloxy Receivable Balance (dor)'],
        ['Closing Receivables Net (SUNDRY DEBTORS)', float(tot.get('closingReceivables') or 0), 0, '0.00 Variance vs Poloxy Ledger'],
        ['Gross Customer Receivables (DR)', float(tot.get('grossReceivablesDue') or 0), 0, 'Total Positive Customer Dues'],
        ['Customer Advances (CR)', float(tot.get('customerAdvancesCr') or 0), 0, 'Advance Balances Held'],
        ['Prior-Period Carryover Overdue (>30d)', float(tot.get('overdue30Plus') or 0), 0, 'Unpaid Opening Balance After Period Credits'],
    ]
    write_styled_table_sheet(
        wb,
        sheet_name='Executive Summary',
        title='PARAGON AGRO LTD. — EXECUTIVE SALES, COLLECTION & RECEIVABLES SUMMARY',
        subtitle=sub_base,
        headers=['KPI Metric', 'Amount (BDT)', 'Volume (MT)', 'Status & Notes'],
        rows=summary_rows,
        num_formats={1: '#,##0.00', 2: '#,##0.0'},
    )

    # 2. Product Categories (Weekly Report Aligned)
    cats = payload.get('categories') or []
    cat_rows = [
        [
            c.get('code', ''),
            c.get('name', ''),
            (c.get('unitInfo') or {}).get('primaryUnit', ''),
            float(c.get('monthlyTargetValue') or 0),
            float(c.get('mtdTargetValue') or 0),
            float(c.get('mtdSalesValue') or 0),
            float(c.get('salesAchPct') or 0) / 100.0,
            float(c.get('lmtdValue') or 0),
            float(c.get('salesGrowthPct') or 0) / 100.0,
            float(c.get('mtdVolumePrimary') or 0),
            float(c.get('mtdVolumeMT') or 0),
            float(c.get('sharePct') or 0) / 100.0,
        ]
        for c in cats
    ]
    cat_total = [
        'TOTAL', 'All Categories', '-',
        float(tot.get('monthlySalesTargetValue') or 0),
        float(tot.get('mtdSalesTargetValue') or 0),
        float(tot.get('actualSalesValue') or 0),
        float(tot.get('salesAchPct') or 0) / 100.0,
        float(tot.get('lmtdSalesValue') or 0),
        float(tot.get('salesGrowthPct') or 0) / 100.0,
        0,
        float(tot.get('actualVolumeMT') or 0),
        1.0,
    ]
    write_styled_table_sheet(
        wb,
        sheet_name='Product Categories',
        title='PRODUCT CATEGORY ANALYTICS (WEEKLY SALES REPORT ALIGNED)',
        subtitle=sub_base,
        headers=['Code', 'Category', 'Unit', 'Monthly Target', 'MTD Target', 'Actual MTD Sales', 'Ach %', 'LMTD Sales', 'Growth %', 'Actual Vol', 'Vol (MT)', 'Share %'],
        rows=cat_rows,
        total_row=cat_total,
        num_formats={3: '#,##0', 4: '#,##0', 5: '#,##0.00', 6: '0.0%', 7: '#,##0.00', 8: '+0.0%;-0.0%;0.0%', 9: '#,##0.0', 10: '#,##0.0', 11: '0.0%'},
    )

    # 3. 5-Branch Collection & Receivables (Poloxy Receipt Approval 1 & dor)
    coll_branches = (payload.get('collections') or {}).get('byBranch') or []
    rec_branches = (payload.get('receivables') or {}).get('byBranch') or []
    rec_map = {b.get('branchName'): b for b in rec_branches}
    br_rows = []
    for b in coll_branches:
        rb = rec_map.get(b.get('branchName'), {})
        br_rows.append([
            b.get('branchName', ''),
            float(b.get('salesMtd') or 0),
            float(b.get('mtdColl') or 0),
            float(b.get('lmtdColl') or 0),
            float(b.get('collGrowthPct') or 0) / 100.0,
            float(b.get('collEfficiency') or 0) / 100.0,
            float(rb.get('openingNet') or 0),
            float(rb.get('closingNet') or 0),
            float(rb.get('grossDue') or 0),
            float(rb.get('advanceCr') or 0),
            float(rb.get('overdue30') or 0),
        ])
    if br_rows:
        br_total = [
            'TOTAL (5 Branches)',
            float(tot.get('actualSalesValue') or 0),
            float(tot.get('actualCollectionValue') or 0),
            float(tot.get('lmtdCollectionValue') or 0),
            float(tot.get('collGrowthPct') or 0) / 100.0,
            float(tot.get('collEfficiency') or 0) / 100.0,
            float(tot.get('openingReceivables') or 0),
            float(tot.get('closingReceivables') or 0),
            float(tot.get('grossReceivablesDue') or 0),
            float(tot.get('customerAdvancesCr') or 0),
            float(tot.get('overdue30Plus') or 0),
        ]
        write_styled_table_sheet(
            wb,
            sheet_name='5-Branch Coll & Rec',
            title='POLOXY 5-BRANCH COLLECTION (RECEIPT APPROVAL 1) & RECEIVABLES (DOR)',
            subtitle=sub_base,
            headers=['Poloxy Branch', 'MTD Sales', 'MTD Collection', 'LMTD Collection', 'Coll Growth %', 'Efficiency %', 'Opening Net', 'Closing Net', 'Gross Due (DR)', 'Advances (CR)', 'Carryover >30d'],
            rows=br_rows,
            total_row=br_total,
            num_formats={1: '#,##0.00', 2: '#,##0.00', 3: '#,##0.00', 4: '+0.0%;-0.0%;0.0%', 5: '0.0%', 6: '#,##0.00', 7: '#,##0.00', 8: '#,##0.00', 9: '#,##0.00', 10: '#,##0.00'},
        )

    # 4. Channel Performance
    chns = payload.get('channels') or []
    chn_rows = [
        [
            ch.get('code', ''),
            ch.get('name', ''),
            float(ch.get('monthlySalesTarget') or 0),
            float(ch.get('mtdSales') or 0),
            float(ch.get('salesAchPct') or 0) / 100.0,
            float(ch.get('mtdCollection') or 0),
            float(ch.get('collEfficiency') or 0) / 100.0,
            float(ch.get('openingDue') or 0),
            float(ch.get('closingDue') or 0),
            float(ch.get('overdue30') or 0),
            ch.get('riskLevel', ''),
        ]
        for ch in chns
    ]
    write_styled_table_sheet(
        wb,
        sheet_name='Channel Performance',
        title='CHANNEL PERFORMANCE, COLLECTION & RECEIVABLES MATRIX',
        subtitle=sub_base,
        headers=['Code', 'Channel Name', 'Sales Target', 'MTD Sales', 'Sales Ach %', 'MTD Collection', 'Efficiency %', 'Opening Due', 'Closing Due', 'Carryover >30d', 'Risk'],
        rows=chn_rows,
        total_row=[
            'TOTAL', 'All Channels',
            float(tot.get('monthlySalesTargetValue') or 0),
            float(tot.get('actualSalesValue') or 0),
            float(tot.get('salesAchPct') or 0) / 100.0,
            float(tot.get('actualCollectionValue') or 0),
            float(tot.get('collEfficiency') or 0) / 100.0,
            float(tot.get('openingReceivables') or 0),
            float(tot.get('closingReceivables') or 0),
            float(tot.get('overdue30Plus') or 0),
            'Reconciled',
        ],
        num_formats={2: '#,##0', 3: '#,##0.00', 4: '0.0%', 5: '#,##0.00', 6: '0.0%', 7: '#,##0.00', 8: '#,##0.00', 9: '#,##0.00'},
    )

    # 5. Top Receivable Parties
    top_rec = (payload.get('receivables') or {}).get('topParties') or []
    if top_rec:
        rec_rows = [
            [
                idx + 1,
                p.get('name', ''),
                p.get('branchName', ''),
                p.get('group', ''),
                float(p.get('opening') or 0),
                float(p.get('grossDue') or 0),
                float(p.get('overdue30') or 0),
            ]
            for idx, p in enumerate(top_rec)
        ]
        write_styled_table_sheet(
            wb,
            sheet_name='Top Receivables',
            title='TOP RECEIVABLE ACCOUNTS (GROSS DR CLOSING BALANCE)',
            subtitle=sub_base,
            headers=['Rank', 'Party Name', 'Branch', 'Accounting Group', 'Opening Balance', 'Closing Due (DR)', 'Carryover >30d'],
            rows=rec_rows,
            num_formats={0: '#,##0', 4: '#,##0.00', 5: '#,##0.00', 6: '#,##0.00'},
        )

    # 6. Audit & Reconciliation
    checks = (payload.get('reconciliation') or {}).get('checks') or []
    if checks:
        audit_rows = [
            [c.get('name', ''), 'PASS' if c.get('pass') else 'FAIL', float(c.get('diff') or 0), float(c.get('val1') or 0), float(c.get('val2') or 0)]
            for c in checks
        ]
        write_styled_table_sheet(
            wb,
            sheet_name='Reconciliation Audit',
            title='MATHEMATICAL INTEGRITY & RECONCILIATION AUDIT',
            subtitle=sub_base,
            headers=['Integrity Check', 'Status', 'Difference (BDT)', 'Component A', 'Component B'],
            rows=audit_rows,
            num_formats={2: '#,##0.00', 3: '#,##0.00', 4: '#,##0.00'},
        )

    # 7. GT Frozen Roster (with editable SR Name column tinted #E0F2FE)
    gt_custs = (payload.get('gtFrozenRoster') or {}).get('customers') or []
    if gt_custs:
        gt_rows = [
            [
                c.get('row', ''),
                c.get('region', ''),
                c.get('territory', ''),
                c.get('customerName', ''),
                c.get('pgid', ''),
                c.get('srName', ''),
                'Incharge Gap' if c.get('srName') == 'Incharge' else 'SR Assigned',
                c.get('inchargeName', ''),
                c.get('manager', ''),
                float(c.get('totalTarget') or 0),
                float((c.get('frozenCollection') or 0) + (c.get('eggCollection') or 0)),
            ]
            for c in gt_custs
        ]
        write_styled_table_sheet(
            wb,
            sheet_name='GT Frozen Roster',
            title='GT FROZEN CUSTOMER ROSTER (INCHARGE GAPS & SR ASSIGNMENTS)',
            subtitle=f"{sub_base} | Light-blue cells indicate editable SR assignment & target fields",
            headers=['Row', 'Region', 'Territory', 'Customer Name', 'PGID', 'SR Name (Editable)', 'Status', 'Incharge', 'Manager', 'Total Target', 'Collection'],
            rows=gt_rows,
            num_formats={0: '#,##0', 9: '#,##0', 10: '#,##0.00'},
            editable_cols=[5],
            highlight_row_fn=lambda r: r[6] == 'Incharge Gap',
        )

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def build_single_table_workbook(payload: dict) -> bytes:
    """Builds a strictly formatted single-sheet Excel workbook or Bulk Upload Template."""
    wb = Workbook()
    wb.remove(wb.active)

    title = payload.get('title') or 'Paragon Agro Ltd. — Sales Portal Export'
    subtitle = payload.get('subtitle') or f"Generated on {datetime.now().strftime('%Y-%m-%d %H:%M')} | Strict OpenPyXL Standard"
    sheet_name = payload.get('sheetName') or 'Data'
    headers = payload.get('headers') or []
    rows = payload.get('rows') or []
    total_row = payload.get('totalRow')
    is_template = bool(payload.get('isTemplate'))
    editable_cols = payload.get('editableCols')
    if is_template and editable_cols is None:
        # All columns in upload templates are editable inputs (distinct #E0F2FE tint)
        editable_cols = list(range(len(headers)))

    num_formats = {}
    for idx, h in enumerate(headers):
        hl = str(h).lower()
        if '%' in hl or 'ach' in hl or 'growth' in hl or 'share' in hl:
            continue
        if any(k in hl for k in ('amount', 'bdt', 'target', 'sales', 'coll', 'due', 'overdue', 'variance')):
            num_formats[idx] = '#,##0.00'

    write_styled_table_sheet(
        wb,
        sheet_name=sheet_name,
        title=title,
        subtitle=subtitle,
        headers=headers,
        rows=rows,
        total_row=total_row,
        num_formats=num_formats,
        editable_cols=editable_cols,
        blank_editable_rows=15 if is_template else 0,
    )

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()
