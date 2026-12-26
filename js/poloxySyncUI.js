/**
 * poloxySyncUI.js — Live Poloxy ERP Sync Controller, Default + Custom Date Range Sync,
 * Offline Delivery Note Excel Verifier, Sync History Log & Notification Bell Center
 */

const PoloxySyncUI = {
  READ_IDS_KEY: 'paragon_poloxy_read_notif_ids_v1',
  INTERVAL_KEY: 'paragon_poloxy_sync_interval_v1',
  LOCAL_STATE_KEY: 'paragon_poloxy_local_sync_state_v2',

  state: {
    lastSyncAt: null,
    syncStatus: 'ready', // 'synced' | 'syncing' | 'error' | 'ready'
    syncMode: 'default', // 'default' | 'custom' | 'excel_upload'
    source: 'Not synced yet',
    intervalMinutes: 30,
    isSyncing: false,
    lastError: '',
    durationSec: 0,
    dateRange: { start: '', end: '', startIso: '', endIso: '' },
    metrics: {
      transactionCount: 0,
      totalSalesBDT: 0,
      newCustomersThisSync: 0,
      newSalesCentersThisSync: 0,
      newProductsThisSync: 0,
      totalDiscoveredCustomers: 0,
      totalDiscoveredSalesCenters: 0,
      totalDiscoveredProducts: 0,
    },
    syncHistory: [],
    notifications: [],
    readIds: new Set(),
    panelOpen: false,
    modalMode: 'default', // 'default' | 'custom' | 'excel'
    scheduler: null,
    timerHandle: null,
  },

  init() {
    this.loadPreferences();
    if (window.POLOXY_LIVE_STATE) {
      this.applyLivePayload(window.POLOXY_LIVE_STATE, false);
    }
    this.loadLocalOverlayState();
    this.initCustomDateInputs();
    this.renderBellAndPanel();
    this.startAutoPoll();

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.notif-bell-wrap')) {
        this.closePanel();
      }
    });
  },

  loadPreferences() {
    try {
      const savedRead = JSON.parse(localStorage.getItem(this.READ_IDS_KEY) || '[]');
      if (Array.isArray(savedRead)) this.state.readIds = new Set(savedRead);
      const savedInt = Number(localStorage.getItem(this.INTERVAL_KEY));
      if ([0, 30, 60].includes(savedInt)) this.state.intervalMinutes = savedInt;
    } catch {
      // Ignore storage errors
    }
    const sel = document.getElementById('poloxyIntervalSelect');
    if (sel) sel.value = String(this.state.intervalMinutes);
    const modalSel = document.getElementById('modalSyncIntervalSelect');
    if (modalSel) modalSel.value = String(this.state.intervalMinutes);
  },

  loadLocalOverlayState() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.LOCAL_STATE_KEY) || 'null');
      if (!saved || typeof saved !== 'object') return;
      if (saved.lastSyncAt && (!this.state.lastSyncAt || saved.lastSyncAt > this.state.lastSyncAt)) {
        this.applyLivePayload(saved, false);
      } else if (Array.isArray(saved.syncHistory) && saved.syncHistory.length > this.state.syncHistory.length) {
        this.state.syncHistory = saved.syncHistory.slice(0, 15);
      }
    } catch {
      // Ignore
    }
  },

  persistLocalState() {
    try {
      const snapshot = {
        lastSyncAt: this.state.lastSyncAt,
        syncStatus: this.state.syncStatus,
        syncMode: this.state.syncMode,
        source: this.state.source,
        lastError: this.state.lastError,
        durationSec: this.state.durationSec,
        dateRange: this.state.dateRange,
        metrics: this.state.metrics,
        syncHistory: this.state.syncHistory.slice(0, 15),
        notifications: this.state.notifications.slice(0, 40),
      };
      localStorage.setItem(this.LOCAL_STATE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore quota errors
    }
  },

  persistReadIds() {
    try {
      localStorage.setItem(this.READ_IDS_KEY, JSON.stringify(Array.from(this.state.readIds).slice(-200)));
    } catch {
      // Ignore
    }
  },

  norm(str) {
    return String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  },

  esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  },

  toIsoDate(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  },

  isoToDisplay(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '';
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  },

  getDefaultMtdRange() {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return {
      startIso: this.toIsoDate(start),
      endIso: this.toIsoDate(now),
      start: this.isoToDisplay(this.toIsoDate(start)),
      end: this.isoToDisplay(this.toIsoDate(now)),
    };
  },

  initCustomDateInputs() {
    const def = this.getDefaultMtdRange();
    const fromEl = document.getElementById('syncCustomFromDate');
    const toEl = document.getElementById('syncCustomToDate');
    if (fromEl && !fromEl.value) fromEl.value = def.startIso;
    if (toEl && !toEl.value) toEl.value = def.endIso;
    const defLbl = document.getElementById('defaultSyncRangeLabel');
    if (defLbl) defLbl.textContent = `${def.start} → ${def.end}`;
  },

  applyLivePayload(payload, showToastOnNew = true) {
    if (!payload || typeof payload !== 'object') return;
    const prevSync = this.state.lastSyncAt;
    if (payload.lastSyncAt) this.state.lastSyncAt = payload.lastSyncAt;
    if (payload.source) this.state.source = payload.source;
    if (payload.syncMode) this.state.syncMode = payload.syncMode;
    if (payload.durationSec !== undefined) this.state.durationSec = Number(payload.durationSec) || 0;

    if (payload.syncStatus) {
      this.state.syncStatus = payload.syncStatus;
    } else if (payload.lastSyncAt) {
      this.state.syncStatus = 'synced';
    }
    this.state.lastError = payload.syncStatus === 'error' ? (payload.error || payload.lastError || '') : '';

    if (payload.dateRange && (payload.dateRange.start || payload.dateRange.startIso)) {
      this.state.dateRange = {
        start: payload.dateRange.start || this.isoToDisplay(payload.dateRange.startIso),
        end: payload.dateRange.end || this.isoToDisplay(payload.dateRange.endIso),
        startIso: payload.dateRange.startIso || '',
        endIso: payload.dateRange.endIso || '',
      };
    }

    if (payload.metrics && typeof payload.metrics === 'object') {
      this.state.metrics = { ...this.state.metrics, ...payload.metrics };
    }

    if (Array.isArray(payload.syncHistory) && payload.syncHistory.length > 0) {
      this.state.syncHistory = payload.syncHistory.slice(0, 15);
    } else if (payload.lastSyncAt && this.state.syncHistory.length === 0) {
      this.state.syncHistory = [{
        syncedAt: payload.lastSyncAt,
        mode: this.state.syncMode || 'default',
        status: this.state.syncStatus || 'synced',
        source: this.state.source,
        dateRange: this.state.dateRange,
        transactionCount: this.state.metrics.transactionCount || 0,
        totalSalesBDT: this.state.metrics.totalSalesBDT || 0,
        newCustomers: this.state.metrics.newCustomersThisSync || 0,
        newSalesCenters: this.state.metrics.newSalesCentersThisSync || 0,
        newProducts: this.state.metrics.newProductsThisSync || 0,
        durationSec: this.state.durationSec || 0,
      }];
    }

    if (Array.isArray(payload.notifications)) {
      this.state.notifications = payload.notifications;
    }
    if (payload.scheduler) {
      this.state.scheduler = payload.scheduler;
    }

    // Auto-merge verified New Customers, New Sales Centers, and New Products into ERPModules
    let addedCust = 0;
    let addedSc = 0;
    let addedProd = 0;

    if (typeof ERPModules !== 'undefined') {
      const st = ERPModules.state;

      const existingCustKeys = new Set(st.customers.map((c) => this.norm(c.name)));
      (payload.discoveredCustomers || []).forEach((dc, idx) => {
        const k = this.norm(dc.name);
        if (!k || existingCustKeys.has(k)) return;
        existingCustKeys.add(k);
        st.customers.unshift({
          erp_code: dc.erp_code || `DN-C${Date.now() + idx}`,
          name: dc.name,
          sales_center_id: dc.sales_center_id || 'SC-DHK-N',
          region: dc.region || 'Poloxy Delivery Note',
          territory: dc.territory || dc.channel || 'GT_FROZEN',
          status: 'active',
          record_date: (dc.first_invoice_date || new Date().toISOString().slice(0, 10)).slice(0, 10),
          is_demo: false,
          flags: { new_customer: true, incharge_gap: true, verified_from_poloxy: true },
          channel_mappings: [
            {
              id: Date.now() + idx + 1000,
              channel: dc.channel || 'GT_FROZEN',
              top_channel: dc.top_channel || 'GT_FROZEN',
              pgid: '',
              sr_name: 'Incharge',
              incharge_name: 'Incharge (Poloxy Auto-Verified)',
              manager: '',
              responsible_type: 'incharge',
              gap_days: 1,
              total_target: dc.first_amount_bdt || 0,
              collection: 0,
            },
          ],
        });
        addedCust += 1;
      });

      const existingScKeys = new Set(st.salesCenters.map((s) => this.norm(s.name)));
      (payload.discoveredSalesCenters || []).forEach((dsc) => {
        const k = this.norm(dsc.name);
        if (!k || existingScKeys.has(k)) return;
        existingScKeys.add(k);
        st.salesCenters.unshift({
          id: dsc.id || dsc.code,
          code: dsc.code,
          name: dsc.name,
          region: dsc.region || dsc.name,
          channel_code: dsc.channel_code || 'GT_FROZEN',
          manager: dsc.manager || 'Pending Assignment',
          status: 'active',
          is_demo: false,
        });
        addedSc += 1;
      });

      const existingProdKeys = new Set(st.skus.map((p) => this.norm(p.name)));
      (payload.discoveredProducts || []).forEach((dp) => {
        const k = this.norm(dp.name);
        if (!k || existingProdKeys.has(k)) return;
        existingProdKeys.add(k);
        st.skus.unshift({
          sku: dp.sku,
          name: dp.name,
          category_id: dp.category_id || 'GT_FRZ_SNACKS',
          channel_id: dp.channel_id || 'GT_FROZEN',
          base_uom: dp.base_uom || 'PCS',
          conversion_uom: dp.conversion_uom || 'CTN',
          conversion_factor: dp.conversion_factor || 12,
          is_demo: false,
        });
        addedProd += 1;
      });

      if (addedCust > 0 || addedSc > 0 || addedProd > 0) {
        ERPModules.persistState();
        ERPModules.refreshAll();
      }
    }

    if (payload.weeklyAligned) {
      window.POLOXY_LIVE_STATE = { ...(window.POLOXY_LIVE_STATE || {}), ...payload };
      if (typeof buildDashboardData === 'function') {
        DASHBOARD_MOCK = buildDashboardData(typeof DashboardApp !== 'undefined' ? DashboardApp.state.selectedDepot : 'all');
      }
    }

    this.persistLocalState();
    this.renderBellAndPanel();
    this.renderSyncModal();
    if (typeof DashboardApp !== 'undefined') {
      if (payload.weeklyAligned && DashboardApp.refreshAll) {
        DashboardApp.refreshAll();
      } else if (DashboardApp.renderComparisonAndSyncStrip) {
        DashboardApp.renderComparisonAndSyncStrip();
      }
    }

    if (showToastOnNew && payload.lastSyncAt && payload.lastSyncAt !== prevSync && typeof DashboardApp !== 'undefined') {
      const m = payload.metrics || {};
      const dr = this.state.dateRange;
      const rangeStr = dr.start && dr.end ? ` [${dr.start} → ${dr.end}]` : '';
      DashboardApp.showToast(
        `Poloxy Synced${rangeStr}: ${(m.transactionCount || 0).toLocaleString()} lines | +${m.newCustomersThisSync || 0} Cust, +${m.newSalesCentersThisSync || 0} Centers, +${m.newProductsThisSync || 0} SKUs`
      );
    }
  },

  async pollLiveServer() {
    if (!location.protocol.startsWith('http')) return;
    try {
      const res = await fetch('/api/live-data', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.scheduler) {
        this.state.scheduler = data.scheduler;
      }
      if (data && data.lastSyncAt && data.lastSyncAt !== this.state.lastSyncAt) {
        this.applyLivePayload(data, true);
      } else {
        this.updateSyncStatusChip(this.state.scheduler);
        if (typeof DashboardApp !== 'undefined' && DashboardApp.renderComparisonAndSyncStrip) {
          DashboardApp.renderComparisonAndSyncStrip();
        }
      }
    } catch {
      // Static file mode without Python server
    }
  },

  startAutoPoll() {
    if (this.state.timerHandle) clearInterval(this.state.timerHandle);
    this.pollLiveServer();
    this.state.timerHandle = setInterval(() => {
      this.pollLiveServer();
    }, 60_000);
  },

  async onIntervalChange(val) {
    const mins = Number(val);
    this.state.intervalMinutes = mins;
    try {
      localStorage.setItem(this.INTERVAL_KEY, String(mins));
    } catch {
      // Ignore
    }

    const sel = document.getElementById('poloxyIntervalSelect');
    if (sel) sel.value = String(mins);
    const modalSel = document.getElementById('modalSyncIntervalSelect');
    if (modalSel) modalSel.value = String(mins);

    if (location.protocol.startsWith('http')) {
      try {
        const res = await fetch('/api/sync-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ intervalMinutes: mins }),
        });
        const data = await res.json();
        if (data?.scheduler) {
          this.state.scheduler = data.scheduler;
          this.updateSyncStatusChip(data.scheduler);
        }
      } catch {
        // Ignore offline
      }
    }

    if (typeof DashboardApp !== 'undefined') {
      DashboardApp.renderComparisonAndSyncStrip();
      DashboardApp.showToast(
        mins > 0 ? `Poloxy Auto-Sync set to every ${mins} minutes.` : 'Poloxy Auto-Sync paused (Manual only).'
      );
    }
  },

  openSyncModal(initialMode = null) {
    if (typeof AuthManager !== 'undefined' && AuthManager.currentUser && !AuthManager.can('sync_erp')) {
      if (typeof DashboardApp !== 'undefined') {
        const dr = this.state.dateRange;
        const rng = dr.start && dr.end ? `${dr.start} → ${dr.end}` : 'Not synced';
        DashboardApp.showToast(`ERP Sync Range: ${rng} (Only Admin / Super Admin can run manual sync).`);
      }
      return;
    }
    const modal = document.getElementById('poloxySyncModal');
    if (!modal) return;
    this.initCustomDateInputs();
    if (initialMode) this.switchSyncMode(initialMode);
    this.renderSyncModal();
    modal.classList.add('active');
  },

  closeSyncModal(event) {
    if (event && event.target && event.currentTarget && event.target !== event.currentTarget) return;
    const modal = document.getElementById('poloxySyncModal');
    if (modal) modal.classList.remove('active');
  },

  switchSyncMode(mode) {
    this.state.modalMode = mode;
    ['default', 'custom', 'excel'].forEach((m) => {
      const btn = document.getElementById(`syncModeBtn-${m}`);
      const panel = document.getElementById(`syncModePanel-${m}`);
      if (btn) btn.classList.toggle('active', m === mode);
      if (panel) panel.style.display = m === mode ? 'block' : 'none';
    });
  },

  applyDatePreset(preset) {
    const now = new Date();
    let start = new Date(now);
    let end = new Date(now);

    if (preset === 'today') {
      // start = end = today
    } else if (preset === 'last7') {
      start.setDate(now.getDate() - 6);
    } else if (preset === 'mtd') {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (preset === 'lmtd') {
      const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const prevDays = new Date(prev.getFullYear(), prev.getMonth() + 1, 0).getDate();
      start = prev;
      end = new Date(prev.getFullYear(), prev.getMonth(), Math.min(now.getDate(), prevDays));
    } else if (preset === 'last_month') {
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      end = new Date(now.getFullYear(), now.getMonth(), 0);
    }

    const fromEl = document.getElementById('syncCustomFromDate');
    const toEl = document.getElementById('syncCustomToDate');
    if (fromEl) fromEl.value = this.toIsoDate(start);
    if (toEl) toEl.value = this.toIsoDate(end);
  },

  async runDefaultSync() {
    const def = this.getDefaultMtdRange();
    return this.executeBackendSync({ mode: 'default', startDate: def.startIso, endDate: def.endIso });
  },

  async runCustomRangeSync() {
    const fromVal = document.getElementById('syncCustomFromDate')?.value;
    const toVal = document.getElementById('syncCustomToDate')?.value;
    if (!fromVal || !toVal) {
      if (typeof DashboardApp !== 'undefined') DashboardApp.showToast('Please select both From Date and To Date.');
      return;
    }
    if (fromVal > toVal) {
      if (typeof DashboardApp !== 'undefined') DashboardApp.showToast('From Date cannot be later than To Date.');
      return;
    }
    return this.executeBackendSync({ mode: 'custom', startDate: fromVal, endDate: toVal });
  },

  async triggerSyncNow() {
    // Open the Sync Control Center modal so user sees exact range, default/custom options & status
    this.openSyncModal('default');
  },

  async executeBackendSync({ mode = 'default', startDate = '', endDate = '' } = {}) {
    if (typeof AuthManager !== 'undefined' && !AuthManager.can('sync_erp')) {
      if (typeof DashboardApp !== 'undefined') DashboardApp.showToast('Only Admin / Super Admin can trigger Poloxy Sync.');
      return;
    }

    this.state.isSyncing = true;
    this.state.syncStatus = 'syncing';
    this.state.lastError = '';
    this.updateSyncStatusChip(this.state.scheduler);
    this.renderSyncModal();
    if (typeof DashboardApp !== 'undefined' && DashboardApp.renderComparisonAndSyncStrip) {
      DashboardApp.renderComparisonAndSyncStrip();
    }

    const btn = document.getElementById('poloxySyncNowBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ Syncing...';
    }

    const startedMs = Date.now();
    try {
      if (!location.protocol.startsWith('http')) {
        throw new Error('Static file mode detected. Start via Run_Sales_Dashboard.bat or use the Excel Verify tab inside this dialog.');
      }
      const res = await fetch('/api/poloxy-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, startDate, endDate }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Poloxy sync returned HTTP ${res.status}`);
      }
      this.applyLivePayload(data, true);
    } catch (err) {
      const durationSec = Number(((Date.now() - startedMs) / 1000).toFixed(2));
      this.state.syncStatus = 'error';
      this.state.lastError = err.message;
      const errEntry = {
        syncedAt: new Date().toISOString().slice(0, 19),
        mode,
        status: 'error',
        source: 'Poloxy API',
        dateRange: {
          start: this.isoToDisplay(startDate),
          end: this.isoToDisplay(endDate),
          startIso: startDate,
          endIso: endDate,
        },
        transactionCount: 0,
        totalSalesBDT: 0,
        newCustomers: 0,
        newSalesCenters: 0,
        newProducts: 0,
        durationSec,
        error: err.message,
      };
      this.state.syncHistory = [errEntry, ...this.state.syncHistory].slice(0, 15);
      this.persistLocalState();
      if (typeof DashboardApp !== 'undefined') {
        DashboardApp.showToast(`Poloxy Sync Error: ${err.message}`);
      }
    } finally {
      this.state.isSyncing = false;
      if (btn) {
        btn.disabled = false;
        btn.textContent = '🔄 Sync ERP';
      }
      this.updateSyncStatusChip(this.state.scheduler);
      this.renderSyncModal();
      if (typeof DashboardApp !== 'undefined' && DashboardApp.renderComparisonAndSyncStrip) {
        DashboardApp.renderComparisonAndSyncStrip();
      }
    }
  },

  /**
   * Browser-side Delivery Note Report Excel Verifier (Works on Vercel & Offline!)
   * Extracts exact min/max dates, verifies new Customers / Sales Centers / Products,
   * merges into ERPModules, raises Notifications, and records Sync History.
   */
  handleOfflineDeliveryNoteExcel(inputEl) {
    const file = inputEl?.files?.[0];
    if (!file) return;
    if (typeof XLSX === 'undefined') {
      if (typeof DashboardApp !== 'undefined') DashboardApp.showToast('Excel parser library not loaded.');
      return;
    }

    this.state.isSyncing = true;
    this.state.syncStatus = 'syncing';
    this.renderSyncModal();

    const startedMs = Date.now();
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array', cellDates: true });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });

        const findVal = (row, keys) => {
          const rowKeys = Object.keys(row);
          for (const k of keys) {
            const found = rowKeys.find((rk) => rk.toLowerCase().replace(/[^a-z0-9]/g, '') === k);
            if (found && row[found] !== '' && row[found] !== null && row[found] !== undefined) {
              return row[found];
            }
          }
          return '';
        };

        const parseDateIso = (raw) => {
          if (!raw) return '';
          if (raw instanceof Date && !isNaN(raw.getTime())) return this.toIsoDate(raw);
          const s = String(raw).trim().slice(0, 10);
          if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
          const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
          if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
          return '';
        };

        const existingCust = new Set((ERPModules?.state?.customers || []).map((c) => this.norm(c.name)));
        const existingSc = new Set((ERPModules?.state?.salesCenters || []).map((s) => this.norm(s.name)));
        const existingProd = new Set((ERPModules?.state?.skus || []).map((p) => this.norm(p.name)));

        const newCustMap = new Map();
        const newScMap = new Map();
        const newProdMap = new Map();
        const isoDates = [];
        let totalSales = 0;

        rows.forEach((row) => {
          const custName = String(findVal(row, ['customername', 'partyname', 'customer', 'outletname'])).trim();
          const scName = String(findVal(row, ['salescenter', 'branch', 'depot', 'salescentername'])).trim();
          const prodName = String(findVal(row, ['productname', 'itemname', 'product', 'sku'])).trim();
          const dIso = parseDateIso(findVal(row, ['entrydate', 'date', 'invoicedate', 'deliverydate', 'voucherdate']));
          const amt = Number(String(findVal(row, ['amount', 'netamount', 'totalamount', 'salesamount', 'value']) || 0).replace(/,/g, '')) || 0;

          if (dIso) isoDates.push(dIso);
          totalSales += amt;

          const ck = this.norm(custName);
          if (ck && !existingCust.has(ck) && !newCustMap.has(ck)) {
            newCustMap.set(ck, {
              erp_code: `DN-C${Date.now().toString().slice(-5)}${newCustMap.size + 1}`,
              name: custName,
              region: scName || 'Poloxy Delivery Note',
              channel: 'GT_FROZEN',
              top_channel: 'GT_FROZEN',
              first_invoice_date: dIso || this.toIsoDate(new Date()),
              first_amount_bdt: amt,
            });
          }

          const sk = this.norm(scName);
          if (sk && !existingSc.has(sk) && !newScMap.has(sk)) {
            const code = 'SC-' + scName.toUpperCase().replace(/[^A-Z0-9]+/g, '-').slice(0, 10);
            newScMap.set(sk, { id: code, code, name: scName, region: scName, channel_code: 'GT_FROZEN', manager: 'Pending Assignment' });
          }

          const pk = this.norm(prodName);
          if (pk && !existingProd.has(pk) && !newProdMap.has(pk)) {
            newProdMap.set(pk, {
              sku: `DN-SKU-${String(newProdMap.size + 1).padStart(3, '0')}`,
              name: prodName,
              category_id: 'GT_FRZ_SNACKS',
              channel_id: 'GT_FROZEN',
              base_uom: 'PCS',
              conversion_uom: 'CTN',
              conversion_factor: 12,
            });
          }
        });

        isoDates.sort();
        const startIso = isoDates[0] || this.getDefaultMtdRange().startIso;
        const endIso = isoDates[isoDates.length - 1] || this.getDefaultMtdRange().endIso;
        const nowIso = new Date().toISOString().slice(0, 19);
        const durationSec = Number(((Date.now() - startedMs) / 1000).toFixed(2));

        const discoveredCustomers = Array.from(newCustMap.values());
        const discoveredSalesCenters = Array.from(newScMap.values());
        const discoveredProducts = Array.from(newProdMap.values());

        const newNotifs = [];
        if (discoveredCustomers.length > 0) {
          newNotifs.push({
            id: `excel-cust-${Date.now()}`,
            type: 'new_customer',
            title: `🆕 ${discoveredCustomers.length} New Customer(s) Verified from Excel`,
            message: `${discoveredCustomers.slice(0, 3).map((c) => c.name).join(', ')} — auto-added to Customers Master.`,
            targetTab: 'customers',
            timestamp: nowIso,
          });
        }
        if (discoveredSalesCenters.length > 0) {
          newNotifs.push({
            id: `excel-sc-${Date.now()}`,
            type: 'new_sales_center',
            title: `🏢 ${discoveredSalesCenters.length} New Sales Center(s) Verified`,
            message: `${discoveredSalesCenters.slice(0, 3).map((s) => s.name).join(', ')} — auto-added.`,
            targetTab: 'centers',
            timestamp: nowIso,
          });
        }
        if (discoveredProducts.length > 0) {
          newNotifs.push({
            id: `excel-prod-${Date.now()}`,
            type: 'new_product',
            title: `📦 ${discoveredProducts.length} New Product(s) Verified`,
            message: `${discoveredProducts.slice(0, 3).map((p) => p.name).join(', ')} — auto-added.`,
            targetTab: 'centers',
            timestamp: nowIso,
          });
        }

        const histEntry = {
          syncedAt: nowIso,
          mode: 'excel_upload',
          status: 'synced',
          source: `Excel: ${file.name}`,
          dateRange: {
            start: this.isoToDisplay(startIso),
            end: this.isoToDisplay(endIso),
            startIso,
            endIso,
          },
          transactionCount: rows.length,
          totalSalesBDT: Math.round(totalSales),
          newCustomers: discoveredCustomers.length,
          newSalesCenters: discoveredSalesCenters.length,
          newProducts: discoveredProducts.length,
          durationSec,
        };

        this.state.isSyncing = false;
        this.applyLivePayload({
          lastSyncAt: nowIso,
          syncStatus: 'synced',
          syncMode: 'excel_upload',
          source: `Excel: ${file.name}`,
          durationSec,
          dateRange: histEntry.dateRange,
          metrics: {
            transactionCount: rows.length,
            totalSalesBDT: Math.round(totalSales),
            newCustomersThisSync: discoveredCustomers.length,
            newSalesCentersThisSync: discoveredSalesCenters.length,
            newProductsThisSync: discoveredProducts.length,
          },
          discoveredCustomers,
          discoveredSalesCenters,
          discoveredProducts,
          notifications: [...newNotifs, ...this.state.notifications].slice(0, 40),
          syncHistory: [histEntry, ...this.state.syncHistory].slice(0, 15),
        }, true);
      } catch (err) {
        this.state.isSyncing = false;
        this.state.syncStatus = 'error';
        this.state.lastError = `Excel Parse Error: ${err.message}`;
        this.renderSyncModal();
        if (typeof DashboardApp !== 'undefined') DashboardApp.showToast(`Excel Verify failed: ${err.message}`);
      } finally {
        inputEl.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  },

  updateSyncStatusChip(scheduler) {
    const chip = document.getElementById('poloxySyncStatusChip');
    if (!chip) return;
    const dr = this.state.dateRange || {};
    const shortRange = (dr.start && dr.end) ? `${dr.start.slice(0, 5)}→${dr.end.slice(0, 5)}` : 'No Range';

    if (this.state.isSyncing) {
      chip.className = 'badge badge-amber';
      chip.textContent = '⏳ Syncing ERP...';
      chip.title = 'Poloxy ERP synchronization is running...';
      return;
    }
    if (this.state.syncStatus === 'error') {
      chip.className = 'badge badge-rose';
      chip.textContent = `🔴 Sync Error (${shortRange})`;
      chip.title = `Last Sync Error: ${this.state.lastError} | Click to open Sync Controls`;
      return;
    }

    chip.className = 'badge badge-emerald';
    const syncTime = this.state.lastSyncAt ? this.state.lastSyncAt.slice(11, 16) : 'Ready';
    chip.textContent = `🟢 Synced ${shortRange} (${syncTime})`;
    const nextTxt = scheduler?.nextSyncAt ? ` | Next auto: ${scheduler.nextSyncAt.slice(11, 16)}` : '';
    chip.title = `Source: ${this.state.source} | Synced Range: ${dr.start || '-'} to ${dr.end || '-'} | Last Sync: ${this.state.lastSyncAt || 'None'}${nextTxt} — Click to manage`;
  },

  renderSyncModal() {
    const summaryEl = document.getElementById('syncModalTelemetry');
    const historyBody = document.getElementById('syncHistoryTableBody');
    const errBox = document.getElementById('syncModalErrorBox');
    if (!summaryEl) return;

    const st = this.state;
    const dr = st.dateRange || {};
    const rangeTxt = (dr.start && dr.end) ? `${dr.start} → ${dr.end}` : 'Not synced yet';
    const statusBadge = st.isSyncing
      ? '<span class="badge badge-amber">⏳ Syncing Now...</span>'
      : (st.syncStatus === 'error'
        ? '<span class="badge badge-rose">🔴 Sync Error</span>'
        : (st.lastSyncAt ? '<span class="badge badge-emerald">🟢 Synced</span>' : '<span class="badge badge-blue">Ready</span>'));

    const salesStr = typeof FMCGMath !== 'undefined'
      ? FMCGMath.formatCurrency(st.metrics?.totalSalesBDT || 0, DashboardApp?.state?.notation || 'lakh_crore')
      : `৳${(st.metrics?.totalSalesBDT || 0).toLocaleString()}`;

    summaryEl.innerHTML = `
      <div class="kpi-mini-box">
        <span>Current Sync Status</span>
        <div style="margin-top:0.2rem;">${statusBadge}</div>
        <small>${this.esc(st.source || 'Poloxy ERP')}</small>
      </div>
      <div class="kpi-mini-box">
        <span>Synced Date Range (From → To)</span>
        <strong style="font-size:1rem; color:var(--color-cyan);">${this.esc(rangeTxt)}</strong>
        <small>Last Sync: ${this.esc((st.lastSyncAt || 'Never').replace('T', ' ').slice(0, 16))}</small>
      </div>
      <div class="kpi-mini-box">
        <span>Delivery Note Lines Synced</span>
        <strong>${(st.metrics?.transactionCount || 0).toLocaleString()}</strong>
        <small>Total Value: ${salesStr}</small>
      </div>
      <div class="kpi-mini-box">
        <span>Auto-Discovered Entities</span>
        <strong style="font-size:1.05rem;">+${st.metrics?.newCustomersThisSync || 0} Cust • +${st.metrics?.newSalesCentersThisSync || 0} Ctr • +${st.metrics?.newProductsThisSync || 0} SKU</strong>
        <small>Duration: ${st.durationSec || 0}s</small>
      </div>
    `;

    if (errBox) {
      if (st.syncStatus === 'error' && st.lastError) {
        errBox.style.display = 'block';
        errBox.innerHTML = `<strong>⚠️ Last Sync Failed:</strong> ${this.esc(st.lastError)}<br><span style="opacity:0.85;">Tip: If Poloxy ERP is on internal office LAN and unreachable from Vercel cloud, use the <strong>📤 Excel Verify</strong> tab below or run the local sync agent.</span>`;
      } else {
        errBox.style.display = 'none';
      }
    }

    if (historyBody) {
      if (!st.syncHistory || st.syncHistory.length === 0) {
        historyBody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-muted); padding:1rem;">No sync runs recorded yet.</td></tr>`;
      } else {
        historyBody.innerHTML = st.syncHistory.slice(0, 10).map((h) => {
          const hdr = h.dateRange || {};
          const startStr = hdr.start || h.start || '';
          const endStr = hdr.end || h.end || '';
          const rng = (startStr && endStr) ? `${startStr} → ${endStr}` : '-';
          const modeLbl = h.mode === 'custom'
            ? 'Custom Range'
            : ((h.mode === 'excel_upload' || h.mode === 'excel') ? 'Excel Verify' : 'Default MTD');
          const badgeCls = h.status === 'error' ? 'badge-rose' : 'badge-emerald';
          const ts = h.syncedAt || h.timestamp || '';
          const txCount = h.transactionCount ?? h.transactions ?? 0;
          const newCust = h.newCustomers ?? 0;
          const newSc = h.newSalesCenters ?? h.newCenters ?? 0;
          const newProd = h.newProducts ?? 0;
          return `
            <tr>
              <td style="font-size:0.74rem;">${this.esc(ts.replace('T', ' ').slice(0, 16))}</td>
              <td><span class="badge badge-blue">${modeLbl}</span></td>
              <td style="font-weight:700; font-size:0.76rem; color:var(--color-cyan);">${this.esc(rng)}</td>
              <td><span class="badge ${badgeCls}">${h.status === 'error' ? '🔴 Error' : '🟢 Synced'}</span></td>
              <td style="text-align:right;">${Number(txCount).toLocaleString()}</td>
              <td style="font-size:0.72rem;">+${newCust}C / +${newSc}SC / +${newProd}P</td>
            </tr>
          `;
        }).join('');
      }
    }
  },

  togglePanel(event) {
    if (event) event.stopPropagation();
    this.state.panelOpen = !this.state.panelOpen;
    const panel = document.getElementById('poloxyNotifPanel');
    if (panel) panel.style.display = this.state.panelOpen ? 'block' : 'none';
  },

  closePanel() {
    this.state.panelOpen = false;
    const panel = document.getElementById('poloxyNotifPanel');
    if (panel) panel.style.display = 'none';
  },

  markRead(notifId, targetTab) {
    this.state.readIds.add(notifId);
    this.persistReadIds();
    this.renderBellAndPanel();
    this.closePanel();
    if (targetTab && typeof DashboardApp !== 'undefined') {
      DashboardApp.switchTab(targetTab);
    }
  },

  markAllRead() {
    this.state.notifications.forEach((n) => this.state.readIds.add(n.id));
    this.persistReadIds();
    this.renderBellAndPanel();
  },

  renderBellAndPanel() {
    const badge = document.getElementById('notifUnreadBadge');
    const list = document.getElementById('poloxyNotifList');
    const unread = this.state.notifications.filter((n) => !this.state.readIds.has(n.id));

    if (badge) {
      badge.style.display = unread.length > 0 ? 'inline-flex' : 'none';
      badge.textContent = unread.length > 9 ? '9+' : String(unread.length);
    }

    this.updateSyncStatusChip(this.state.scheduler);

    if (!list) return;
    if (this.state.notifications.length === 0) {
      list.innerHTML = `<div style="padding:1.25rem; text-align:center; font-size:0.78rem; color:var(--text-muted);">No Poloxy sync notifications yet.</div>`;
      return;
    }

    list.innerHTML = this.state.notifications
      .slice(0, 20)
      .map((n) => {
        const isRead = this.state.readIds.has(n.id);
        return `
          <button type="button" class="notif-item ${isRead ? 'read' : 'unread'}"
            onclick="PoloxySyncUI.markRead('${this.esc(n.id)}', '${this.esc(n.targetTab || 'overview')}')">
            <div style="display:flex; justify-content:space-between; gap:0.4rem;">
              <strong style="font-size:0.76rem;">${this.esc(n.title)}</strong>
              ${!isRead ? '<span style="width:7px; height:7px; border-radius:50%; background:var(--color-rose); flex-shrink:0; margin-top:4px;"></span>' : ''}
            </div>
            <div style="font-size:0.72rem; color:var(--text-muted); margin-top:2px;">${this.esc(n.message)}</div>
            <div style="font-size:0.65rem; color:var(--text-dim); margin-top:3px;">${this.esc(n.timestamp || '')}</div>
          </button>
        `;
      })
      .join('');
  },
};
