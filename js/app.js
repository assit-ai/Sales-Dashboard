/**
 * app.js - Enterprise Sales & Collection Analytics Dashboard Application
 * State Management, Interactive Views, Reactive Charts, Slide-Over Drawers, and Audit Modals
 */

const DashboardApp = {
  // Global Application State
  state: {
    activeTab: 'overview',
    unit: 'value',             // 'value' (BDT) | 'volume' (MT)
    notation: 'lakh_crore',     // 'lakh_crore' | 'international'
    theme: 'dark',
    selectedDepot: 'all',
    simulatedDay: 1,
    totalWorkingDays: 26,
    todayDateKey: '',
    isManualDayOverride: false,
    showDemoControls: false,
    comparisonMode: 'lmtd_same_period', // 'lmtd_same_period' | 'prev_full_month' | 'custom'
    compareFrom: '',
    compareTo: '',
    spSearch: '',
    spChannel: 'all',
    activeDrawerData: null,
    previousFocusElement: null
  },

  /**
   * Format YYYY-MM-DD to human readable DD Mon YYYY
   */
  formatIsoToDisplay(isoStr) {
    if (!isoStr || !/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return isoStr || '-';
    const [y, m, d] = isoStr.split('-').map(Number);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${String(d).padStart(2, '0')} ${months[(m - 1) % 12]} ${y}`;
  },

  /**
   * Compute explicit Present Month MTD window vs Last Month Comparison window
   * and proportional scale factor when custom comparison dates are chosen.
   */
  getComparisonDateWindows(now = new Date()) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const liveP = (typeof DASHBOARD_MOCK !== 'undefined' && DASHBOARD_MOCK.metadata?.presentRange) ? DASHBOARD_MOCK.metadata.presentRange : null;
    const liveL = (typeof DASHBOARD_MOCK !== 'undefined' && DASHBOARD_MOCK.metadata?.lmtdRange) ? DASHBOARD_MOCK.metadata.lmtdRange : null;

    const year = now.getFullYear();
    const month = now.getMonth();
    const todayDate = now.getDate();

    const presentStartIso = liveP?.startIso || `${year}-${String(month + 1).padStart(2, '0')}-01`;
    const presentEndIso = liveP?.endIso || `${year}-${String(month + 1).padStart(2, '0')}-${String(todayDate).padStart(2, '0')}`;
    const presentShort = liveP?.label || `01 ${months[month]} – ${String(todayDate).padStart(2, '0')} ${months[month]} ${year}`;
    const presentCompact = `${presentStartIso.slice(8, 10)} ${months[Number(presentStartIso.slice(5, 7)) - 1]}–${presentEndIso.slice(8, 10)} ${months[Number(presentEndIso.slice(5, 7)) - 1]}`;

    // Previous month calculations (anchored to synced present range so it matches Weekly Sales Report 100%)
    const pStartDt = new Date(presentStartIso + 'T00:00:00');
    const pEndDt = new Date(presentEndIso + 'T00:00:00');
    const prevMonthDate = new Date(pStartDt.getFullYear(), pStartDt.getMonth() - 1, 1);
    const prevYear = prevMonthDate.getFullYear();
    const prevMonth = prevMonthDate.getMonth();
    const prevMonthDays = new Date(prevYear, prevMonth + 1, 0).getDate();
    const prevSameDay = Math.min(pEndDt.getDate(), prevMonthDays);

    let compareStartIso = liveL?.startIso || `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-01`;
    let compareEndIso = liveL?.endIso || `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(prevSameDay).padStart(2, '0')}`;
    let compareLabel = 'Same Period Last Month (LMTD)';
    let scaleRatio = 1.0;

    if (this.state.comparisonMode === 'prev_full_month') {
      compareStartIso = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-01`;
      compareEndIso = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(prevMonthDays).padStart(2, '0')}`;
      compareLabel = 'Last Full Month';
      scaleRatio = prevMonthDays / Math.max(1, prevSameDay);
    } else if (this.state.comparisonMode === 'custom' && this.state.compareFrom && this.state.compareTo) {
      compareStartIso = this.state.compareFrom;
      compareEndIso = this.state.compareTo;
      compareLabel = 'Custom Comparison Range';
      const d1 = new Date(compareStartIso + 'T00:00:00');
      const d2 = new Date(compareEndIso + 'T00:00:00');
      const diffDays = Math.max(1, Math.round((d2 - d1) / 86400000) + 1);
      scaleRatio = diffDays / Math.max(1, prevSameDay);
    }

    const compareShort = `${this.formatIsoToDisplay(compareStartIso)} – ${this.formatIsoToDisplay(compareEndIso)}`;
    const compareCompact = `${compareStartIso.slice(8, 10)} ${months[Number(compareStartIso.slice(5, 7)) - 1]}–${compareEndIso.slice(8, 10)} ${months[Number(compareEndIso.slice(5, 7)) - 1]}`;

    return {
      mode: this.state.comparisonMode,
      presentStartIso,
      presentEndIso,
      presentShort,
      presentCompact,
      compareStartIso,
      compareEndIso,
      compareShort,
      compareCompact,
      compareLabel,
      scaleRatio
    };
  },

  /**
   * Compute company-level Sales & Collection Growth % vs active comparison window
   */
  getCompanyGrowthMetrics() {
    const win = this.getComparisonDateWindows(new Date());
    const channels = DASHBOARD_MOCK.channels || [];
    const categories = DASHBOARD_MOCK.categories || [];

    const baseLmtdSales = channels.reduce((s, ch) => s + (ch.lmtdSales || 0), 0)
      || categories.reduce((s, c) => s + (c.lmtdValue || 0), 0);
    const baseLmtdColl = channels.reduce((s, ch) => s + (ch.lmtdCollection || 0), 0);
    const baseLmtdVol = categories.reduce((s, c) => s + (c.lmtdVolumeMT || 0), 0);

    const compareSales = Math.round(baseLmtdSales * win.scaleRatio);
    const compareColl = Math.round(baseLmtdColl * win.scaleRatio);
    const compareVol = parseFloat((baseLmtdVol * win.scaleRatio).toFixed(1));

    const actualSales = DASHBOARD_MOCK.companyTotals.actualSalesValue;
    const actualColl = DASHBOARD_MOCK.companyTotals.actualCollectionValue;
    const actualVol = DASHBOARD_MOCK.companyTotals.actualVolumeMT;

    const salesGrowthPct = FMCGMath.getGrowthPct(actualSales, compareSales);
    const collGrowthPct = FMCGMath.getGrowthPct(actualColl, compareColl);
    const volGrowthPct = FMCGMath.getGrowthPct(actualVol, compareVol);

    return {
      window: win,
      compareSales,
      compareColl,
      compareVol,
      salesGrowthPct,
      collGrowthPct,
      volGrowthPct
    };
  },

  onComparisonModeChange(mode) {
    this.state.comparisonMode = mode;
    if (mode === 'custom' && (!this.state.compareFrom || !this.state.compareTo)) {
      const win = this.getComparisonDateWindows(new Date());
      this.state.compareFrom = win.compareStartIso;
      this.state.compareTo = win.compareEndIso;
    }
    this.refreshAll();
    const labelMap = {
      lmtd_same_period: 'Last Month Same Period (LMTD)',
      prev_full_month: 'Last Full Month',
      custom: 'Custom Comparison Range'
    };
    this.showToast(`Comparison period switched to: ${labelMap[mode] || mode}`);
  },

  onCustomCompareDateChange(fromVal, toVal) {
    if (fromVal) this.state.compareFrom = fromVal;
    if (toVal) this.state.compareTo = toVal;
    if (this.state.compareFrom && this.state.compareTo && this.state.compareFrom > this.state.compareTo) {
      const tmp = this.state.compareFrom;
      this.state.compareFrom = this.state.compareTo;
      this.state.compareTo = tmp;
    }
    this.state.comparisonMode = 'custom';
    this.refreshAll();
  },

  /**
   * 1-Click Quick Add Shortcut Router (Enforces RBAC + Focuses Target Form)
   */
  quickAddAction(actionType) {
    this.closeAllNavDropdowns();
    const routeMap = {
      customer: { perm: 'add_customer', tab: 'customers', focusId: 'newCustName', toast: 'Ready to add a new Customer.' },
      employee: { perm: 'add_employee', tab: 'employees', focusId: 'newEmpName', toast: 'Ready to add SR / Incharge / Manager.' },
      sales_center: { perm: 'add_sales_center', tab: 'centers', modal: 'salesCenter', toast: 'Opening Add Sales Center dialog.' },
      product: { perm: 'add_product', tab: 'centers', focusId: 'newProdSku', toast: 'Ready to add a new Product / SKU.' },
      target: { perm: 'manage_targets', tab: 'targets', focusId: 'addSrTgtName', subTab: 'sr', toast: 'Set SR-wise, Category-wise, or Channel-wise Targets.' },
      bulk_target: { perm: 'bulk_upload', tab: 'targets', subTab: 'bulk', toast: 'Upload Excel/CSV for bulk targets or customers.' },
      channel: { perm: 'add_channel', tab: 'chmaster', focusId: 'newChCode', toast: 'Ready to add a new Channel (Super Admin).' },
      category: { perm: 'add_category', tab: 'centers', focusId: 'newCatCode', toast: 'Ready to add a new Product Category (Super Admin).' }
    };

    const cfg = routeMap[actionType];
    if (!cfg) return;
    if (typeof AuthManager !== 'undefined' && !AuthManager.can(cfg.perm)) {
      this.showToast('You do not have permission for this action.');
      return;
    }

    this.switchTab(cfg.tab);
    if (cfg.subTab && typeof ERPModules !== 'undefined') {
      ERPModules.switchTargetSubTab(cfg.subTab);
    }

    setTimeout(() => {
      if (cfg.modal === 'salesCenter' && typeof ERPModules !== 'undefined') {
        ERPModules.openSalesCenterModal();
      } else if (cfg.focusId) {
        const el = document.getElementById(cfg.focusId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.focus();
          const form = el.closest('form');
          if (form) {
            form.classList.add('quick-focus-highlight');
            setTimeout(() => form.classList.remove('quick-focus-highlight'), 1800);
          }
        }
      }
      this.showToast(cfg.toast);
    }, 80);
  },

  /**
   * Compute live working days for the current Bangladesh calendar month (excluding Fridays)
   */
  getTodayWorkingDayInfo(now = new Date()) {
    const year = now.getFullYear();
    const month = now.getMonth();
    const todayDate = now.getDate();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][month];
    const monthFull = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][month];

    let totalWorkingDays = 0;
    let workingDaysPassed = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const dow = new Date(year, month, d).getDay(); // 5 = Friday (Bangladesh weekly holiday)
      if (dow !== 5) {
        totalWorkingDays += 1;
        if (d <= todayDate) workingDaysPassed += 1;
      }
    }
    if (workingDaysPassed === 0) workingDaysPassed = 1;

    return {
      year,
      monthIndex: month,
      monthValue: `${year}-${String(month + 1).padStart(2, '0')}`,
      monthShort,
      monthFull,
      todayDate,
      daysInMonth,
      totalWorkingDays,
      workingDaysPassed,
      todayKey: `${year}-${String(month + 1).padStart(2, '0')}-${String(todayDate).padStart(2, '0')}`,
      todayDisplay: `${String(todayDate).padStart(2, '0')} ${monthShort} ${year}`,
      periodLabel: `${monthShort} ${year} (1-${todayDate})`,
      rangeDisplay: `01 ${monthShort} ${year} - ${String(todayDate).padStart(2, '0')} ${monthShort} ${year}`
    };
  },

  syncWorkingDayToToday(silent = true) {
    const info = this.getTodayWorkingDayInfo(new Date());
    this.state.todayDateKey = info.todayKey;
    this.state.totalWorkingDays = info.totalWorkingDays;
    this.state.simulatedDay = info.workingDaysPassed;
    this.state.isManualDayOverride = false;

    if (typeof BUDGETS !== 'undefined') {
      BUDGETS.totalDays = info.totalWorkingDays;
      BUDGETS.currentDayElapsed = info.workingDaysPassed;
    }
    if (typeof DASHBOARD_MOCK !== 'undefined' && DASHBOARD_MOCK.metadata) {
      DASHBOARD_MOCK.metadata.totalDaysInMonth = info.totalWorkingDays;
      DASHBOARD_MOCK.metadata.currentDayElapsed = info.workingDaysPassed;
      DASHBOARD_MOCK.metadata.currentMonthName = `${info.monthFull} ${info.year}`;
      DASHBOARD_MOCK.metadata.dateRangeDisplay = info.rangeDisplay;
      DASHBOARD_MOCK.metadata.todayDisplay = info.todayDisplay;
    }

    const simSlider = document.getElementById('daySimulator');
    if (simSlider) {
      simSlider.max = String(info.totalWorkingDays);
      simSlider.value = String(info.workingDaysPassed);
    }
    const simVal = document.getElementById('daySimValue');
    if (simVal) simVal.textContent = `${info.workingDaysPassed}/${info.totalWorkingDays}`;

    const monthSel = document.getElementById('monthSelector');
    if (monthSel && monthSel.options.length > 0) {
      monthSel.options[0].value = info.monthValue;
      monthSel.options[0].textContent = info.periodLabel;
    }

    const printSub = document.getElementById('printHeaderSub');
    if (printSub) {
      printSub.textContent = `Consumer Goods & Poultry Division | Period: ${info.rangeDisplay} | Generated on: ${info.todayDisplay}`;
    }

    if (!silent) {
      this.refreshAll();
      this.showToast(`Synced to Today (${info.todayDisplay}) — Working Day ${info.workingDaysPassed}/${info.totalWorkingDays}`);
    }
  },

  // Chart Instances
  charts: {
    dailyTrend: null,
    sixMonthTrend: null,
    categoryShare: null,
    channelComparison: null,
    drawerMini: null
  },

  /**
   * Initialize Dashboard
   */
  init() {
    // 0. Parse URL query params if present (for automated testing & screenshots)
    const urlParams = new URLSearchParams(window.location.search);
    const paramTheme = urlParams.get('theme');
    const paramTab = urlParams.get('tab');
    const paramDepot = urlParams.get('depot');

    // 1. Theme initialization (Default to Dark command center)
    let savedTheme = null;
    try { savedTheme = localStorage.getItem('paragon_theme'); } catch (e) {}
    if (paramTheme && (paramTheme === 'light' || paramTheme === 'dark')) {
      this.state.theme = paramTheme;
    } else if (savedTheme && (savedTheme === 'light' || savedTheme === 'dark')) {
      this.state.theme = savedTheme;
    } else {
      this.state.theme = 'dark';
    }
    this.applyTheme(this.state.theme);

    // 2. Initial day pass & depot
    if (paramDepot) {
      this.state.selectedDepot = paramDepot;
      if (typeof buildDashboardData === 'function') {
        DASHBOARD_MOCK = buildDashboardData(paramDepot);
      }
    }
    this.state.simulatedDay = DASHBOARD_MOCK.metadata.currentDayElapsed;
    const simSlider = document.getElementById('daySimulator');
    if (simSlider) simSlider.value = this.state.simulatedDay;
    const simVal = document.getElementById('daySimValue');
    if (simVal) simVal.textContent = this.state.simulatedDay;

    // 2.5 Auto-sync Working Day to real Today's calendar date (and check every 60s for midnight rollover)
    this.syncWorkingDayToToday(true);
    setInterval(() => {
      if (!this.state.isManualDayOverride) {
        const latest = this.getTodayWorkingDayInfo(new Date());
        if (latest.todayKey !== this.state.todayDateKey) {
          this.syncWorkingDayToToday(false);
        }
      }
    }, 60_000);

    // 3. Render all components
    if (typeof AuthManager !== 'undefined') {
      AuthManager.init();
    }
    if (typeof ERPModules !== 'undefined') {
      ERPModules.init();
    }
    if (typeof PoloxySyncUI !== 'undefined') {
      PoloxySyncUI.init();
    }
    this.refreshAll();

    // Close nav dropdowns when clicking outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.nav-dd-group')) {
        this.closeAllNavDropdowns();
      }
    });

    // 4. Switch tab if requested in URL
    if (paramTab) {
      this.switchTab(paramTab);
    }

    // 5. Keyboard Listener: ESC to close drawers, dropdowns and modals
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeDrawer();
        this.closeDataHealthModal();
        this.closeAllNavDropdowns();
        if (typeof ERPModules !== 'undefined') {
          ERPModules.closeAssignModal();
          ERPModules.closeSalesCenterModal();
        }
        if (typeof PoloxySyncUI !== 'undefined' && PoloxySyncUI.closeSyncModal) {
          PoloxySyncUI.closeSyncModal();
        }
      }
    });

    console.log("Paragon Agro Sales & Collection Dashboard fully initialized and reconciled.");
  },

  /**
   * Refresh all components reacting to state or data changes
   */
  refreshAll() {
    this.syncDepotDropdownOptions();
    this.renderDataHealthStatus();
    this.renderPaceBanner();
    this.renderComparisonAndSyncStrip();
    this.renderExecutiveKpis();
    this.renderNeedsAttentionPanel();
    this.renderDailyTrendChart();
    this.renderSixMonthTrendChart();
    this.renderCategoryShareChart();
    this.renderQuickGlanceTables();
    this.renderCategoriesTable();
    this.renderChannelsTable();
    this.renderCollectionRecoveryTable();
    this.renderSalespersonsTable();
  },

  syncDepotDropdownOptions() {
    const sel = document.getElementById('depotSelector');
    if (!sel || !DASHBOARD_MOCK?.depots || DASHBOARD_MOCK.depots.length === 0) return;
    const current = this.state.selectedDepot || 'all';
    const existingFirst = sel.options[1]?.value || '';
    if (existingFirst === DASHBOARD_MOCK.depots[0]?.id) return;
    sel.innerHTML = `<option value="all">All Depots (${DASHBOARD_MOCK.depots.length})</option>` +
      DASHBOARD_MOCK.depots.map(d => `<option value="${d.id}" ${d.id === current ? 'selected' : ''}>${d.name}</option>`).join('');
    sel.value = current;
  },

  /**
   * Render Ultra-Compact Single-Row Growth Comparison & Poloxy ERP Sync Strip
   */
  renderComparisonAndSyncStrip() {
    const strip = document.getElementById('comparisonSyncStrip');
    if (!strip) return;

    const g = this.getCompanyGrowthMetrics();
    const w = g.window;
    const isVal = this.state.unit === 'value';
    const primarySalesGrowth = isVal ? g.salesGrowthPct : g.volGrowthPct;
    const salesUp = primarySalesGrowth >= 0;
    const hasColl = DASHBOARD_MOCK.companyTotals.actualCollectionValue > 0 && g.compareColl > 0;
    const collUp = g.collGrowthPct >= 0;

    // Poloxy Sync Telemetry
    const syncState = typeof PoloxySyncUI !== 'undefined' ? PoloxySyncUI.state : null;
    const syncStatus = syncState?.isSyncing
      ? 'syncing'
      : (syncState?.syncStatus === 'error' ? 'error' : (syncState?.lastSyncAt ? 'synced' : 'pending'));
    const statusLabelMap = { synced: 'Synced', syncing: 'Syncing...', error: 'Error', pending: 'Ready' };
    const dotClassMap = { synced: 'sync-dot-ok', syncing: 'sync-dot-busy', error: 'sync-dot-err', pending: 'sync-dot-warn' };

    const dr = syncState?.dateRange || {};
    const syncedRangeText = (dr.start && dr.end) ? `${dr.start} → ${dr.end}` : 'Not synced';
    const lastSyncTime = syncState?.lastSyncAt ? syncState.lastSyncAt.replace('T', ' ').slice(11, 16) : '--:--';
    const txCount = syncState?.metrics?.transactionCount || DASHBOARD_MOCK.metadata?.txCount || 0;
    const canSync = typeof AuthManager === 'undefined' || !AuthManager.currentUser || AuthManager.can('sync_erp');

    strip.innerHTML = `
      <div class="cs-compact-left">
        <span class="cs-compact-item" title="Present: ${w.presentShort} vs Compare: ${w.compareShort}">
          📊 <strong>${w.presentCompact}</strong> <span class="cs-vs-sep">vs</span> <strong>${w.compareCompact}</strong>
        </span>
        <select class="header-select cs-compact-select" aria-label="Comparison period mode"
          onchange="DashboardApp.onComparisonModeChange(this.value)">
          <option value="lmtd_same_period" ${w.mode === 'lmtd_same_period' ? 'selected' : ''}>LMTD</option>
          <option value="prev_full_month" ${w.mode === 'prev_full_month' ? 'selected' : ''}>Full Prev</option>
          <option value="custom" ${w.mode === 'custom' ? 'selected' : ''}>Custom</option>
        </select>
        ${w.mode === 'custom' ? `
          <input type="date" class="erp-input cs-compact-date" value="${w.compareStartIso}" title="Compare From" onchange="DashboardApp.onCustomCompareDateChange(this.value, null)">
          <span class="cs-vs-sep">→</span>
          <input type="date" class="erp-input cs-compact-date" value="${w.compareEndIso}" title="Compare To" onchange="DashboardApp.onCustomCompareDateChange(null, this.value)">
        ` : ''}
        <span class="growth-pill ${salesUp ? 'growth-up' : 'growth-down'}" title="Weekly-Report-aligned Sales Growth vs ${w.compareShort}">
          ${isVal ? 'Sales' : 'Vol'}: <strong>${FMCGMath.formatPercent(primarySalesGrowth, true)} ${salesUp ? '▲' : '▼'}</strong>
        </span>
        ${hasColl ? `
          <span class="growth-pill ${collUp ? 'growth-up' : 'growth-down'}">
            Coll: <strong>${FMCGMath.formatPercent(g.collGrowthPct, true)} ${collUp ? '▲' : '▼'}</strong>
          </span>
        ` : ''}
      </div>

      <div class="cs-compact-right">
        <span class="cs-compact-item" title="Source: ${syncState?.source || 'Poloxy ERP'} | Last Sync: ${syncState?.lastSyncAt || '-'} | Mode: ${syncState?.syncMode || 'default'}">
          <span class="sync-dot ${dotClassMap[syncStatus]}"></span>
          <strong>${statusLabelMap[syncStatus]}</strong>
          <span class="cs-sync-range">${syncedRangeText}</span>
          <span class="cs-sync-meta">(${lastSyncTime} • ${txCount.toLocaleString()} lines)</span>
        </span>
        ${canSync ? `
          <button type="button" class="btn-action btn-primary cs-compact-btn" onclick="PoloxySyncUI.openSyncModal()" title="Open Default MTD / Custom Date Range Sync & History">
            ⚙️ Sync Range &amp; Logs
          </button>
        ` : ''}
      </div>
    `;

    // Sync dynamic chart titles & table headers with active period
    const quickCatGrowthTh = document.getElementById('quickCatGrowthTh');
    if (quickCatGrowthTh) quickCatGrowthTh.textContent = `Growth vs ${w.compareCompact}`;
    const fullCatGrowthTh = document.getElementById('fullCatGrowthTh');
    if (fullCatGrowthTh) fullCatGrowthTh.textContent = `Growth vs ${w.compareCompact}`;
    const dtTitle = document.getElementById('dailyTrendTitle');
    if (dtTitle) dtTitle.textContent = `Daily Sales Trend (${w.presentShort})`;
  },

  /**
   * Theme Management
   */
  applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const themeIcon = document.getElementById('themeIcon');
    const themeLabel = document.getElementById('themeLabel');
    if (themeIcon) {
      themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
    }
    if (themeLabel) {
      themeLabel.textContent = theme === 'dark' ? 'Light' : 'Dark';
    }
    localStorage.setItem('paragon_theme', theme);

    // Refresh charts to match theme tokens
    if (this.charts.dailyTrend) this.renderDailyTrendChart();
    if (this.charts.sixMonthTrend) this.renderSixMonthTrendChart();
    if (this.charts.categoryShare) this.renderCategoryShareChart();
    if (this.charts.channelComparison) this.renderChannelComparisonChart();
  },

  toggleTheme() {
    this.state.theme = this.state.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('paragon_theme', this.state.theme); } catch (e) {}
    this.applyTheme(this.state.theme);
    this.showToast(`Switched to ${this.state.theme.toUpperCase()} theme`);
  },

  /**
   * Metric Unit Toggle
   */
  setUnit(unit) {
    this.state.unit = unit;
    document.getElementById('unitValBtn').classList.toggle('active', unit === 'value');
    document.getElementById('unitVolBtn').classList.toggle('active', unit === 'volume');

    const badge = document.getElementById('trendUnitBadge');
    if (badge) badge.textContent = unit === 'value' ? 'Value (BDT)' : 'Volume (MT)';

    this.renderExecutiveKpis();
    this.renderDailyTrendChart();
    this.showToast(`Charts and KPI cards displaying in ${unit === 'value' ? 'BDT Value' : 'Metric Tons (MT)'}`);
  },

  /**
   * Number Notation Toggle
   */
  setNotation(notation) {
    this.state.notation = notation;
    document.getElementById('notationLakhBtn').classList.toggle('active', notation === 'lakh_crore');
    document.getElementById('notationIntlBtn').classList.toggle('active', notation === 'international');

    this.refreshAll();
    this.showToast(`Number format set to ${notation === 'lakh_crore' ? 'Lakh / Crore (৳)' : 'International (M/K)'}`);
  },

  /**
   * Depot Filter Selection
   */
  onDepotChange(depotId) {
    this.state.selectedDepot = depotId;
    if (typeof buildDashboardData === 'function') {
      DASHBOARD_MOCK = buildDashboardData(depotId);
    }
    this.refreshAll();
    const depotName = depotId === 'all' ? 'All Depots (Nationwide)' : (DASHBOARD_MOCK.depots.find(d => d.id === depotId)?.name || depotId);
    this.showToast(`Filtered data by: ${depotName}`);
  },

  onMonthChange(monthVal) {
    this.showToast(`Displaying period: ${monthVal}`);
    this.refreshAll();
  },

  /**
   * Demo Simulation Controls
   */
  toggleDemoControls() {
    this.state.showDemoControls = !this.state.showDemoControls;
    const panel = document.getElementById('demoControlsPanel');
    const btn = document.getElementById('demoControlsToggleBtn');
    if (panel) panel.style.display = this.state.showDemoControls ? 'flex' : 'none';
    if (btn) btn.classList.toggle('active', this.state.showDemoControls);
  },

  onDaySimulate(val) {
    this.state.simulatedDay = parseInt(val, 10);
    this.state.isManualDayOverride = true;
    const simVal = document.getElementById('daySimValue');
    if (simVal) simVal.textContent = `${this.state.simulatedDay}/${this.state.totalWorkingDays}`;
    this.refreshAll();
  },

  resetToToday() {
    this.syncWorkingDayToToday(false);
  },

  toggleNavDropdown(groupId, event) {
    if (event) event.stopPropagation();
    const target = document.getElementById(groupId);
    const wasOpen = target && target.classList.contains('open');
    this.closeAllNavDropdowns();
    if (target && !wasOpen) target.classList.add('open');
  },

  closeAllNavDropdowns() {
    document.querySelectorAll('.nav-dd-group.open').forEach(el => el.classList.remove('open'));
  },

  /**
   * Tab Navigation with Category Dropdown Sync
   */
  switchTab(tabId) {
    // Enforce RBAC tab guards (General User cannot access Master Data or Super Admin tabs)
    const masterTabs = ['customers', 'centers', 'employees', 'chmaster'];
    const superTabs = ['users', 'dataclear'];
    if (typeof AuthManager !== 'undefined' && AuthManager.currentUser) {
      if (masterTabs.includes(tabId) && !AuthManager.can('view_master_data')) {
        this.showToast('Master Data is hidden for General Users.');
        tabId = 'overview';
      } else if (superTabs.includes(tabId) && !AuthManager.can('manage_users')) {
        this.showToast('Super Admin privileges required.');
        tabId = 'overview';
      }
    }

    this.state.activeTab = tabId;
    this.closeAllNavDropdowns();

    const tabs = [
      'overview', 'categories', 'channels', 'collections', 'salespersons',
      'incharge', 'suggestions', 'targets',
      'customers', 'centers', 'employees', 'chmaster',
      'users', 'dataclear'
    ];
    const labels = {
      overview: 'Executive Overview',
      categories: 'Analytics › Product Categories',
      channels: 'Analytics › Channel Performance',
      collections: 'Analytics › Collection & Recovery',
      salespersons: 'Analytics › Salesperson Leaderboard',
      incharge: 'Operations › Incharge Gaps',
      suggestions: 'Operations › ERP Suggestions',
      targets: 'Operations › Targets & Bulk Upload',
      customers: 'Master Data › Customers',
      centers: 'Master Data › Sales Centers & SKUs',
      employees: 'Master Data › Employees',
      chmaster: 'Master Data › Channels',
      users: 'Super Admin › User Accounts',
      dataclear: 'Super Admin › Demo Data & Date Clear'
    };
    const groupOf = {
      overview: 'navTrigger-overview',
      categories: 'navTrigger-analytics',
      channels: 'navTrigger-analytics',
      collections: 'navTrigger-analytics',
      salespersons: 'navTrigger-analytics',
      incharge: 'navTrigger-operations',
      suggestions: 'navTrigger-operations',
      targets: 'navTrigger-operations',
      customers: 'navTrigger-master',
      centers: 'navTrigger-master',
      employees: 'navTrigger-master',
      chmaster: 'navTrigger-master',
      users: 'navTrigger-superadmin',
      dataclear: 'navTrigger-superadmin'
    };

    tabs.forEach(t => {
      const btn = document.getElementById(`tab-${t}`);
      const view = document.getElementById(`view-${t}`);
      const isActive = t === tabId;
      if (btn) btn.classList.toggle('active', isActive);
      if (view) view.style.display = isActive ? 'block' : 'none';
    });

    document.querySelectorAll('.nav-dd-trigger').forEach(el => el.classList.remove('active'));
    const activeTrigger = document.getElementById(groupOf[tabId]);
    if (activeTrigger) activeTrigger.classList.add('active');

    const pill = document.getElementById('activeViewIndicator');
    if (pill) pill.textContent = `Viewing: ${labels[tabId] || tabId}`;

    if (tabId === 'dataclear' && typeof AuthManager !== 'undefined') {
      AuthManager.renderDataAdminTab();
    }
    if (tabId === 'users' && typeof AuthManager !== 'undefined') {
      AuthManager.renderUsersAdminTab();
    }

    if (tabId === 'collections') {
      setTimeout(() => {
        if (this.charts.channelComparison) this.charts.channelComparison.resize();
        else this.renderChannelComparisonChart();
      }, 60);
    }
  },

  /**
   * Format Amount Helper
   */
  formatAmount(val, isSales = true) {
    if (isSales && this.state.unit === 'volume') {
      return FMCGMath.formatVolume(val, 'MT');
    }
    return FMCGMath.formatCurrency(val, this.state.notation);
  },

  /**
   * 1. Render Data Health Audit Status & Banner
   */
  renderDataHealthStatus() {
    const r = DASHBOARD_MOCK.reconciliation;
    const badge = document.getElementById('dataHealthBadge');
    const banner = document.getElementById('reconciliationWarningBanner');
    const warningText = document.getElementById('reconciliationWarningText');

    if (r && r.isValid) {
      if (badge) {
        badge.className = 'badge badge-emerald';
        badge.innerHTML = '✓ Data Health: 100% Reconciled';
        badge.title = 'All 8 mathematical integrity checks passed (Zero Variance). Click to inspect audit details.';
      }
      if (banner) banner.style.display = 'none';
    } else {
      if (badge) {
        badge.className = 'badge badge-rose';
        badge.innerHTML = '⚠️ Data Variance Detected';
        badge.title = 'Integrity check failed. Click to inspect discrepancies.';
      }
      if (banner) {
        banner.style.display = 'flex';
        const failedChecks = r.checks.filter(c => !c.pass).map(c => c.name).join(', ');
        if (warningText) warningText.textContent = `Mathematical Integrity Warning: Discrepancy in ${failedChecks}`;
      }
    }
  },

  openDataHealthModal() {
    const modal = document.getElementById('dataHealthModal');
    const body = document.getElementById('dataHealthModalBody');
    if (!modal || !body) return;

    const r = DASHBOARD_MOCK.reconciliation;

    body.innerHTML = `
      <div style="background:var(--bg-subtle); border:1px solid var(--border-card); border-radius:0.75rem; padding:1rem; margin-bottom:1.25rem;">
        <div style="display:flex; justify-content:space-between; margin-bottom:0.35rem;">
          <span style="font-size:0.8125rem; color:var(--text-muted);">Overall Integrity Status:</span>
          <strong style="color:${r.isValid ? 'var(--color-emerald)' : 'var(--color-rose)'};">${r.isValid ? '100% RECONCILED (ZERO VARIANCE)' : 'FAILED'}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; margin-bottom:0.35rem;">
          <span style="font-size:0.8125rem; color:var(--text-muted);">Company MTD Sales:</span>
          <strong>${FMCGMath.formatCurrency(r.summary.totalSalesBDT, this.state.notation)} (${r.summary.totalVolumeMT.toFixed(1)} MT)</strong>
        </div>
        <div style="display:flex; justify-content:space-between; margin-bottom:0.35rem;">
          <span style="font-size:0.8125rem; color:var(--text-muted);">Company MTD Realization:</span>
          <strong style="color:var(--color-cyan);">${FMCGMath.formatCurrency(r.summary.totalCollectionBDT, this.state.notation)}</strong>
        </div>
        <div style="display:flex; justify-content:space-between;">
          <span style="font-size:0.8125rem; color:var(--text-muted);">Closing Receivables:</span>
          <strong style="color:var(--color-rose);">${FMCGMath.formatCurrency(r.summary.closingReceivablesBDT, this.state.notation)}</strong>
        </div>
      </div>

      <h4 style="font-size:0.875rem; font-weight:700; margin-bottom:0.75rem;">Component-Level Integrity Verifications</h4>
      <div class="table-responsive">
        <table class="enterprise-table">
          <thead>
            <tr>
              <th>Integrity Rule</th>
              <th>Status</th>
              <th>Difference</th>
              <th>Component A</th>
              <th>Component B</th>
            </tr>
          </thead>
          <tbody>
            ${r.checks.map(c => `
              <tr>
                <td style="font-weight:600;">${c.name}</td>
                <td>
                  <span class="badge ${c.pass ? 'badge-emerald' : 'badge-rose'}">
                    ${c.pass ? '✓ PASS' : '❌ FAIL'}
                  </span>
                </td>
                <td style="font-weight:700; color:${c.diff === 0 ? 'var(--color-emerald)' : 'var(--color-rose)'};">
                  ${FMCGMath.formatCurrency(c.diff, this.state.notation)}
                </td>
                <td>${FMCGMath.formatCurrency(c.val1, this.state.notation)}</td>
                <td>${FMCGMath.formatCurrency(c.val2, this.state.notation)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    const exclList = DASHBOARD_MOCK.collections?.excludedEntries || [];
    const branchList = DASHBOARD_MOCK.collections?.byBranch || [];
    if (branchList.length > 0) {
      body.innerHTML += `
        <h4 style="font-size:0.875rem; font-weight:700; margin:1.1rem 0 0.55rem;">Poloxy Receipt Approval 1 — 5-Branch Collection Summary</h4>
        <div class="table-responsive" style="margin-bottom:0.85rem;">
          <table class="enterprise-table">
            <thead><tr><th>Branch</th><th>MTD Sales</th><th>MTD Collection</th><th>LMTD Coll</th><th>Growth</th><th>Efficiency</th><th>Receipts</th></tr></thead>
            <tbody>
              ${branchList.map(b => `
                <tr>
                  <td style="font-weight:600;">${b.branchName}</td>
                  <td>${FMCGMath.formatCurrency(b.salesMtd, this.state.notation)}</td>
                  <td style="font-weight:700; color:var(--color-cyan);">${FMCGMath.formatCurrency(b.mtdColl, this.state.notation)}</td>
                  <td>${FMCGMath.formatCurrency(b.lmtdColl, this.state.notation)}</td>
                  <td style="color:${b.collGrowthPct >= 0 ? 'var(--color-emerald)' : 'var(--color-rose)'}; font-weight:600;">${FMCGMath.formatPercent(b.collGrowthPct, true)}</td>
                  <td><span class="badge ${b.collEfficiency >= 90 ? 'badge-emerald' : 'badge-amber'}">${b.collEfficiency.toFixed(1)}%</span></td>
                  <td>${b.receiptCount}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
    if (exclList.length > 0) {
      body.innerHTML += `
        <h4 style="font-size:0.84rem; font-weight:700; margin:0.65rem 0 0.4rem; color:var(--color-amber);">Excluded Non-Collection / Rent Entries (${exclList.length})</h4>
        <div class="table-responsive">
          <table class="enterprise-table">
            <thead><tr><th>Date</th><th>Branch</th><th>Particular</th><th>Amount</th><th>Reason</th></tr></thead>
            <tbody>
              ${exclList.map(e => `
                <tr>
                  <td>${e.date}</td>
                  <td>${e.branch}</td>
                  <td style="font-weight:600;">${e.particular}</td>
                  <td style="color:var(--color-rose); font-weight:700;">${FMCGMath.formatCurrency(e.amount, this.state.notation)}</td>
                  <td><span class="badge badge-amber">${e.reason}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    modal.classList.add('active');
  },

  closeDataHealthModal() {
    const modal = document.getElementById('dataHealthModal');
    if (modal) modal.classList.remove('active');
  },

  /**
   * 2. Render Header Status & Period Elapsed Chip (Replaced duplicate Pace Banner)
   */
  renderPaceBanner() {
    const totalDays = this.state.totalWorkingDays || DASHBOARD_MOCK.metadata.totalDaysInMonth;
    const daysElapsed = this.state.simulatedDay;
    const dayPassPct = FMCGMath.getDayPassPct(daysElapsed, totalDays);
    const todayInfo = this.getTodayWorkingDayInfo(new Date());

    const dayPassChip = document.getElementById('dayPassChip');
    if (dayPassChip) {
      const tag = this.state.isManualDayOverride ? 'Simulated' : todayInfo.todayDisplay;
      dayPassChip.textContent = `Day ${daysElapsed}/${totalDays} (${dayPassPct.toFixed(1)}%) • ${tag}`;
      dayPassChip.title = `Bangladesh Working Days (excl. Fridays): Day ${daysElapsed} of ${totalDays} (${dayPassPct.toFixed(1)}%) — Today: ${todayInfo.todayDisplay}`;
    }

    const dayPassStat = document.getElementById('dayPassStat');
    if (dayPassStat) dayPassStat.textContent = `Day ${daysElapsed} / ${totalDays} (${dayPassPct.toFixed(1)}%)`;
  },

  /**
   * 3. Render Executive Bento KPI Grid with Formula Tooltips
   */
  renderExecutiveKpis() {
    const grid = document.getElementById('executiveKpiGrid');
    if (!grid) return;

    const pRange = DASHBOARD_MOCK.metadata?.presentRange;
    const isLive = Boolean(DASHBOARD_MOCK.metadata?.isLiveData);
    const daysElapsed = this.state.isManualDayOverride ? this.state.simulatedDay : (pRange?.daysCount || this.state.simulatedDay);
    const totalDays = this.state.isManualDayOverride ? (this.state.totalWorkingDays || 30) : (pRange?.daysInMonth || 31);
    const remainingDays = Math.max(1, totalDays - daysElapsed);
    const isVal = this.state.unit === 'value';
    const growth = this.getCompanyGrowthMetrics();
    const cmpLabel = growth.window.compareCompact;

    const monthlySalesTarget = isVal ? DASHBOARD_MOCK.companyTotals.monthlySalesTargetValue : DASHBOARD_MOCK.companyTotals.monthlySalesTargetVolumeMT;
    const mtdSalesTarget = (!this.state.isManualDayOverride && isLive)
      ? (isVal ? DASHBOARD_MOCK.companyTotals.mtdSalesTargetValue : DASHBOARD_MOCK.companyTotals.mtdSalesTargetVolumeMT)
      : FMCGMath.getMtdTarget(monthlySalesTarget, daysElapsed, totalDays);
    const actualSales = isVal ? DASHBOARD_MOCK.companyTotals.actualSalesValue : DASHBOARD_MOCK.companyTotals.actualVolumeMT;
    const salesAchPct = FMCGMath.getAchievementPct(actualSales, mtdSalesTarget);
    const projectedSales = FMCGMath.getProjectedMonthEnd(actualSales, daysElapsed, totalDays);
    const activeSalesGrowth = isVal ? growth.salesGrowthPct : growth.volGrowthPct;
    const compareSalesDisp = isVal
      ? FMCGMath.formatCurrency(growth.compareSales, this.state.notation)
      : FMCGMath.formatVolume(growth.compareVol, 'MT');
    const varianceVsLmtd = actualSales - (isVal ? growth.compareSales : growth.compareVol);

    const txCount = DASHBOARD_MOCK.metadata?.txCount || 0;
    const uniqueCusts = DASHBOARD_MOCK.metadata?.uniqueCustomers || DASHBOARD_MOCK.customers.length;
    const inchargeGapsCount = typeof ERPModules !== 'undefined' ? ERPModules.getAllInchargeGapRows().length : (DASHBOARD_MOCK.gtFrozenRoster?.inchargeCount || 0);

    grid.innerHTML = `
      <!-- Card 1: Weekly-Report-Aligned MTD Sales -->
      <div class="kpi-card kpi-sales">
        <div class="kpi-header">
          <span class="kpi-title">
            MTD Sales (Weekly Report Aligned)
            <span class="info-tooltip" title="Exact Poloxy Product Amount sum (${growth.window.presentShort}) | Ach % = Actual / Pro-rated MTD Target (${daysElapsed}/${totalDays} days)">i</span>
          </span>
          <div class="kpi-icon" aria-hidden="true">📦</div>
        </div>
        <div style="display:flex; align-items:baseline; justify-content:space-between; gap:0.4rem; flex-wrap:wrap;">
          <div class="kpi-main-num" style="color:var(--color-emerald);">${this.formatAmount(actualSales, true)}</div>
          <span class="growth-pill ${activeSalesGrowth >= 0 ? 'growth-up' : 'growth-down'}" title="Compared against ${growth.window.compareShort}">
            ${FMCGMath.formatPercent(activeSalesGrowth, true)} ${activeSalesGrowth >= 0 ? '▲' : '▼'}
          </span>
        </div>
        <div style="font-size:0.78rem; color:var(--text-muted); margin-bottom:0.2rem;">
          MTD Target: <strong>${this.formatAmount(mtdSalesTarget, true)}</strong> (Monthly: ${this.formatAmount(monthlySalesTarget, true)})
        </div>
        <div style="font-size:0.74rem; color:var(--text-dim); margin-bottom:0.35rem;">
          vs ${cmpLabel}: <strong>${compareSalesDisp}</strong>
        </div>
        <div class="kpi-footer">
          <span>Ach: <strong class="badge ${salesAchPct >= 95 ? 'badge-emerald' : 'badge-amber'}">${salesAchPct.toFixed(1)}%</strong></span>
          <span>Projected: <strong>${this.formatAmount(projectedSales, true)}</strong></span>
        </div>
      </div>

      <!-- Card 2: Required Daily Run Rate (RDRR) -->
      <div class="kpi-card kpi-rdrr">
        <div class="kpi-header">
          <span class="kpi-title">
            Required Daily Run Rate (RDRR)
            <span class="info-tooltip" title="RDRR = (Monthly Budget - Actual MTD Sales) / Remaining ${remainingDays} Days">i</span>
          </span>
          <div class="kpi-icon" aria-hidden="true">⚡</div>
        </div>
        <div class="kpi-main-num" style="color:var(--color-amber);">
          ${this.formatAmount(FMCGMath.getRequiredDailyRunRate(monthlySalesTarget, actualSales, remainingDays), true)}
        </div>
        <div style="font-size:0.78rem; color:var(--text-muted); margin-bottom:0.35rem;">
          Remaining Target: <strong>${this.formatAmount(Math.max(0, monthlySalesTarget - actualSales), true)}</strong>
        </div>
        <div class="kpi-footer">
          <span>Remaining: <strong>${Math.max(0, totalDays - daysElapsed)} Days</strong></span>
          <span class="badge ${salesAchPct >= 95 ? 'badge-emerald' : 'badge-amber'}">${salesAchPct >= 95 ? 'On Track' : 'Push Needed'}</span>
        </div>
      </div>

      <!-- Card 3: Live MTD Cash & Cheque Collection (Poloxy Receipt Approval 1) -->
      <div class="kpi-card kpi-coll">
        <div class="kpi-header">
          <span class="kpi-title">
            MTD Cash &amp; Cheque Collection
            <span class="info-tooltip" title="Live Poloxy ERP Receipt Approval 1 (5 Branches, Status=All, Rent &amp; Salary Refunds Excluded)">i</span>
          </span>
          <div class="kpi-icon" aria-hidden="true">💰</div>
        </div>
        <div style="display:flex; align-items:baseline; justify-content:space-between; gap:0.4rem; flex-wrap:wrap;">
          <div class="kpi-main-num" style="color:var(--color-cyan);">${FMCGMath.formatCurrency(DASHBOARD_MOCK.companyTotals.actualCollectionValue, this.state.notation)}</div>
          <span class="growth-pill ${growth.collGrowthPct >= 0 ? 'growth-up' : 'growth-down'}" title="Collection vs ${growth.window.compareShort}">
            ${FMCGMath.formatPercent(growth.collGrowthPct, true)} ${growth.collGrowthPct >= 0 ? '▲' : '▼'}
          </span>
        </div>
        <div style="font-size:0.78rem; color:var(--text-muted); margin-bottom:0.2rem;">
          vs ${cmpLabel}: <strong>${FMCGMath.formatCurrency(growth.compareColl, this.state.notation)}</strong> • Receipts: <strong>${(DASHBOARD_MOCK.metadata?.collReceiptCount || 0).toLocaleString()}</strong>
        </div>
        <div style="font-size:0.72rem; color:var(--text-dim); margin-bottom:0.35rem;">
          5 Branches (Rent Excl: ${DASHBOARD_MOCK.metadata?.excludedCollCount || 0}${DASHBOARD_MOCK.metadata?.excludedCollVal ? ` • ${FMCGMath.formatCurrency(DASHBOARD_MOCK.metadata.excludedCollVal, this.state.notation)}` : ''})
        </div>
        <div class="kpi-footer">
          <span>Efficiency: <strong class="badge ${DASHBOARD_MOCK.companyTotals.collEfficiency >= 90 ? 'badge-emerald' : 'badge-amber'}">${DASHBOARD_MOCK.companyTotals.collEfficiency.toFixed(1)}%</strong></span>
          <button type="button" class="btn-action" style="height:22px; font-size:0.68rem; padding:0 0.45rem;" onclick="DashboardApp.switchTab('collections')">5 Branches →</button>
        </div>
      </div>

      <!-- Card 4: Live Closing Receivables (Poloxy dor — 5 Branches SUNDRY DEBTORS) -->
      <div class="kpi-card kpi-outstanding">
        <div class="kpi-header">
          <span class="kpi-title">
            Closing Receivables (Poloxy Ledger)
            <span class="info-tooltip" title="Live Poloxy ERP Receivable Balance (dor) across 5 Branches: Net Closing = Gross Due (DR) − Customer Advances (CR). Exact 0.00 variance vs SUNDRY DEBTORS.">i</span>
          </span>
          <div class="kpi-icon" aria-hidden="true">🧾</div>
        </div>
        <div class="kpi-main-num" style="color:var(--color-rose);">${FMCGMath.formatCurrency(DASHBOARD_MOCK.companyTotals.closingReceivables, this.state.notation)}</div>
        <div style="font-size:0.76rem; color:var(--text-muted); margin-bottom:0.2rem;">
          Gross Due (DR): <strong>${FMCGMath.formatCurrency(DASHBOARD_MOCK.companyTotals.grossReceivablesDue || 0, this.state.notation)}</strong> • Adv (CR): <strong>${FMCGMath.formatCurrency(DASHBOARD_MOCK.companyTotals.customerAdvancesCr || 0, this.state.notation)}</strong>
        </div>
        <div style="font-size:0.72rem; color:var(--text-dim); margin-bottom:0.35rem;">
          Prior Carryover (&gt;30d): <strong style="color:var(--color-rose);">${FMCGMath.formatCurrency(DASHBOARD_MOCK.companyTotals.overdue30Plus || 0, this.state.notation)}</strong> • Open: ${FMCGMath.formatCurrency(DASHBOARD_MOCK.companyTotals.openingReceivables || 0, this.state.notation)}
        </div>
        <div class="kpi-footer">
          <span>Parties: <strong>${(DASHBOARD_MOCK.metadata?.receivablePartyCount || 0).toLocaleString()}</strong></span>
          <button type="button" class="btn-action" style="height:22px; font-size:0.68rem; padding:0 0.45rem;" onclick="DashboardApp.switchTab('collections')">Receivables →</button>
        </div>
      </div>
    `;
  },

  renderNeedsAttention() {
    this.renderNeedsAttentionPanel();
  },

  slideActionItems(direction) {
    const track = document.getElementById('needsAttentionGrid');
    if (!track) return;
    const card = track.querySelector('.attention-card');
    const step = card ? (card.offsetWidth + 10) : 280;
    track.scrollBy({ left: direction * step, behavior: 'smooth' });
  },

  /**
   * Compact Chart Data Label Formatter (Lakh/Cr or M/K)
   */
  formatCompactChartLabel(val, isVal = true) {
    if (val === null || val === undefined || isNaN(val) || val <= 0) return '';
    if (!isVal) return `${Number(val).toFixed(0)}T`;
    if (this.state.notation === 'lakh_crore') {
      if (val >= 10000000) return `${(val / 10000000).toFixed(2)}Cr`;
      if (val >= 100000) return `${Math.round(val / 100000)}L`;
      if (val >= 1000) return `${Math.round(val / 1000)}K`;
      return `${Math.round(val)}`;
    }
    if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `${Math.round(val / 1000)}K`;
    return `${Math.round(val)}`;
  },

  /**
   * Zero-dependency Chart.js Inline Data Labels Plugin (Bar + Doughnut)
   */
  getDataLabelsPlugin(mode = 'bar') {
    const app = this;
    return {
      id: `paragonDataLabels_${mode}`,
      afterDatasetsDraw(chart) {
        const { ctx } = chart;
        const isDark = app.state.theme === 'dark';
        const labelColor = isDark ? '#E2E8F0' : '#0F172A';
        ctx.save();

        if (mode === 'doughnut') {
          const meta = chart.getDatasetMeta(0);
          const data = chart.data.datasets[0]?.data || [];
          meta.data.forEach((arc, i) => {
            const val = Number(data[i] || 0);
            if (val < 3.5) return;
            const pos = arc.tooltipPosition();
            ctx.font = '700 10px Inter, system-ui, sans-serif';
            ctx.fillStyle = '#FFFFFF';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.shadowColor = 'rgba(0,0,0,0.45)';
            ctx.shadowBlur = 3;
            ctx.fillText(`${val.toFixed(1)}%`, pos.x, pos.y);
          });
          ctx.restore();
          return;
        }

        const isDaily = mode === 'daily';
        const isVal = app.state.unit === 'value';
        chart.data.datasets.forEach((ds, dsIdx) => {
          const meta = chart.getDatasetMeta(dsIdx);
          if (meta.hidden) return;
          if (ds.type === 'line') {
            // Draw single neat pill at right end of daily target line
            if (isDaily && meta.data.length > 0) {
              const lastPt = meta.data[meta.data.length - 1];
              const v = ds.data.find(x => x !== null && x > 0);
              if (lastPt && v) {
                const txt = `Target: ${app.formatCompactChartLabel(v, isVal)}/d`;
                ctx.font = '700 9.5px Inter, system-ui, sans-serif';
                ctx.fillStyle = '#D97706';
                ctx.textAlign = 'right';
                ctx.textBaseline = 'bottom';
                ctx.fillText(txt, lastPt.x - 2, lastPt.y - 4);
              }
            }
            return;
          }

          meta.data.forEach((bar, i) => {
            const raw = ds.data[i];
            if (raw === null || raw === undefined || Number(raw) <= 0) return;
            const txt = isDaily
              ? app.formatCompactChartLabel(Number(raw), isVal)
              : FMCGMath.formatCurrency(Number(raw), app.state.notation);
            if (!txt) return;

            ctx.fillStyle = labelColor;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            if (isDaily) {
              ctx.save();
              ctx.translate(bar.x, bar.y - 3);
              ctx.rotate(-Math.PI / 2);
              ctx.font = '700 8.5px Inter, system-ui, sans-serif';
              ctx.textAlign = 'left';
              ctx.textBaseline = 'middle';
              ctx.fillText(txt, 2, 0);
              ctx.restore();
            } else {
              ctx.font = '700 10.5px Inter, system-ui, sans-serif';
              ctx.fillText(txt, bar.x, bar.y - 5);
            }
          });
        });

        ctx.restore();
      }
    };
  },

  /**
   * 4. Render Operational "Needs Attention" Compact Slide Panel
   */
  renderNeedsAttentionPanel() {
    const grid = document.getElementById('needsAttentionGrid');
    if (!grid) return;

    const laggingChannels = DASHBOARD_MOCK.channels.filter(ch => ch.salesAchPct < 90 || ch.riskLevel === 'High');
    const laggingPersons = DASHBOARD_MOCK.salespersons.filter(sp => sp.pace.status === 'behind' || sp.pace.status === 'critical');
    const overdueAccounts = (DASHBOARD_MOCK.receivables?.topParties || [])
      .filter(p => (p.overdue30 || p.grossDue) > 0)
      .sort((a, b) => (b.overdue30 || b.grossDue) - (a.overdue30 || a.grossDue))
      .map(p => ({ name: p.name, overdue30: p.overdue30 > 0 ? p.overdue30 : p.grossDue }));
    const inchargeGaps = typeof ERPModules !== 'undefined' ? ERPModules.getAllInchargeGapRows() : [];
    const gtFrozenGaps = inchargeGaps.filter(g => g.channel === 'GT_FROZEN');

    const badge = document.getElementById('actionItemsCountBadge');
    if (badge) badge.textContent = `${laggingChannels.length + laggingPersons.length + overdueAccounts.length + (gtFrozenGaps.length > 0 ? 1 : 0)} Alerts`;

    grid.innerHTML = `
      <!-- Slide 1: GT Frozen Incharge Gaps -->
      <div class="attention-card" style="border-left:4px solid var(--color-rose); background:rgba(244,63,94,0.07);">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span style="font-size:0.71rem; text-transform:uppercase; font-weight:800; color:var(--color-rose);">⚠️ GT Frozen Incharge Gaps</span>
          <span class="badge badge-rose" id="overviewGtFrozenGapCount">${gtFrozenGaps.length}</span>
        </div>
        <p style="font-size:0.73rem; color:var(--text-muted); margin:0.15rem 0;">
          <strong>${gtFrozenGaps.length}</strong> GT Frozen accounts (Total: ${inchargeGaps.length}) under Incharge coverage.
        </p>
        <button class="btn-action btn-primary" style="height:25px; font-size:0.71rem; width:100%; justify-content:center;" onclick="DashboardApp.switchTab('incharge')">
          Resolve Incharge Gaps →
        </button>
      </div>

      <!-- Slide 2: Critical Overdue Accounts -->
      <div class="attention-card">
        <div style="font-size:0.71rem; text-transform:uppercase; font-weight:700; color:var(--color-rose);">🚨 High Overdue (&gt;30d)</div>
        <div style="font-size:0.74rem; display:flex; flex-direction:column; gap:0.22rem;">
          ${overdueAccounts.slice(0, 3).map(acc => `
            <div style="display:flex; justify-content:space-between; gap:0.35rem; border-bottom:1px dashed var(--border-card); padding-bottom:0.15rem;">
              <span style="font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${acc.name}">${acc.name.split('(')[0]}</span>
              <strong style="color:var(--color-rose); white-space:nowrap;">${FMCGMath.formatCurrency(acc.overdue30, this.state.notation)}</strong>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Slide 3: Underperforming Salespersons -->
      <div class="attention-card warning">
        <div style="font-size:0.71rem; text-transform:uppercase; font-weight:700; color:var(--color-amber);">⏱️ Officers Behind Pace</div>
        <div style="font-size:0.74rem; display:flex; flex-direction:column; gap:0.22rem;">
          ${laggingPersons.slice(0, 3).map(sp => `
            <div style="display:flex; justify-content:space-between; gap:0.35rem; border-bottom:1px dashed var(--border-card); padding-bottom:0.15rem;">
              <span style="font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${sp.name}</span>
              <span class="badge ${sp.pace.badgeClass}" style="font-size:0.65rem; padding:0.08rem 0.35rem;">${sp.salesAchPct.toFixed(1)}%</span>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Slide 4: Channels with Credit Strain -->
      <div class="attention-card warning">
        <div style="font-size:0.71rem; text-transform:uppercase; font-weight:700; color:var(--color-amber);">🏬 Channels Credit Strain</div>
        <div style="font-size:0.74rem; display:flex; flex-direction:column; gap:0.22rem;">
          ${laggingChannels.slice(0, 3).map(ch => `
            <div style="display:flex; justify-content:space-between; gap:0.35rem; border-bottom:1px dashed var(--border-card); padding-bottom:0.15rem;">
              <span style="font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${ch.name}</span>
              <span class="badge ${ch.riskLevel === 'High' ? 'badge-rose' : 'badge-amber'}" style="font-size:0.65rem; padding:0.08rem 0.35rem;">${ch.riskLevel}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  /**
   * 5. Render Daily Trend Chart
   */
  renderDailyTrendChart() {
    const ctx = document.getElementById('dailyTrendChart');
    if (!ctx) return;

    const isVal = this.state.unit === 'value';
    const isDark = this.state.theme === 'dark';
    const gridColor = isDark ? '#1E293B' : '#E2E8F0';
    const textColor = isDark ? '#94A3B8' : '#475569';

    const labels = DASHBOARD_MOCK.dailySeries.map(d => d.date);
    const salesData = DASHBOARD_MOCK.dailySeries.map(d => isVal ? d.salesValue : d.salesVolumeMT);
    const collData = DASHBOARD_MOCK.dailySeries.map(d => isVal ? d.collValue : (d.collValue ? d.collValue / 300000 : null));
    const targetData = DASHBOARD_MOCK.dailySeries.map(d => isVal ? d.targetPace : (BUDGETS.companySalesTargetVolumeMT / 30));

    if (this.charts.dailyTrend) {
      this.charts.dailyTrend.destroy();
    }

    this.charts.dailyTrend = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: isVal ? 'Daily Sales (BDT)' : 'Daily Sales (MT)',
            data: salesData,
            backgroundColor: 'rgba(16, 185, 129, 0.75)',
            borderColor: '#10B981',
            borderWidth: 1,
            borderRadius: 4,
            order: 2
          },
          {
            label: isVal ? 'Daily Realization (BDT)' : 'Coll Equiv (MT)',
            data: collData,
            backgroundColor: 'rgba(6, 182, 212, 0.75)',
            borderColor: '#06B6D4',
            borderWidth: 1,
            borderRadius: 4,
            order: 3
          },
          {
            type: 'line',
            label: 'Daily Target Run Rate',
            data: targetData,
            borderColor: '#F59E0B',
            borderWidth: 2,
            borderDash: [5, 5],
            pointRadius: 0,
            fill: false,
            order: 1
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 28 } },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'top',
            labels: { color: textColor, font: { family: 'Inter', size: 11 } }
          },
          tooltip: {
            callbacks: {
              label: (item) => {
                const val = item.raw;
                if (val === null || val === undefined) return `${item.dataset.label}: N/A`;
                if (item.dataset.label.includes('BDT')) {
                  return `${item.dataset.label}: ${FMCGMath.formatCurrency(val, this.state.notation)}`;
                }
                return `${item.dataset.label}: ${FMCGMath.formatVolume(val, 'MT')}`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: textColor, font: { size: 10 } }
          },
          y: {
            grid: { color: gridColor },
            ticks: {
              color: textColor,
              font: { size: 10 },
              callback: (val) => {
                if (isVal) {
                  return this.state.notation === 'lakh_crore'
                    ? (val >= 10000000 ? `${(val/10000000).toFixed(1)}Cr` : `${(val/100000).toFixed(0)}L`)
                    : `${(val/1000000).toFixed(1)}M`;
                }
                return `${val} MT`;
              }
            }
          }
        }
      },
      plugins: [this.getDataLabelsPlugin('daily')]
    });
  },

  /**
   * 6. Render Present MTD vs LMTD Comparison Grouped Bar Chart (Sales Target BAR + Actual Sales + Collection + Data Labels)
   */
  renderSixMonthTrendChart() {
    const ctx = document.getElementById('sixMonthTrendChart');
    if (!ctx) return;

    const isDark = this.state.theme === 'dark';
    const gridColor = isDark ? '#1E293B' : '#E2E8F0';
    const textColor = isDark ? '#94A3B8' : '#475569';

    const labels = DASHBOARD_MOCK.sixMonthTrend.map(m => m.month);
    const targetSales = DASHBOARD_MOCK.sixMonthTrend.map(m => m.salesTarget);
    const actualSales = DASHBOARD_MOCK.sixMonthTrend.map(m => m.actualSales);
    const actualColl = DASHBOARD_MOCK.sixMonthTrend.map(m => m.actualColl);

    if (this.charts.sixMonthTrend) {
      this.charts.sixMonthTrend.destroy();
    }

    this.charts.sixMonthTrend = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Sales Target Budget',
            data: targetSales,
            backgroundColor: 'rgba(245, 158, 11, 0.85)',
            borderColor: '#D97706',
            borderWidth: 1,
            borderRadius: 5,
            order: 1
          },
          {
            label: 'Actual Sales Supplied',
            data: actualSales,
            backgroundColor: 'rgba(16, 185, 129, 0.82)',
            borderColor: '#10B981',
            borderWidth: 1,
            borderRadius: 5,
            order: 2
          },
          {
            label: 'Cash Realized (Collection)',
            data: actualColl,
            backgroundColor: 'rgba(6, 182, 212, 0.82)',
            borderColor: '#06B6D4',
            borderWidth: 1,
            borderRadius: 5,
            order: 3
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 22 } },
        plugins: {
          legend: {
            position: 'top',
            labels: { color: textColor, font: { size: 11 } }
          },
          tooltip: {
            callbacks: {
              label: (item) => `${item.dataset.label}: ${FMCGMath.formatCurrency(item.raw, this.state.notation)}`
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: textColor, font: { size: 11, weight: '600' } } },
          y: {
            grace: '12%',
            grid: { color: gridColor },
            ticks: {
              color: textColor,
              callback: (val) => FMCGMath.formatCurrency(val, this.state.notation)
            }
          }
        }
      },
      plugins: [this.getDataLabelsPlugin('bar')]
    });
  },

  /**
   * 7. Render Category Share Donut Chart (with Slice % & Legend % Data Labels)
   */
  renderCategoryShareChart() {
    const ctx = document.getElementById('categoryShareChart');
    if (!ctx) return;

    const isDark = this.state.theme === 'dark';
    const textColor = isDark ? '#94A3B8' : '#475569';

    const labels = DASHBOARD_MOCK.categories.map(c => `${c.name} (${c.sharePct.toFixed(1)}%)`);
    const dataValues = DASHBOARD_MOCK.categories.map(c => c.sharePct);
    const colors = DASHBOARD_MOCK.categories.map(c => c.color);

    if (this.charts.categoryShare) {
      this.charts.categoryShare.destroy();
    }

    this.charts.categoryShare = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data: dataValues,
          backgroundColor: colors,
          borderWidth: 2,
          borderColor: isDark ? '#0F172A' : '#FFFFFF'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
            labels: { color: textColor, font: { size: 11 }, boxWidth: 12 }
          },
          tooltip: {
            callbacks: {
              label: (item) => `${item.label}`
            }
          }
        },
        cutout: '58%'
      },
      plugins: [this.getDataLabelsPlugin('doughnut')]
    });
  },

  /**
   * 8. Render Quick Glance Tables on Executive Overview
   */
  renderQuickGlanceTables() {
    const catBody = document.getElementById('quickCategoriesBody');
    const chnBody = document.getElementById('quickChannelsBody');
    if (!catBody || !chnBody) return;

    catBody.innerHTML = DASHBOARD_MOCK.categories.map(cat => {
      const cmp = Math.round((cat.lmtdValue || 0) * this.getComparisonDateWindows().scaleRatio);
      const gPct = FMCGMath.getGrowthPct(cat.mtdSalesValue, cmp);
      return `
      <tr class="clickable-row" onclick="DashboardApp.openCategoryDrawer('${cat.id}')">
        <td><span class="row-link">${cat.name}</span></td>
        <td>${FMCGMath.formatCurrency(cat.mtdTargetValue, this.state.notation)}</td>
        <td style="font-weight:700;">${FMCGMath.formatCurrency(cat.mtdSalesValue, this.state.notation)}</td>
        <td><span class="badge ${cat.salesAchPct >= 95 ? 'badge-emerald' : 'badge-amber'}">${cat.salesAchPct.toFixed(1)}%</span></td>
        <td style="color:${gPct >= 0 ? 'var(--color-emerald)' : 'var(--color-rose)'}; font-weight:600;">
          ${FMCGMath.formatPercent(gPct, true)}
        </td>
      </tr>
    `;
    }).join('');

    chnBody.innerHTML = DASHBOARD_MOCK.channels.map(ch => `
      <tr class="clickable-row" onclick="DashboardApp.openChannelDrawer('${ch.id}')">
        <td><span class="row-link">${ch.name}</span></td>
        <td><span class="badge ${ch.salesAchPct >= 95 ? 'badge-emerald' : 'badge-amber'}">${ch.salesAchPct.toFixed(1)}%</span></td>
        <td><span class="badge ${ch.collAchPct >= 95 ? 'badge-cyan' : 'badge-amber'}">${ch.collAchPct.toFixed(1)}%</span></td>
        <td style="font-weight:600;">${ch.collEfficiency.toFixed(1)}%</td>
        <td style="color:var(--color-rose); font-weight:700;">${FMCGMath.formatCurrency(ch.closingDue, this.state.notation)}</td>
      </tr>
    `).join('');
  },

  /**
   * 9. Render Product Category Table (Value & Volume Coordinated Side-by-Side)
   */
  renderCategoriesTable() {
    const tbody = document.getElementById('categoriesTableBody');
    const tfoot = document.getElementById('categoriesTableFoot');
    if (!tbody || !tfoot) return;

    const scaleRatio = this.getComparisonDateWindows().scaleRatio;
    tbody.innerHTML = DASHBOARD_MOCK.categories.map(cat => {
      const cmp = Math.round((cat.lmtdValue || 0) * scaleRatio);
      const gPct = FMCGMath.getGrowthPct(cat.mtdSalesValue, cmp);
      return `
      <tr class="clickable-row" onclick="DashboardApp.openCategoryDrawer('${cat.id}')">
        <td>
          <div style="display:flex; align-items:center; gap:0.5rem;">
            <span style="width:10px; height:10px; border-radius:50%; background:${cat.color}; flex-shrink:0;"></span>
            <span class="row-link" style="font-size:0.875rem;">${cat.name}</span>
          </div>
        </td>
        <td>${FMCGMath.formatCurrency(cat.monthlyTargetValue, this.state.notation)}</td>
        <td>${FMCGMath.formatCurrency(cat.mtdTargetValue, this.state.notation)}</td>
        <td style="font-weight:700; color:var(--color-emerald);">${FMCGMath.formatCurrency(cat.mtdSalesValue, this.state.notation)}</td>
        <td><span class="badge ${cat.salesAchPct >= 95 ? 'badge-emerald' : 'badge-amber'}">${cat.salesAchPct.toFixed(1)}%</span></td>
        <td style="color:${gPct >= 0 ? 'var(--color-emerald)' : 'var(--color-rose)'}; font-weight:600;">
          ${FMCGMath.formatPercent(gPct, true)}
        </td>

        <td>${cat.monthlyTargetVolumePrimary.toLocaleString()}</td>
        <td>${Math.round(cat.mtdTargetVolumePrimary).toLocaleString()}</td>
        <td style="font-weight:700; color:var(--color-blue);">${cat.mtdVolumePrimary.toLocaleString()}</td>
        <td><span class="badge ${cat.volumeAchPct >= 95 ? 'badge-blue' : 'badge-amber'}">${cat.volumeAchPct.toFixed(1)}%</span></td>
        <td><span class="badge" style="background:var(--bg-subtle);">${cat.unitInfo.primaryUnit}</span></td>

        <td><span class="badge badge-blue">${cat.sharePct}%</span></td>
        <td>
          <button class="btn-action" style="font-size:0.725rem; padding:0.25rem 0.5rem;" onclick="event.stopPropagation(); DashboardApp.openCategoryDrawer('${cat.id}')">
            Drill-down →
          </button>
        </td>
      </tr>
    `;
    }).join('');

    // Totals Row
    const totals = DASHBOARD_MOCK.companyTotals;
    const growth = this.getCompanyGrowthMetrics();
    tfoot.innerHTML = `
      <tr>
        <th>TOTAL (All Categories)</th>
        <th>${FMCGMath.formatCurrency(totals.monthlySalesTargetValue, this.state.notation)}</th>
        <th>${FMCGMath.formatCurrency(totals.mtdSalesTargetValue, this.state.notation)}</th>
        <th style="color:var(--color-emerald);">${FMCGMath.formatCurrency(totals.actualSalesValue, this.state.notation)}</th>
        <th><span class="badge ${totals.salesAchPct >= 95 ? 'badge-emerald' : 'badge-amber'}">${totals.salesAchPct.toFixed(1)}%</span></th>
        <th style="color:${growth.salesGrowthPct >= 0 ? 'var(--color-emerald)' : 'var(--color-rose)'};">${FMCGMath.formatPercent(growth.salesGrowthPct, true)}</th>
        <th>-</th>
        <th>-</th>
        <th style="color:var(--color-blue);">${totals.actualVolumeMT.toFixed(1)} MT</th>
        <th>-</th>
        <th>MT Equiv</th>
        <th>100.0%</th>
        <th>-</th>
      </tr>
    `;
  },

  /**
   * 10. Render Channel Performance Table
   */
  renderChannelsTable() {
    const tbody = document.getElementById('channelsTableBody');
    const tfoot = document.getElementById('channelsTableFoot');
    if (!tbody || !tfoot) return;

    tbody.innerHTML = DASHBOARD_MOCK.channels.map(ch => `
      <tr class="clickable-row" onclick="DashboardApp.openChannelDrawer('${ch.id}')">
        <td><span class="row-link" style="font-size:0.875rem;">${ch.name}</span></td>
        <td>${FMCGMath.formatCurrency(ch.monthlySalesTarget, this.state.notation)}</td>
        <td style="font-weight:700; color:var(--color-emerald);">${FMCGMath.formatCurrency(ch.mtdSales, this.state.notation)}</td>
        <td><span class="badge ${ch.salesAchPct >= 95 ? 'badge-emerald' : 'badge-amber'}">${ch.salesAchPct.toFixed(1)}%</span></td>
        <td style="font-weight:600; color:var(--color-blue);">${ch.mtdVolumeMT.toFixed(1)} MT</td>

        <td>${FMCGMath.formatCurrency(ch.monthlyCollTarget, this.state.notation)}</td>
        <td style="font-weight:700; color:var(--color-cyan);">${FMCGMath.formatCurrency(ch.mtdCollection, this.state.notation)}</td>
        <td><span class="badge ${ch.collAchPct >= 95 ? 'badge-cyan' : 'badge-amber'}">${ch.collAchPct.toFixed(1)}%</span></td>
        <td style="font-weight:600;">${ch.collEfficiency.toFixed(1)}%</td>

        <td>${FMCGMath.formatCurrency(ch.openingDue, this.state.notation)}</td>
        <td style="color:var(--color-rose); font-weight:700;">${FMCGMath.formatCurrency(ch.closingDue, this.state.notation)}</td>
        <td style="color:var(--color-rose);">${FMCGMath.formatCurrency(ch.overdue30, this.state.notation)}</td>
        <td>
          <button class="btn-action" style="font-size:0.725rem; padding:0.25rem 0.5rem;" onclick="event.stopPropagation(); DashboardApp.openChannelDrawer('${ch.id}')">
            Details →
          </button>
        </td>
      </tr>
    `).join('');

    // Channel Totals Row
    const totals = DASHBOARD_MOCK.companyTotals;
    tfoot.innerHTML = `
      <tr>
        <th>TOTAL (All Channels)</th>
        <th>${FMCGMath.formatCurrency(totals.monthlySalesTargetValue, this.state.notation)}</th>
        <th style="color:var(--color-emerald);">${FMCGMath.formatCurrency(totals.actualSalesValue, this.state.notation)}</th>
        <th><span class="badge ${totals.salesAchPct >= 95 ? 'badge-emerald' : 'badge-amber'}">${totals.salesAchPct.toFixed(1)}%</span></th>
        <th style="color:var(--color-blue);">${totals.actualVolumeMT.toFixed(1)} MT</th>

        <th>${FMCGMath.formatCurrency(totals.monthlyCollTargetValue, this.state.notation)}</th>
        <th style="color:var(--color-cyan);">${FMCGMath.formatCurrency(totals.actualCollectionValue, this.state.notation)}</th>
        <th><span class="badge ${totals.collAchPct >= 95 ? 'badge-cyan' : 'badge-amber'}">${totals.collAchPct.toFixed(1)}%</span></th>
        <th>${totals.collEfficiency.toFixed(1)}%</th>

        <th>${FMCGMath.formatCurrency(totals.openingReceivables, this.state.notation)}</th>
        <th style="color:var(--color-rose);">${FMCGMath.formatCurrency(totals.closingReceivables, this.state.notation)}</th>
        <th style="color:var(--color-rose);">${FMCGMath.formatCurrency(totals.overdue30Plus, this.state.notation)}</th>
        <th>-</th>
      </tr>
    `;
  },

  /**
   * 11. Render Collection & Recovery Tracker View
   */
  renderCollectionRecoveryTable() {
    this.renderChannelComparisonChart();

    // Render 5-Branch Poloxy Receipt Approval 1 Table
    const brBody = document.getElementById('branchCollectionBody');
    const brFoot = document.getElementById('branchCollectionFoot');
    const exclBadge = document.getElementById('branchCollExclBadge');
    const exclBox = document.getElementById('branchCollExcludedBox');
    const branches = DASHBOARD_MOCK.collections?.byBranch || [];
    const exclList = DASHBOARD_MOCK.collections?.excludedEntries || [];
    if (brBody && brFoot) {
      brBody.innerHTML = branches.map(b => `
        <tr>
          <td style="font-weight:700;">${b.branchName}</td>
          <td style="color:var(--color-emerald);">${FMCGMath.formatCurrency(b.salesMtd, this.state.notation)}</td>
          <td style="font-weight:700; color:var(--color-cyan);">${FMCGMath.formatCurrency(b.mtdColl, this.state.notation)}</td>
          <td>${FMCGMath.formatCurrency(b.lmtdColl, this.state.notation)}</td>
          <td style="color:${b.collGrowthPct >= 0 ? 'var(--color-emerald)' : 'var(--color-rose)'}; font-weight:700;">
            ${FMCGMath.formatPercent(b.collGrowthPct, true)}
          </td>
          <td><span class="badge ${b.collEfficiency >= 90 ? 'badge-emerald' : 'badge-amber'}">${b.collEfficiency.toFixed(1)}%</span></td>
          <td>${b.receiptCount.toLocaleString()}</td>
        </tr>
      `).join('');
      const tot = DASHBOARD_MOCK.companyTotals;
      const totReceipts = branches.reduce((s, b) => s + (b.receiptCount || 0), 0);
      brFoot.innerHTML = `
        <tr>
          <th>TOTAL (5 Branches)</th>
          <th style="color:var(--color-emerald);">${FMCGMath.formatCurrency(tot.actualSalesValue, this.state.notation)}</th>
          <th style="color:var(--color-cyan);">${FMCGMath.formatCurrency(tot.actualCollectionValue, this.state.notation)}</th>
          <th>${FMCGMath.formatCurrency(tot.lmtdCollectionValue, this.state.notation)}</th>
          <th style="color:${tot.collGrowthPct >= 0 ? 'var(--color-emerald)' : 'var(--color-rose)'};">${FMCGMath.formatPercent(tot.collGrowthPct, true)}</th>
          <th><span class="badge ${tot.collEfficiency >= 90 ? 'badge-emerald' : 'badge-amber'}">${tot.collEfficiency.toFixed(1)}%</span></th>
          <th>${totReceipts.toLocaleString()}</th>
        </tr>
      `;
    }
    if (exclBadge) {
      exclBadge.textContent = `Rent/Non-Coll Excl: ${exclList.length} (${FMCGMath.formatCurrency(DASHBOARD_MOCK.metadata?.excludedCollVal || 0, this.state.notation)})`;
    }
    if (exclBox) {
      if (exclList.length > 0) {
        exclBox.style.display = 'block';
        exclBox.innerHTML = `<strong>🛡️ Excluded Non-Collection / Rent Vouchers (${exclList.length}):</strong> ` +
          exclList.map(e => `${e.date} • ${e.branch} • <em>${e.particular}</em> (<strong>${FMCGMath.formatCurrency(e.amount, this.state.notation)}</strong> — ${e.reason})`).join(' | ');
      } else {
        exclBox.style.display = 'none';
      }
    }

    // Render 5-Branch Poloxy Receivable Balance (dor) Matrix & Top 15 Receivable Parties
    const recBrBody = document.getElementById('branchReceivableBody');
    const recBrFoot = document.getElementById('branchReceivableFoot');
    const topRecBody = document.getElementById('topReceivablePartiesBody');
    const recBranches = DASHBOARD_MOCK.receivables?.byBranch || [];
    const topRecParties = DASHBOARD_MOCK.receivables?.topParties || [];
    if (recBrBody && recBrFoot) {
      recBrBody.innerHTML = recBranches.map(b => `
        <tr>
          <td style="font-weight:700;">${b.branchName}</td>
          <td>${FMCGMath.formatCurrency(b.openingNet, this.state.notation)}</td>
          <td style="font-weight:700; color:var(--color-rose);">${FMCGMath.formatCurrency(b.closingNet, this.state.notation)}</td>
          <td style="font-weight:700;">${FMCGMath.formatCurrency(b.grossDue, this.state.notation)}</td>
          <td style="color:var(--color-emerald);">${FMCGMath.formatCurrency(b.advanceCr, this.state.notation)}</td>
          <td style="color:var(--color-amber); font-weight:700;">${FMCGMath.formatCurrency(b.overdue30, this.state.notation)}</td>
          <td>${(b.partyCount || 0).toLocaleString()}</td>
        </tr>
      `).join('');
      const tot = DASHBOARD_MOCK.companyTotals;
      const totParties = recBranches.reduce((s, b) => s + (b.partyCount || 0), 0);
      recBrFoot.innerHTML = `
        <tr>
          <th>TOTAL (SUNDRY DEBTORS)</th>
          <th>${FMCGMath.formatCurrency(tot.openingReceivables, this.state.notation)}</th>
          <th style="color:var(--color-rose);">${FMCGMath.formatCurrency(tot.closingReceivables, this.state.notation)}</th>
          <th>${FMCGMath.formatCurrency(tot.grossReceivablesDue || 0, this.state.notation)}</th>
          <th style="color:var(--color-emerald);">${FMCGMath.formatCurrency(tot.customerAdvancesCr || 0, this.state.notation)}</th>
          <th style="color:var(--color-amber);">${FMCGMath.formatCurrency(tot.overdue30Plus || 0, this.state.notation)}</th>
          <th>${totParties.toLocaleString()}</th>
        </tr>
      `;
    }
    if (topRecBody) {
      topRecBody.innerHTML = topRecParties.slice(0, 15).map((p, i) => `
        <tr>
          <td><strong>#${i + 1}</strong></td>
          <td style="font-weight:600;">${p.name}</td>
          <td><span class="badge badge-blue">${p.branchName}</span></td>
          <td style="font-size:0.75rem; color:var(--text-muted);">${p.group || p.channelName}</td>
          <td>${FMCGMath.formatCurrency(p.opening, this.state.notation)}</td>
          <td style="font-weight:700; color:var(--color-rose);">${FMCGMath.formatCurrency(p.grossDue, this.state.notation)}</td>
          <td style="color:var(--color-amber); font-weight:600;">${FMCGMath.formatCurrency(p.overdue30, this.state.notation)}</td>
        </tr>
      `).join('');
    }

    const tbody = document.getElementById('recoveryTableBody');
    const tfoot = document.getElementById('recoveryTableFoot');
    if (!tbody || !tfoot) return;

    tbody.innerHTML = DASHBOARD_MOCK.channels.map(ch => {
      const riskBadge = ch.riskLevel === 'Low' ? 'badge-emerald' : (ch.riskLevel === 'Moderate' ? 'badge-amber' : 'badge-rose');
      return `
        <tr class="clickable-row" onclick="DashboardApp.openChannelDrawer('${ch.id}')">
          <td><span class="row-link" style="font-size:0.875rem;">${ch.name}</span></td>
          <td>${FMCGMath.formatCurrency(ch.openingDue, this.state.notation)}</td>
          <td style="color:var(--color-emerald); font-weight:600;">${FMCGMath.formatCurrency(ch.mtdSales, this.state.notation)}</td>
          <td>${FMCGMath.formatCurrency(ch.mtdCollTarget, this.state.notation)}</td>
          <td style="color:var(--color-cyan); font-weight:700;">${FMCGMath.formatCurrency(ch.mtdCollection, this.state.notation)}</td>
          <td style="color:var(--color-rose); font-weight:700;">${FMCGMath.formatCurrency(ch.closingDue, this.state.notation)}</td>
          <td style="font-weight:700; color:${ch.netGap > 0 ? 'var(--color-amber)' : 'var(--color-emerald)'};">
            ${ch.netGap > 0 ? '+' : ''}${FMCGMath.formatCurrency(ch.netGap, this.state.notation)}
          </td>
          <td><span class="badge ${ch.collAchPct >= 95 ? 'badge-cyan' : 'badge-amber'}">${ch.collAchPct.toFixed(1)}%</span></td>
          <td>${FMCGMath.formatCurrency(ch.aging.b0_30, this.state.notation)}</td>
          <td style="color:var(--color-amber);">${FMCGMath.formatCurrency(ch.aging.b31_60, this.state.notation)}</td>
          <td style="color:var(--color-rose); font-weight:600;">${FMCGMath.formatCurrency(ch.aging.b61_90 + ch.aging.b90Plus, this.state.notation)}</td>
          <td><span class="badge ${riskBadge}">${ch.riskLevel}</span></td>
        </tr>
      `;
    }).join('');

    // Matrix Totals Row
    const totals = DASHBOARD_MOCK.companyTotals;
    const totalAging0_30 = DASHBOARD_MOCK.channels.reduce((sum, ch) => sum + ch.aging.b0_30, 0);
    const totalAging31_60 = DASHBOARD_MOCK.channels.reduce((sum, ch) => sum + ch.aging.b31_60, 0);
    const totalAging60Plus = DASHBOARD_MOCK.channels.reduce((sum, ch) => sum + (ch.aging.b61_90 + ch.aging.b90Plus), 0);

    tfoot.innerHTML = `
      <tr>
        <th>TOTAL (Company Balance)</th>
        <th>${FMCGMath.formatCurrency(totals.openingReceivables, this.state.notation)}</th>
        <th style="color:var(--color-emerald);">${FMCGMath.formatCurrency(totals.actualSalesValue, this.state.notation)}</th>
        <th>${FMCGMath.formatCurrency(totals.mtdCollTargetValue, this.state.notation)}</th>
        <th style="color:var(--color-cyan);">${FMCGMath.formatCurrency(totals.actualCollectionValue, this.state.notation)}</th>
        <th style="color:var(--color-rose);">${FMCGMath.formatCurrency(totals.closingReceivables, this.state.notation)}</th>
        <th style="color:${totals.netCollectionGap > 0 ? 'var(--color-amber)' : 'var(--color-emerald)'};">+${FMCGMath.formatCurrency(totals.netCollectionGap, this.state.notation)}</th>
        <th><span class="badge ${totals.collAchPct >= 95 ? 'badge-cyan' : 'badge-amber'}">${totals.collAchPct.toFixed(1)}%</span></th>
        <th>${FMCGMath.formatCurrency(totalAging0_30, this.state.notation)}</th>
        <th style="color:var(--color-amber);">${FMCGMath.formatCurrency(totalAging31_60, this.state.notation)}</th>
        <th style="color:var(--color-rose);">${FMCGMath.formatCurrency(totalAging60Plus, this.state.notation)}</th>
        <th>Reconciled</th>
      </tr>
    `;
  },

  /**
   * Dual Bar Chart: Sales vs Collection Comparison
   */
  renderChannelComparisonChart() {
    const ctx = document.getElementById('channelCollComparisonChart');
    if (!ctx) return;

    const isDark = this.state.theme === 'dark';
    const gridColor = isDark ? '#1E293B' : '#E2E8F0';
    const textColor = isDark ? '#94A3B8' : '#475569';

    const labels = DASHBOARD_MOCK.channels.map(c => c.name);
    const salesData = DASHBOARD_MOCK.channels.map(c => c.mtdSales);
    const collData = DASHBOARD_MOCK.channels.map(c => c.mtdCollection);

    if (this.charts.channelComparison) {
      this.charts.channelComparison.destroy();
    }

    this.charts.channelComparison = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'MTD Sales (Supply)',
            data: salesData,
            backgroundColor: 'rgba(16, 185, 129, 0.8)',
            borderColor: '#10B981',
            borderRadius: 4
          },
          {
            label: 'MTD Actual Collection (Realized)',
            data: collData,
            backgroundColor: 'rgba(6, 182, 212, 0.8)',
            borderColor: '#06B6D4',
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 22 } },
        plugins: {
          legend: { position: 'top', labels: { color: textColor, font: { size: 11 } } },
          tooltip: {
            callbacks: {
              label: (item) => `${item.dataset.label}: ${FMCGMath.formatCurrency(item.raw, this.state.notation)}`
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: textColor, font: { size: 10 } } },
          y: {
            grace: '12%',
            grid: { color: gridColor },
            ticks: {
              color: textColor,
              callback: (val) => FMCGMath.formatCurrency(val, this.state.notation)
            }
          }
        }
      },
      plugins: [this.getDataLabelsPlugin('bar')]
    });
  },

  /**
   * 12. Render Salesperson Leaderboard Table (All 12 Officers Reconciled)
   */
  renderSalespersonsTable() {
    const tbody = document.getElementById('salespersonTableBody');
    const tfoot = document.getElementById('salespersonTableFoot');
    const emptyState = document.getElementById('salespersonEmptyState');
    if (!tbody || !tfoot) return;

    let list = DASHBOARD_MOCK.salespersons;
    if (this.state.spChannel !== 'all') {
      list = list.filter(sp => sp.channelId === this.state.spChannel);
    }
    if (this.state.spSearch.trim()) {
      const q = this.state.spSearch.toLowerCase();
      list = list.filter(sp => sp.name.toLowerCase().includes(q) || sp.code.toLowerCase().includes(q) || sp.territory.toLowerCase().includes(q));
    }

    if (list.length === 0) {
      tbody.innerHTML = '';
      tfoot.innerHTML = '';
      if (emptyState) emptyState.style.display = 'block';
      return;
    }

    if (emptyState) emptyState.style.display = 'none';

    tbody.innerHTML = list.map((sp, idx) => `
      <tr class="clickable-row" onclick="DashboardApp.openSalespersonDrawer('${sp.id}')">
        <td style="font-weight:800; color:var(--text-dim);">${sp.rank}</td>
        <td>
          <div style="display:flex; align-items:center; gap:0.625rem;">
            <div style="width:32px; height:32px; border-radius:50%; background:var(--bg-subtle); border:1px solid var(--border-card); display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.75rem; color:var(--color-indigo); flex-shrink:0;">
              ${sp.avatar}
            </div>
            <div>
              <span class="row-link" style="font-size:0.875rem;">${sp.name}</span>
              <div style="font-size:0.6875rem; color:var(--text-muted);">${sp.code}</div>
            </div>
          </div>
        </td>
        <td>
          <div style="font-weight:600;">${sp.channelName}</div>
          <div style="font-size:0.6875rem; color:var(--text-muted);">${sp.territory}</div>
        </td>
        <td><span class="badge" style="background:var(--bg-subtle);">${sp.depotName.split(' ')[0]}</span></td>

        <td>${FMCGMath.formatCurrency(sp.mtdSalesTarget, this.state.notation)}</td>
        <td style="font-weight:700; color:var(--color-emerald);">${FMCGMath.formatCurrency(sp.mtdSales, this.state.notation)}</td>
        <td><span class="badge ${sp.salesAchPct >= 95 ? 'badge-emerald' : 'badge-amber'}">${sp.salesAchPct.toFixed(1)}%</span></td>

        <td>${FMCGMath.formatCurrency(sp.mtdCollTarget, this.state.notation)}</td>
        <td style="font-weight:700; color:var(--color-cyan);">${FMCGMath.formatCurrency(sp.mtdCollection, this.state.notation)}</td>
        <td><span class="badge ${sp.collAchPct >= 95 ? 'badge-cyan' : 'badge-amber'}">${sp.collAchPct.toFixed(1)}%</span></td>

        <td style="color:var(--color-rose); font-weight:700;">${FMCGMath.formatCurrency(sp.closingDue, this.state.notation)}</td>
        <td style="color:${sp.overduePct > 15 ? 'var(--color-rose)' : 'var(--text-muted)'}; font-weight:600;">${sp.overduePct}%</td>
        <td><span class="badge ${sp.pace.badgeClass}">${sp.pace.label}</span></td>
        <td>
          <button class="btn-action" style="font-size:0.725rem; padding:0.25rem 0.5rem;" onclick="event.stopPropagation(); DashboardApp.openSalespersonDrawer('${sp.id}')">
            Dossier →
          </button>
        </td>
      </tr>
    `).join('');

    // Leaderboard Totals Row (Covers 100% of Company Portfolio)
    const totals = DASHBOARD_MOCK.companyTotals;
    const isFiltered = (this.state.spChannel !== 'all' || this.state.spSearch.trim() !== '');

    tfoot.innerHTML = `
      <tr>
        <th>-</th>
        <th>${isFiltered ? 'FILTERED TOTAL' : 'GRAND TOTAL (All 12 Officers)'}</th>
        <th>${isFiltered ? `${list.length} Officers Shown` : 'Nationwide Sales Team'}</th>
        <th>-</th>
        <th>${FMCGMath.formatCurrency(list.reduce((a, b) => a + b.mtdSalesTarget, 0), this.state.notation)}</th>
        <th style="color:var(--color-emerald);">${FMCGMath.formatCurrency(list.reduce((a, b) => a + b.mtdSales, 0), this.state.notation)}</th>
        <th><span class="badge badge-emerald">${(list.reduce((a, b) => a + b.mtdSales, 0) / (list.reduce((a, b) => a + b.mtdSalesTarget, 0) || 1) * 100).toFixed(1)}%</span></th>
        <th>${FMCGMath.formatCurrency(list.reduce((a, b) => a + b.mtdCollTarget, 0), this.state.notation)}</th>
        <th style="color:var(--color-cyan);">${FMCGMath.formatCurrency(list.reduce((a, b) => a + b.mtdCollection, 0), this.state.notation)}</th>
        <th><span class="badge badge-cyan">${(list.reduce((a, b) => a + b.mtdCollection, 0) / (list.reduce((a, b) => a + b.mtdCollTarget, 0) || 1) * 100).toFixed(1)}%</span></th>
        <th style="color:var(--color-rose);">${FMCGMath.formatCurrency(list.reduce((a, b) => a + b.closingDue, 0), this.state.notation)}</th>
        <th>-</th>
        <th>${isFiltered ? 'Filtered' : '100% Reconciled'}</th>
        <th>-</th>
      </tr>
    `;
  },

  filterSalespersons() {
    const searchInput = document.getElementById('spSearchInput');
    const chSelect = document.getElementById('spChannelFilter');
    if (searchInput) this.state.spSearch = searchInput.value;
    if (chSelect) this.state.spChannel = chSelect.value;
    this.renderSalespersonsTable();
  },

  resetSpFilters() {
    this.state.spSearch = '';
    this.state.spChannel = 'all';
    const sInput = document.getElementById('spSearchInput');
    const cSelect = document.getElementById('spChannelFilter');
    if (sInput) sInput.value = '';
    if (cSelect) cSelect.value = 'all';
    this.renderSalespersonsTable();
  },

  /**
   * =========================================================================
   * SLIDE-OVER DRAWER MODAL IMPLEMENTATIONS (ACCESSIBLE & FOCUS TRAPPED)
   * =========================================================================
   */

  openCategoryDrawer(categoryId) {
    this.state.previousFocusElement = document.activeElement;
    const cat = DASHBOARD_MOCK.categories.find(c => c.id === categoryId);
    if (!cat) return;

    this.state.activeDrawerData = { type: 'category', data: cat };
    const breadcrumb = document.getElementById('drawerBreadcrumb');
    const title = document.getElementById('drawerTitle');
    const body = document.getElementById('drawerBody');

    breadcrumb.textContent = `Overview > Product Categories > ${cat.name}`;
    title.innerHTML = `
      <div style="display:flex; align-items:center; gap:0.5rem;">
        <span style="display:inline-block; width:12px; height:12px; border-radius:50%; background:${cat.color};"></span>
        ${cat.name} Category Drill-Down
      </div>
    `;

    body.innerHTML = `
      <!-- Scorecard -->
      <div style="background:var(--bg-subtle); border:1px solid var(--border-card); border-radius:0.75rem; padding:1rem; display:grid; grid-template-columns:repeat(2, 1fr); gap:0.75rem;">
        <div>
          <span style="font-size:0.725rem; color:var(--text-muted); text-transform:uppercase;">MTD Sales Value</span>
          <div style="font-size:1.25rem; font-weight:800; color:var(--color-emerald);">${FMCGMath.formatCurrency(cat.mtdSalesValue, this.state.notation)}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">Target: ${FMCGMath.formatCurrency(cat.mtdTargetValue, this.state.notation)} (${cat.salesAchPct.toFixed(1)}%)</div>
        </div>
        <div>
          <span style="font-size:0.725rem; color:var(--text-muted); text-transform:uppercase;">MTD Volume Supplied</span>
          <div style="font-size:1.25rem; font-weight:800; color:var(--color-blue);">${cat.mtdVolumePrimary.toLocaleString()} ${cat.unitInfo.primaryUnit}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">${cat.mtdVolumeMT.toFixed(1)} Metric Tons (MT)</div>
        </div>
      </div>

      <!-- Channel Breakdown for this Category -->
      <div>
        <h3 style="font-size:0.875rem; font-weight:700; margin-bottom:0.5rem;">Channel-wise Distribution</h3>
        <div class="table-responsive">
          <table class="enterprise-table">
            <thead>
              <tr>
                <th>Channel</th>
                <th>Sales Generated</th>
                <th>Volume (${cat.unitInfo.primaryUnit})</th>
                <th>Volume (MT)</th>
                <th>Share %</th>
              </tr>
            </thead>
            <tbody>
              ${cat.channelSplit.map(cs => `
                <tr>
                  <td style="font-weight:600;">${cs.channelName}</td>
                  <td style="font-weight:700; color:var(--color-emerald);">${FMCGMath.formatCurrency(cs.sales, this.state.notation)}</td>
                  <td>${cs.volumePrimary.toLocaleString()}</td>
                  <td>${cs.volumeMT.toFixed(1)} MT</td>
                  <td><span class="badge badge-blue">${cs.share}%</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Top Performing SKUs -->
      <div>
        <h3 style="font-size:0.875rem; font-weight:700; margin-bottom:0.5rem;">Top Contributing SKUs</h3>
        <div class="table-responsive">
          <table class="enterprise-table">
            <thead>
              <tr>
                <th>SKU Description</th>
                <th>Sales Value</th>
                <th>Volume (${cat.unitInfo.primaryUnit})</th>
                <th>MT Equiv</th>
                <th>Growth</th>
              </tr>
            </thead>
            <tbody>
              ${cat.topSkus.map(sku => `
                <tr>
                  <td style="font-weight:600;">${sku.name}</td>
                  <td>${FMCGMath.formatCurrency(sku.sales, this.state.notation)}</td>
                  <td>${sku.volumePrimary.toLocaleString()}</td>
                  <td>${sku.volumeMT.toFixed(1)} MT</td>
                  <td style="color:${sku.growth >= 0 ? 'var(--color-emerald)' : 'var(--color-rose)'}; font-weight:700;">
                    ${FMCGMath.formatPercent(sku.growth, true)}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Actions -->
      <div style="display:flex; justify-content:flex-end; gap:0.5rem; margin-top:1rem;">
        <button class="btn-action" onclick="DashboardApp.exportCurrentDrawerData()">📥 Export Category Data</button>
      </div>
    `;

    this.showDrawer();
  },

  openChannelDrawer(channelId) {
    this.state.previousFocusElement = document.activeElement;
    const ch = DASHBOARD_MOCK.channels.find(c => c.id === channelId);
    if (!ch) return;

    this.state.activeDrawerData = { type: 'channel', data: ch };
    const breadcrumb = document.getElementById('drawerBreadcrumb');
    const title = document.getElementById('drawerTitle');
    const body = document.getElementById('drawerBody');

    breadcrumb.textContent = `Overview > Channel Performance > ${ch.name}`;
    title.innerHTML = `${ch.name} Channel Deep-Dive`;

    body.innerHTML = `
      <!-- Scorecard -->
      <div style="background:var(--bg-subtle); border:1px solid var(--border-card); border-radius:0.75rem; padding:1rem; display:grid; grid-template-columns:repeat(3, 1fr); gap:0.75rem;">
        <div>
          <span style="font-size:0.6875rem; color:var(--text-muted); text-transform:uppercase;">MTD Sales</span>
          <div style="font-size:1.125rem; font-weight:800; color:var(--color-emerald);">${FMCGMath.formatCurrency(ch.mtdSales, this.state.notation)}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">${ch.salesAchPct.toFixed(1)}% Ach</div>
        </div>
        <div>
          <span style="font-size:0.6875rem; color:var(--text-muted); text-transform:uppercase;">MTD Realized</span>
          <div style="font-size:1.125rem; font-weight:800; color:var(--color-cyan);">${FMCGMath.formatCurrency(ch.mtdCollection, this.state.notation)}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">${ch.collAchPct.toFixed(1)}% Ach</div>
        </div>
        <div>
          <span style="font-size:0.6875rem; color:var(--text-muted); text-transform:uppercase;">Closing Due</span>
          <div style="font-size:1.125rem; font-weight:800; color:var(--color-rose);">${FMCGMath.formatCurrency(ch.closingDue, this.state.notation)}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">Overdue: ${FMCGMath.formatCurrency(ch.overdue30, this.state.notation)}</div>
        </div>
      </div>

      <!-- Category Sales Mix in this Channel -->
      <div>
        <h3 style="font-size:0.875rem; font-weight:700; margin-bottom:0.5rem;">Category Sales Mix in ${ch.name}</h3>
        <div class="table-responsive">
          <table class="enterprise-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Sales Generated</th>
                <th>Volume (MT)</th>
                <th>Mix Share %</th>
              </tr>
            </thead>
            <tbody>
              ${ch.categorySplit.map(cs => `
                <tr>
                  <td style="font-weight:600;">${cs.categoryName}</td>
                  <td>${FMCGMath.formatCurrency(cs.sales, this.state.notation)}</td>
                  <td>${cs.volumeMT.toFixed(1)} MT</td>
                  <td><span class="badge badge-emerald">${cs.share}%</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Top Customer Accounts & Credit Aging -->
      <div>
        <h3 style="font-size:0.875rem; font-weight:700; margin-bottom:0.5rem;">Customer Accounts & Receivables Aging</h3>
        <div class="table-responsive">
          <table class="enterprise-table">
            <thead>
              <tr>
                <th>Customer Account</th>
                <th>Credit Limit</th>
                <th>MTD Sales</th>
                <th>Collection</th>
                <th>Closing Due</th>
                <th>Overdue >30d</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${ch.topAccounts.map(acc => `
                <tr>
                  <td style="font-weight:600;">${acc.name}</td>
                  <td>${FMCGMath.formatCurrency(acc.creditLimit, this.state.notation)}</td>
                  <td>${FMCGMath.formatCurrency(acc.mtdSales, this.state.notation)}</td>
                  <td style="color:var(--color-cyan);">${FMCGMath.formatCurrency(acc.mtdCollection, this.state.notation)}</td>
                  <td style="font-weight:700; color:var(--color-rose);">${FMCGMath.formatCurrency(acc.closingDue, this.state.notation)}</td>
                  <td style="color:${acc.overdue30 > 0 ? 'var(--color-rose)' : 'var(--text-muted)'};">${FMCGMath.formatCurrency(acc.overdue30, this.state.notation)}</td>
                  <td>
                    <span class="badge ${acc.riskStatus === 'Excellent' || acc.riskStatus === 'Good' || acc.riskStatus === 'LC Verified' ? 'badge-emerald' : (acc.riskStatus === 'Moderate' ? 'badge-amber' : 'badge-rose')}">
                      ${acc.riskStatus}
                    </span>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- GT Frozen Full Customer & SR / Incharge Roster (when available) -->
      ${ch.customerRoster && ch.customerRoster.length > 0 ? (() => {
        const inchargeCount = ch.customerRoster.filter(r => r.srName === 'Incharge').length;
        const srCount = ch.customerRoster.length - inchargeCount;
        return `
        <div style="margin-top:0.5rem;">
          <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.5rem; margin-bottom:0.5rem;">
            <h3 style="font-size:0.875rem; font-weight:700;">GT Frozen Customer &amp; SR / Incharge Roster (${ch.customerRoster.length})</h3>
            <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
              <span class="badge badge-amber">Incharge: ${inchargeCount}</span>
              <span class="badge badge-emerald">SR Assigned: ${srCount}</span>
            </div>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:0.5rem; align-items:center; margin-bottom:0.5rem;">
            <input type="text" id="gtRosterSearch" placeholder="Search customer, SR, incharge, region..." oninput="DashboardApp.filterGtFrozenRoster()" style="flex:1; min-width:180px; padding:0.4rem 0.65rem; border-radius:0.5rem; border:1px solid var(--border-card); background:var(--bg-subtle); color:var(--text-main); font-size:0.8rem;" />
            <select id="gtRosterFilter" onchange="DashboardApp.filterGtFrozenRoster()" style="padding:0.4rem 0.6rem; border-radius:0.5rem; border:1px solid var(--border-card); background:var(--bg-subtle); color:var(--text-main); font-size:0.8rem;">
              <option value="all">All (${ch.customerRoster.length})</option>
              <option value="incharge">Incharge Only (${inchargeCount})</option>
              <option value="sr">SR Assigned (${srCount})</option>
            </select>
          </div>
          <div class="table-responsive" style="max-height:360px; overflow-y:auto; border:1px solid var(--border-card); border-radius:0.5rem;">
            <table class="enterprise-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Customer (DB Name)</th>
                  <th>Region / Territory</th>
                  <th>SR Name</th>
                  <th>Incharge</th>
                  <th>Manager</th>
                  <th>Total Target</th>
                </tr>
              </thead>
              <tbody id="gtRosterTableBody">
                ${this.renderGtFrozenRosterRows(ch.customerRoster)}
              </tbody>
            </table>
          </div>
        </div>
        `;
      })() : ''}

      <!-- Actions -->
      <div style="display:flex; justify-content:flex-end; gap:0.5rem; margin-top:1rem; flex-wrap:wrap;">
        ${ch.customerRoster && ch.customerRoster.length > 0 ? `<button class="btn-action" onclick="DashboardApp.exportGtFrozenRoster()">📥 Export GT Frozen Roster (265)</button>` : ''}
        <button class="btn-action" onclick="DashboardApp.exportCurrentDrawerData()">📥 Export Channel Data</button>
      </div>
    `;

    this.showDrawer();
  },

  escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  renderGtFrozenRosterRows(roster) {
    if (!roster || roster.length === 0) {
      return `<tr><td colspan="7" style="text-align:center; color:var(--text-muted); padding:1rem;">No matching customers found.</td></tr>`;
    }
    return roster.map((r, idx) => {
      const isIncharge = r.srName === 'Incharge';
      return `
        <tr>
          <td style="color:var(--text-muted);">${idx + 1}</td>
          <td style="font-weight:600;">${this.escapeHtml(r.customerName)}</td>
          <td>${this.escapeHtml(r.region)}${r.territory ? ' • ' + this.escapeHtml(r.territory) : ''}</td>
          <td><span class="badge ${isIncharge ? 'badge-amber' : 'badge-emerald'}">${this.escapeHtml(r.srName)}</span></td>
          <td>${this.escapeHtml(r.inchargeName || '-')}</td>
          <td>${this.escapeHtml(r.manager || '-')}</td>
          <td>${FMCGMath.formatCurrency(r.totalTarget || 0, this.state.notation)}</td>
        </tr>
      `;
    }).join('');
  },

  filterGtFrozenRoster() {
    const tbody = document.getElementById('gtRosterTableBody');
    if (!tbody || !DASHBOARD_MOCK.gtFrozenRoster) return;
    const query = (document.getElementById('gtRosterSearch')?.value || '').trim().toLowerCase();
    const filter = document.getElementById('gtRosterFilter')?.value || 'all';
    const filtered = DASHBOARD_MOCK.gtFrozenRoster.customers.filter(r => {
      if (filter === 'incharge' && r.srName !== 'Incharge') return false;
      if (filter === 'sr' && r.srName === 'Incharge') return false;
      if (!query) return true;
      return (
        (r.customerName || '').toLowerCase().includes(query) ||
        (r.srName || '').toLowerCase().includes(query) ||
        (r.inchargeName || '').toLowerCase().includes(query) ||
        (r.manager || '').toLowerCase().includes(query) ||
        (r.region || '').toLowerCase().includes(query) ||
        (r.territory || '').toLowerCase().includes(query)
      );
    });
    tbody.innerHTML = this.renderGtFrozenRosterRows(filtered);
  },

  exportGtFrozenRoster() {
    if (!DASHBOARD_MOCK.gtFrozenRoster) return;
    const headers = ["Row", "Region (RSM)", "Territory (ASM/TSM)", "DB Name", "PGID", "SR Name", "Incharge Name", "Manager", "Frozen Target", "Egg Target", "Total Target", "Frozen Collection", "Egg Collection"];
    const rows = DASHBOARD_MOCK.gtFrozenRoster.customers.map(r => [
      r.row, r.region, r.territory, r.customerName, r.pgid, r.srName, r.inchargeName, r.manager,
      r.frozenTarget, r.eggTarget, r.totalTarget, r.frozenCollection, r.eggCollection
    ]);
    DashboardExport.exportSingleTable("Paragon Agro - GT Frozen Customer & SR/Incharge Roster", headers, rows, "GT_Frozen_Customer_Roster.xlsx");
    this.showToast('GT Frozen customer roster (265 rows) exported to Excel.');
  },

  openSalespersonDrawer(salespersonId) {
    this.state.previousFocusElement = document.activeElement;
    const sp = DASHBOARD_MOCK.salespersons.find(s => s.id === salespersonId);
    if (!sp) return;

    this.state.activeDrawerData = { type: 'salesperson', data: sp };
    const breadcrumb = document.getElementById('drawerBreadcrumb');
    const title = document.getElementById('drawerTitle');
    const body = document.getElementById('drawerBody');

    breadcrumb.textContent = `Overview > Sales Leaderboard > ${sp.name}`;
    title.innerHTML = `${sp.name} (${sp.code}) Dossier`;

    body.innerHTML = `
      <!-- Header Profile Card -->
      <div style="background:var(--bg-subtle); border:1px solid var(--border-card); border-radius:0.75rem; padding:1.25rem; display:flex; align-items:center; gap:1rem;">
        <div style="width:52px; height:52px; border-radius:50%; background:var(--color-indigo); color:#FFF; display:flex; align-items:center; justify-content:center; font-size:1.25rem; font-weight:800; flex-shrink:0;">
          ${sp.avatar}
        </div>
        <div>
          <h3 style="font-size:1.125rem; font-weight:800;">${sp.name}</h3>
          <p style="font-size:0.8125rem; color:var(--text-muted);">${sp.code} • ${sp.channelName} • ${sp.depotName}</p>
          <div style="display:flex; gap:0.5rem; margin-top:0.35rem;">
            <span class="badge ${sp.pace.badgeClass}">Rank #${sp.rank} • ${sp.pace.label}</span>
            <span class="badge badge-blue">${sp.territory}</span>
          </div>
        </div>
      </div>

      <!-- Scorecard -->
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
        <div style="background:var(--bg-card); border:1px solid var(--border-card); border-radius:0.75rem; padding:0.875rem;">
          <span style="font-size:0.6875rem; color:var(--text-muted); text-transform:uppercase;">Sales Performance</span>
          <div style="font-size:1.15rem; font-weight:800; color:var(--color-emerald);">${FMCGMath.formatCurrency(sp.mtdSales, this.state.notation)}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">Target: ${FMCGMath.formatCurrency(sp.mtdSalesTarget, this.state.notation)} (${sp.salesAchPct.toFixed(1)}%)</div>
        </div>
        <div style="background:var(--bg-card); border:1px solid var(--border-card); border-radius:0.75rem; padding:0.875rem;">
          <span style="font-size:0.6875rem; color:var(--text-muted); text-transform:uppercase;">Collection Realization</span>
          <div style="font-size:1.15rem; font-weight:800; color:var(--color-cyan);">${FMCGMath.formatCurrency(sp.mtdCollection, this.state.notation)}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">Target: ${FMCGMath.formatCurrency(sp.mtdCollTarget, this.state.notation)} (${sp.collAchPct.toFixed(1)}%)</div>
        </div>
      </div>

      <!-- Portfolio Summary & Credit Risk -->
      <div style="background:var(--bg-card); border:1px solid var(--border-card); border-radius:0.75rem; padding:1rem;">
        <h4 style="font-size:0.875rem; font-weight:700; margin-bottom:0.5rem;">Credit & Receivables Management</h4>
        <div style="display:flex; flex-direction:column; gap:0.4rem; font-size:0.8125rem;">
          <div style="display:flex; justify-content:space-between;">
            <span style="color:var(--text-muted);">Total Outstanding Portfolio:</span>
            <strong style="color:var(--color-rose);">${FMCGMath.formatCurrency(sp.closingDue, this.state.notation)}</strong>
          </div>
          <div style="display:flex; justify-content:space-between;">
            <span style="color:var(--text-muted);">Overdue (>30 Days):</span>
            <strong style="color:${sp.overduePct > 15 ? 'var(--color-rose)' : 'var(--text-main)'};">${FMCGMath.formatCurrency(sp.overdue30, this.state.notation)} (${sp.overduePct}%)</strong>
          </div>
        </div>
      </div>

      <!-- Assigned Accounts List -->
      <div>
        <h4 style="font-size:0.875rem; font-weight:700; margin-bottom:0.5rem;">Customer Accounts Managed (${sp.assignedCustomers.length})</h4>
        <div class="table-responsive">
          <table class="enterprise-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>MTD Sales</th>
                <th>Collection</th>
                <th>Closing Due</th>
                <th>Risk</th>
              </tr>
            </thead>
            <tbody>
              ${sp.assignedCustomers.map(acc => `
                <tr>
                  <td style="font-weight:600;">${acc.name}</td>
                  <td>${FMCGMath.formatCurrency(acc.mtdSales, this.state.notation)}</td>
                  <td style="color:var(--color-cyan);">${FMCGMath.formatCurrency(acc.mtdCollection, this.state.notation)}</td>
                  <td style="color:var(--color-rose); font-weight:700;">${FMCGMath.formatCurrency(acc.closingDue, this.state.notation)}</td>
                  <td><span class="badge ${acc.riskStatus === 'Excellent' || acc.riskStatus === 'Good' ? 'badge-emerald' : 'badge-rose'}">${acc.riskStatus}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Category Sales Breakdown -->
      <div>
        <h4 style="font-size:0.875rem; font-weight:700; margin-bottom:0.5rem;">Category Sales Contribution</h4>
        <div class="table-responsive">
          <table class="enterprise-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Sales Generated</th>
                <th>Volume (MT)</th>
                <th>Share %</th>
              </tr>
            </thead>
            <tbody>
              ${sp.categoryBreakdown.map(cb => `
                <tr>
                  <td style="font-weight:600;">${cb.categoryName}</td>
                  <td>${FMCGMath.formatCurrency(cb.sales, this.state.notation)}</td>
                  <td>${cb.volumeMT.toFixed(1)} MT</td>
                  <td><span class="badge badge-emerald">${cb.share}%</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Actions -->
      <div style="display:flex; justify-content:flex-end; gap:0.5rem; margin-top:1rem;">
        <button class="btn-action" onclick="DashboardApp.exportCurrentDrawerData()">📥 Export Officer Dossier</button>
      </div>
    `;

    this.showDrawer();
  },

  showDrawer() {
    const overlay = document.getElementById('drawerOverlay');
    const drawer = document.getElementById('slideOverDrawer');
    if (overlay && drawer) {
      overlay.classList.add('active');
      drawer.classList.add('active');
      drawer.setAttribute('aria-hidden', 'false');
      // Focus close button for keyboard accessibility
      const closeBtn = document.getElementById('drawerCloseBtn');
      if (closeBtn) closeBtn.focus();
    }
  },

  closeDrawer() {
    const overlay = document.getElementById('drawerOverlay');
    const drawer = document.getElementById('slideOverDrawer');
    if (overlay && drawer) {
      overlay.classList.remove('active');
      drawer.classList.remove('active');
      drawer.setAttribute('aria-hidden', 'true');
    }
    this.state.activeDrawerData = null;
    if (this.state.previousFocusElement && typeof this.state.previousFocusElement.focus === 'function') {
      this.state.previousFocusElement.focus();
    }
  },

  /**
   * =========================================================================
   * EXPORT DISPATCHERS
   * =========================================================================
   */

  exportExcel() {
    DashboardExport.exportCompleteWorkbook(DASHBOARD_MOCK, FMCGMath);
    this.showToast('Complete Multi-Sheet Excel Workbook (.xlsx) exported.');
  },

  printReport() {
    DashboardExport.printReport();
  },

  exportCategoriesTable() {
    const headers = ["Category Code", "Category Name", "Primary Unit", "Sales Target BDT", "MTD Target BDT", "Actual Sales BDT", "Ach %", "Target Vol", "Actual Vol", "Unit"];
    const rows = DASHBOARD_MOCK.categories.map(c => [
      c.code, c.name, c.unitInfo.primaryUnit,
      c.monthlyTargetValue, Math.round(c.mtdTargetValue), c.mtdSalesValue,
      `${c.salesAchPct.toFixed(1)}%`,
      c.monthlyTargetVolumePrimary, c.mtdVolumePrimary, c.unitInfo.primaryUnit
    ]);
    DashboardExport.exportSingleTable("Paragon Agro - Product Categories", headers, rows, "Paragon_Categories.xlsx");
    this.showToast('Category performance exported.');
  },

  exportChannelsTable() {
    const headers = ["Channel Code", "Channel Name", "Sales Target", "Actual Sales", "Sales Ach %", "Coll Target", "Actual Coll", "Coll Ach %", "Closing Due", "Overdue"];
    const rows = DASHBOARD_MOCK.channels.map(ch => [
      ch.code, ch.name, ch.monthlySalesTarget, ch.mtdSales, `${ch.salesAchPct.toFixed(1)}%`,
      ch.monthlyCollTarget, ch.mtdCollection, `${ch.collAchPct.toFixed(1)}%`,
      ch.closingDue, ch.overdue30
    ]);
    DashboardExport.exportSingleTable("Paragon Agro - Channel Performance", headers, rows, "Paragon_Channels.xlsx");
    this.showToast('Channel performance exported.');
  },

  exportRecoveryTable() {
    const headers = ["Channel", "Opening Due", "MTD Sales", "MTD Coll Target", "Actual Collection", "Closing Due", "Net Gap", "Aging 0-30", "Aging 31-60", "Aging 60+"];
    const rows = DASHBOARD_MOCK.channels.map(ch => [
      ch.name, ch.openingDue, ch.mtdSales, ch.mtdCollTarget, ch.mtdCollection,
      ch.closingDue, ch.netGap, ch.aging.b0_30, ch.aging.b31_60, ch.aging.b61_90 + ch.aging.b90Plus
    ]);
    DashboardExport.exportSingleTable("Paragon Agro - Collection & Recovery Matrix", headers, rows, "Paragon_Collection_Recovery.xlsx");
    this.showToast('Collection recovery matrix exported.');
  },

  exportSalespersonsTable() {
    const headers = ["Rank", "Code", "Name", "Channel", "Territory", "Sales Target", "Actual Sales", "Sales Ach %", "Coll Target", "Actual Coll", "Closing Due", "Overdue %"];
    const rows = DASHBOARD_MOCK.salespersons.map(sp => [
      sp.rank, sp.code, sp.name, sp.channelName, sp.territory,
      sp.monthlySalesTarget, sp.mtdSales, `${sp.salesAchPct.toFixed(1)}%`,
      sp.monthlyCollTarget, sp.mtdCollection, sp.closingDue, `${sp.overduePct}%`
    ]);
    DashboardExport.exportSingleTable("Paragon Agro - Sales Leaderboard", headers, rows, "Paragon_Sales_Leaderboard.xlsx");
    this.showToast('Sales leaderboard exported.');
  },

  exportCurrentDrawerData() {
    if (!this.state.activeDrawerData) return;
    const { type, data } = this.state.activeDrawerData;
    if (type === 'category') {
      const headers = ["Channel", "Sales Generated BDT", "Volume Primary", "Volume MT", "Share %"];
      const rows = data.channelSplit.map(cs => [cs.channelName, cs.sales, cs.volumePrimary, cs.volumeMT, `${cs.share}%`]);
      DashboardExport.exportSingleTable(`Category - ${data.name}`, headers, rows, `${data.name}_Channels.xlsx`);
    } else if (type === 'channel') {
      const headers = ["Customer Account", "Credit Limit", "MTD Sales", "Collection", "Closing Due", "Overdue >30d", "Status"];
      const rows = data.topAccounts.map(acc => [acc.name, acc.creditLimit, acc.mtdSales, acc.mtdCollection, acc.closingDue, acc.overdue30, acc.riskStatus]);
      DashboardExport.exportSingleTable(`Channel - ${data.name}`, headers, rows, `${data.name}_Accounts.xlsx`);
    } else if (type === 'salesperson') {
      const headers = ["Metric", "Value"];
      const rows = [
        ["Officer Name", data.name],
        ["Employee Code", data.code],
        ["Channel", data.channelName],
        ["Territory", data.territory],
        ["Depot", data.depotName],
        ["Sales Target", data.monthlySalesTarget],
        ["Actual Sales", data.mtdSales],
        ["Collection Target", data.monthlyCollTarget],
        ["Actual Collection", data.mtdCollection],
        ["Closing Due", data.closingDue],
        ["Overdue >30d", data.overdue30]
      ];
      DashboardExport.exportSingleTable(`Dossier - ${data.name}`, headers, rows, `${data.name}_Dossier.xlsx`);
    }
    this.showToast('Drill-down details exported to Excel.');
  },

  /**
   * Toast notification helper
   */
  showToast(message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span>✓</span> <span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 2800);
  }
};

// Auto start when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  DashboardApp.init();
});
