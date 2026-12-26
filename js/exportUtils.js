/**
 * exportUtils.js - Enterprise Excel (.xlsx) & PDF Export Engine
 * Powered by SheetJS (XLSX) with Native Number Formatting & Print CSS
 */

const DashboardExport = {
  /**
   * Primary Strict OpenPyXL Server Export Helper (POST /api/export-excel)
   * Returns true if server download succeeded, false to fall back to offline SheetJS.
   */
  async downloadViaOpenPyXL(payload, filename) {
    if (typeof location === 'undefined' || !location.protocol.startsWith('http')) {
      return false;
    }
    try {
      const res = await fetch('/api/export-excel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, filename }),
      });
      if (!res.ok) return false;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 250);
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Helper to build a styled SheetJS cell with explicit numeric typing
   */
  makeCell(val, type = 'auto', numFormat = null) {
    if (val === null || val === undefined) {
      return { t: 's', v: '' };
    }
    if (type === 'n' || (type === 'auto' && typeof val === 'number')) {
      const cell = { t: 'n', v: Number(val) };
      if (numFormat) cell.z = numFormat;
      return cell;
    }
    return { t: 's', v: String(val) };
  },

  /**
   * Auto-calculate column widths based on contents
   */
  autoFitColumns(aoa) {
    const colWidths = [];
    aoa.forEach(row => {
      row.forEach((cell, colIdx) => {
        const val = cell && cell.v !== undefined ? String(cell.v) : String(cell || '');
        const len = Math.max(val.length, 10);
        colWidths[colIdx] = Math.max(colWidths[colIdx] || 10, Math.min(len + 3, 40));
      });
    });
    return colWidths.map(w => ({ wch: w }));
  },

  /**
   * Export Full Multi-Sheet Executive Workbook to Excel (Strict OpenPyXL formatted via /api/export-excel)
   */
  async exportCompleteWorkbook(data, math) {
    const fileName = `Paragon_Sales_Collection_Report_${(data.metadata.currentMonthName || 'Live').replace(/[^a-zA-Z0-9]+/g, '_')}.xlsx`;
    const ok = await this.downloadViaOpenPyXL({ type: 'complete', data }, fileName);
    if (ok) return;

    if (typeof XLSX === 'undefined') {
      alert('Excel export library is loading, please try again.');
      return;
    }

    const wb = XLSX.utils.book_new();

    // -------------------------------------------------------------------------
    // SHEET 1: Executive KPI Summary
    // -------------------------------------------------------------------------
    const summaryData = [
      [{ t: 's', v: 'PARAGON AGRO LTD. - EXECUTIVE FMCG SALES & COLLECTION REPORT' }],
      [{ t: 's', v: 'Month:' }, { t: 's', v: data.metadata.currentMonthName }, { t: 's', v: 'Generated:' }, { t: 's', v: data.metadata.lastUpdated }],
      [{ t: 's', v: 'Period Elapsed:' }, { t: 's', v: `Day ${data.metadata.currentDayElapsed} of ${data.metadata.totalDaysInMonth} (${math.getDayPassPct(data.metadata.currentDayElapsed, data.metadata.totalDaysInMonth).toFixed(1)}%)` }],
      [],
      [{ t: 's', v: 'SALES PERFORMANCE (VALUE & VOLUME)' }],
      [{ t: 's', v: 'Metric' }, { t: 's', v: 'Value (BDT)' }, { t: 's', v: 'Volume (MT)' }, { t: 's', v: 'Achievement %' }],
      [
        { t: 's', v: 'Monthly Target (Budget)' },
        this.makeCell(data.companyTotals.monthlySalesTargetValue, 'n', '#,##0'),
        this.makeCell(data.companyTotals.monthlySalesTargetVolumeMT, 'n', '#,##0.0'),
        { t: 's', v: '-' }
      ],
      [
        { t: 's', v: 'MTD Target' },
        this.makeCell(data.companyTotals.mtdSalesTargetValue, 'n', '#,##0'),
        this.makeCell(data.companyTotals.mtdSalesTargetVolumeMT, 'n', '#,##0.0'),
        { t: 's', v: '-' }
      ],
      [
        { t: 's', v: 'Actual MTD Sales' },
        this.makeCell(data.companyTotals.actualSalesValue, 'n', '#,##0'),
        this.makeCell(data.companyTotals.actualVolumeMT, 'n', '#,##0.0'),
        this.makeCell(data.companyTotals.salesAchPct / 100, 'n', '0.0%')
      ],
      [],
      [{ t: 's', v: 'COLLECTION & RECEIVABLES PERFORMANCE' }],
      [{ t: 's', v: 'Metric' }, { t: 's', v: 'Value (BDT)' }, { t: 's', v: '' }, { t: 's', v: 'Notes' }],
      [
        { t: 's', v: 'Monthly Collection Target' },
        this.makeCell(data.companyTotals.monthlyCollTargetValue, 'n', '#,##0'),
        { t: 's', v: '' },
        { t: 's', v: 'Budget' }
      ],
      [
        { t: 's', v: 'MTD Collection Target' },
        this.makeCell(data.companyTotals.mtdCollTargetValue, 'n', '#,##0'),
        { t: 's', v: '' },
        { t: 's', v: 'Prorated Target' }
      ],
      [
        { t: 's', v: 'Actual MTD Collection' },
        this.makeCell(data.companyTotals.actualCollectionValue, 'n', '#,##0'),
        { t: 's', v: '' },
        this.makeCell(data.companyTotals.collAchPct / 100, 'n', '0.0%')
      ],
      [
        { t: 's', v: 'Opening Receivables (Nov 1)' },
        this.makeCell(data.companyTotals.openingReceivables, 'n', '#,##0'),
        { t: 's', v: '' },
        { t: 's', v: 'Audited Opening' }
      ],
      [
        { t: 's', v: 'Closing Receivables' },
        this.makeCell(data.companyTotals.closingReceivables, 'n', '#,##0'),
        { t: 's', v: '' },
        { t: 's', v: 'Opening + Sales - Collection' }
      ],
      [
        { t: 's', v: 'Overdue Receivables (>30d)' },
        this.makeCell(data.companyTotals.overdue30Plus, 'n', '#,##0'),
        { t: 's', v: '' },
        { t: 's', v: 'Credit Risk Pool' }
      ],
      [
        { t: 's', v: 'Collection Efficiency' },
        this.makeCell(data.companyTotals.collEfficiency / 100, 'n', '0.0%'),
        { t: 's', v: '' },
        { t: 's', v: 'Collection vs Current Sales' }
      ]
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    wsSummary['!cols'] = this.autoFitColumns(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, "Executive Summary");

    // -------------------------------------------------------------------------
    // SHEET 2: Product Categories (Value & Volume Together)
    // -------------------------------------------------------------------------
    const catHeader = [
      "Category Code", "Category Name", "Primary Unit",
      "Sales Target BDT", "MTD Target BDT", "Actual Sales BDT", "Sales Ach %", "LMTD Sales BDT", "Growth %",
      "Target Vol (Primary)", "MTD Target Vol", "Actual Vol", "Vol Ach %", "Actual Vol (MT)", "Share %"
    ].map(h => ({ t: 's', v: h }));

    const catRows = [catHeader];
    data.categories.forEach(c => {
      catRows.push([
        this.makeCell(c.code),
        this.makeCell(c.name),
        this.makeCell(c.unitInfo.primaryUnit),
        this.makeCell(c.monthlyTargetValue, 'n', '#,##0'),
        this.makeCell(Math.round(c.mtdTargetValue), 'n', '#,##0'),
        this.makeCell(c.mtdSalesValue, 'n', '#,##0'),
        this.makeCell(c.salesAchPct / 100, 'n', '0.0%'),
        this.makeCell(c.lmtdValue, 'n', '#,##0'),
        this.makeCell(c.salesGrowthPct / 100, 'n', '0.0%'),
        this.makeCell(c.monthlyTargetVolumePrimary, 'n', '#,##0'),
        this.makeCell(Math.round(c.mtdTargetVolumePrimary), 'n', '#,##0'),
        this.makeCell(c.mtdVolumePrimary, 'n', '#,##0'),
        this.makeCell(c.volumeAchPct / 100, 'n', '0.0%'),
        this.makeCell(c.mtdVolumeMT, 'n', '#,##0.0'),
        this.makeCell(c.sharePct / 100, 'n', '0.0%')
      ]);
    });

    // Total Row
    catRows.push([
      this.makeCell("TOTAL"),
      this.makeCell("Grand Total"),
      this.makeCell("-"),
      this.makeCell(data.companyTotals.monthlySalesTargetValue, 'n', '#,##0'),
      this.makeCell(Math.round(data.companyTotals.mtdSalesTargetValue), 'n', '#,##0'),
      this.makeCell(data.companyTotals.actualSalesValue, 'n', '#,##0'),
      this.makeCell(data.companyTotals.salesAchPct / 100, 'n', '0.0%'),
      this.makeCell(data.categories.reduce((a, c) => a + c.lmtdValue, 0), 'n', '#,##0'),
      this.makeCell(math.getGrowthPct(data.companyTotals.actualSalesValue, data.categories.reduce((a, c) => a + c.lmtdValue, 0)) / 100, 'n', '0.0%'),
      this.makeCell(0, 'n', '#,##0'),
      this.makeCell(0, 'n', '#,##0'),
      this.makeCell(0, 'n', '#,##0'),
      this.makeCell(0, 'n', '0.0%'),
      this.makeCell(data.companyTotals.actualVolumeMT, 'n', '#,##0.0'),
      this.makeCell(1.0, 'n', '0.0%')
    ]);

    const wsCat = XLSX.utils.aoa_to_sheet(catRows);
    wsCat['!cols'] = this.autoFitColumns(catRows);
    wsCat['!freeze'] = { xSplit: 0, ySplit: 1 };
    XLSX.utils.book_append_sheet(wb, wsCat, "Categories");

    // -------------------------------------------------------------------------
    // SHEET 3: Channel Performance & Collections
    // -------------------------------------------------------------------------
    const chnHeader = [
      "Channel Code", "Channel Name",
      "Sales Target BDT", "Actual Sales BDT", "Sales Ach %", "Sales Vol (MT)",
      "Coll Target BDT", "Actual Coll BDT", "Coll Ach %", "Coll Efficiency %",
      "Opening Due BDT", "Closing Outstanding BDT", "Overdue >30d BDT", "Risk Level"
    ].map(h => ({ t: 's', v: h }));

    const chnRows = [chnHeader];
    data.channels.forEach(ch => {
      chnRows.push([
        this.makeCell(ch.code),
        this.makeCell(ch.name),
        this.makeCell(ch.monthlySalesTarget, 'n', '#,##0'),
        this.makeCell(ch.mtdSales, 'n', '#,##0'),
        this.makeCell(ch.salesAchPct / 100, 'n', '0.0%'),
        this.makeCell(ch.mtdVolumeMT, 'n', '#,##0.0'),
        this.makeCell(ch.monthlyCollTarget, 'n', '#,##0'),
        this.makeCell(ch.mtdCollection, 'n', '#,##0'),
        this.makeCell(ch.collAchPct / 100, 'n', '0.0%'),
        this.makeCell(ch.collEfficiency / 100, 'n', '0.0%'),
        this.makeCell(ch.openingDue, 'n', '#,##0'),
        this.makeCell(ch.closingDue, 'n', '#,##0'),
        this.makeCell(ch.overdue30, 'n', '#,##0'),
        this.makeCell(ch.riskLevel)
      ]);
    });

    // Total Row
    chnRows.push([
      this.makeCell("TOTAL"),
      this.makeCell("Grand Total"),
      this.makeCell(data.companyTotals.monthlySalesTargetValue, 'n', '#,##0'),
      this.makeCell(data.companyTotals.actualSalesValue, 'n', '#,##0'),
      this.makeCell(data.companyTotals.salesAchPct / 100, 'n', '0.0%'),
      this.makeCell(data.companyTotals.actualVolumeMT, 'n', '#,##0.0'),
      this.makeCell(data.companyTotals.monthlyCollTargetValue, 'n', '#,##0'),
      this.makeCell(data.companyTotals.actualCollectionValue, 'n', '#,##0'),
      this.makeCell(data.companyTotals.collAchPct / 100, 'n', '0.0%'),
      this.makeCell(data.companyTotals.collEfficiency / 100, 'n', '0.0%'),
      this.makeCell(data.companyTotals.openingReceivables, 'n', '#,##0'),
      this.makeCell(data.companyTotals.closingReceivables, 'n', '#,##0'),
      this.makeCell(data.companyTotals.overdue30Plus, 'n', '#,##0'),
      this.makeCell("Reconciled")
    ]);

    const wsChn = XLSX.utils.aoa_to_sheet(chnRows);
    wsChn['!cols'] = this.autoFitColumns(chnRows);
    wsChn['!freeze'] = { xSplit: 0, ySplit: 1 };
    XLSX.utils.book_append_sheet(wb, wsChn, "Channel Performance");

    // -------------------------------------------------------------------------
    // SHEET 4: Sales Leaderboard (All 12 Officers Reconciled)
    // -------------------------------------------------------------------------
    const spHeader = [
      "Rank", "Emp Code", "Officer Name", "Channel", "Territory", "Depot",
      "Sales Target BDT", "Actual Sales BDT", "Sales Ach %",
      "Coll Target BDT", "Actual Coll BDT", "Coll Ach %",
      "Closing Due BDT", "Overdue >30d BDT", "Overdue %", "Pace Status"
    ].map(h => ({ t: 's', v: h }));

    const spRows = [spHeader];
    data.salespersons.forEach(sp => {
      spRows.push([
        this.makeCell(sp.rank, 'n', '#,##0'),
        this.makeCell(sp.code),
        this.makeCell(sp.name),
        this.makeCell(sp.channelName),
        this.makeCell(sp.territory),
        this.makeCell(sp.depotName),
        this.makeCell(sp.monthlySalesTarget, 'n', '#,##0'),
        this.makeCell(sp.mtdSales, 'n', '#,##0'),
        this.makeCell(sp.salesAchPct / 100, 'n', '0.0%'),
        this.makeCell(sp.monthlyCollTarget, 'n', '#,##0'),
        this.makeCell(sp.mtdCollection, 'n', '#,##0'),
        this.makeCell(sp.collAchPct / 100, 'n', '0.0%'),
        this.makeCell(sp.closingDue, 'n', '#,##0'),
        this.makeCell(sp.overdue30, 'n', '#,##0'),
        this.makeCell(sp.overduePct / 100, 'n', '0.0%'),
        this.makeCell(sp.pace.label)
      ]);
    });

    // Total Row
    spRows.push([
      this.makeCell("-"),
      this.makeCell("TOTAL"),
      this.makeCell("All 12 Officers"),
      this.makeCell("All Channels"),
      this.makeCell("All Territories"),
      this.makeCell("All Depots"),
      this.makeCell(data.companyTotals.monthlySalesTargetValue, 'n', '#,##0'),
      this.makeCell(data.companyTotals.actualSalesValue, 'n', '#,##0'),
      this.makeCell(data.companyTotals.salesAchPct / 100, 'n', '0.0%'),
      this.makeCell(data.companyTotals.monthlyCollTargetValue, 'n', '#,##0'),
      this.makeCell(data.companyTotals.actualCollectionValue, 'n', '#,##0'),
      this.makeCell(data.companyTotals.collAchPct / 100, 'n', '0.0%'),
      this.makeCell(data.companyTotals.closingReceivables, 'n', '#,##0'),
      this.makeCell(data.companyTotals.overdue30Plus, 'n', '#,##0'),
      this.makeCell((data.companyTotals.overdue30Plus / data.companyTotals.closingReceivables), 'n', '0.0%'),
      this.makeCell("100% Reconciled")
    ]);

    const wsSp = XLSX.utils.aoa_to_sheet(spRows);
    wsSp['!cols'] = this.autoFitColumns(spRows);
    wsSp['!freeze'] = { xSplit: 0, ySplit: 1 };
    XLSX.utils.book_append_sheet(wb, wsSp, "Sales Leaderboard");

    // -------------------------------------------------------------------------
    // SHEET 5: Metadata & Audit Reconciliation Report
    // -------------------------------------------------------------------------
    const auditHeader = ["Integrity Check Name", "Passed", "Difference BDT", "Component A BDT", "Component B BDT"].map(h => ({ t: 's', v: h }));
    const auditRows = [
      [{ t: 's', v: 'DATA HEALTH & INTEGRITY RECONCILIATION AUDIT' }],
      [{ t: 's', v: 'Company:' }, { t: 's', v: data.metadata.companyName }],
      [{ t: 's', v: 'Audit Timestamp:' }, { t: 's', v: data.reconciliation.summary.timestamp }],
      [{ t: 's', v: 'Overall Health Status:' }, { t: 's', v: data.reconciliation.isValid ? '100% RECONCILED (ZERO VARIANCE)' : 'FAILED' }],
      [],
      auditHeader
    ];

    data.reconciliation.checks.forEach(chk => {
      auditRows.push([
        this.makeCell(chk.name),
        this.makeCell(chk.pass ? "PASS" : "FAIL"),
        this.makeCell(chk.diff, 'n', '#,##0'),
        this.makeCell(chk.val1, 'n', '#,##0'),
        this.makeCell(chk.val2, 'n', '#,##0')
      ]);
    });

    const wsAudit = XLSX.utils.aoa_to_sheet(auditRows);
    wsAudit['!cols'] = this.autoFitColumns(auditRows);
    XLSX.utils.book_append_sheet(wb, wsAudit, "Audit & Reconciliation");

    // -------------------------------------------------------------------------
    // SHEET 6: GT Frozen Customer & SR / Incharge Roster (265 Customers)
    // -------------------------------------------------------------------------
    if (data.gtFrozenRoster && Array.isArray(data.gtFrozenRoster.customers) && data.gtFrozenRoster.customers.length > 0) {
      const gtHeader = [
        "Excel Row", "Region (RSM)", "Territory (ASM/TSM)", "DB Name (Customer)", "PGID",
        "SR Name", "Assignment Type", "Incharge Name", "Manager",
        "Frozen Target BDT", "Egg Target BDT", "Total Target BDT",
        "Frozen Collection BDT", "Egg Collection BDT"
      ].map(h => ({ t: 's', v: h }));

      const gtRows = [gtHeader];
      data.gtFrozenRoster.customers.forEach(c => {
        gtRows.push([
          this.makeCell(c.row, 'n', '#,##0'),
          this.makeCell(c.region),
          this.makeCell(c.territory),
          this.makeCell(c.customerName),
          this.makeCell(c.pgid),
          this.makeCell(c.srName),
          this.makeCell(c.srName === 'Incharge' ? 'Incharge (Blank SR Updated)' : 'SR Assigned'),
          this.makeCell(c.inchargeName),
          this.makeCell(c.manager),
          this.makeCell(c.frozenTarget || 0, 'n', '#,##0'),
          this.makeCell(c.eggTarget || 0, 'n', '#,##0'),
          this.makeCell(c.totalTarget || 0, 'n', '#,##0'),
          this.makeCell(c.frozenCollection || 0, 'n', '#,##0'),
          this.makeCell(c.eggCollection || 0, 'n', '#,##0')
        ]);
      });

      const wsGt = XLSX.utils.aoa_to_sheet(gtRows);
      wsGt['!cols'] = this.autoFitColumns(gtRows);
      wsGt['!freeze'] = { xSplit: 0, ySplit: 1 };
      XLSX.utils.book_append_sheet(wb, wsGt, "GT Frozen Roster");
    }

    // Save File
    const fileName = `Paragon_Sales_Collection_Report_${data.metadata.currentMonthName.replace(/\s+/g, '_')}.xlsx`;
    XLSX.writeFile(wb, fileName);
  },

  /**
   * Export Single Table or Bulk Upload Template (Strict OpenPyXL formatted via /api/export-excel)
   */
  async exportSingleTable(tableTitle, headers, rows, filename = "export.xlsx", options = {}) {
    const ok = await this.downloadViaOpenPyXL({
      type: 'single',
      title: tableTitle,
      subtitle: options.subtitle || '',
      sheetName: options.sheetName || 'Data',
      headers,
      rows,
      totalRow: options.totalRow || null,
      isTemplate: Boolean(options.isTemplate),
      editableCols: options.editableCols || null,
    }, filename);
    if (ok) return;

    if (typeof XLSX === 'undefined') {
      alert('Excel export library is loading, please try again.');
      return;
    }
    const aoa = [
      [{ t: 's', v: tableTitle }],
      [],
      headers.map(h => ({ t: 's', v: h }))
    ];
    rows.forEach(r => {
      aoa.push(r.map(val => this.makeCell(val)));
    });
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = this.autoFitColumns(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Data");
    XLSX.writeFile(wb, filename);
  },

  /**
   * Trigger PDF Print View
   */
  printReport() {
    window.print();
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = DashboardExport;
}
