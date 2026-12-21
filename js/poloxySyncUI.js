/**
 * poloxySyncUI.js — Live Poloxy ERP Sync Controller, 30/60-min Auto-Sync Timer,
 * Delivery Note Auto-Discovery Merger & Notification Bell Center
 */

const PoloxySyncUI = {
  READ_IDS_KEY: 'paragon_poloxy_read_notif_ids_v1',
  INTERVAL_KEY: 'paragon_poloxy_sync_interval_v1',

  state: {
    lastSyncAt: null,
    source: 'Not synced yet',
    intervalMinutes: 30,
    isSyncing: false,
    notifications: [],
    readIds: new Set(),
    panelOpen: false,
    timerHandle: null,
  },

  init() {
    this.loadPreferences();
    if (window.POLOXY_LIVE_STATE) {
      this.applyLivePayload(window.POLOXY_LIVE_STATE, false);
    }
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
      // Ignore
    }
    const sel = document.getElementById('poloxyIntervalSelect');
    if (sel) sel.value = String(this.state.intervalMinutes);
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

  applyLivePayload(payload, showToastOnNew = true) {
    if (!payload || typeof payload !== 'object') return;
    const prevSync = this.state.lastSyncAt;
    this.state.lastSyncAt = payload.lastSyncAt || this.state.lastSyncAt;
    this.state.source = payload.source || this.state.source;

    if (Array.isArray(payload.notifications)) {
      this.state.notifications = payload.notifications;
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

    this.renderBellAndPanel();

    if (showToastOnNew && payload.lastSyncAt && payload.lastSyncAt !== prevSync && typeof DashboardApp !== 'undefined') {
      const m = payload.metrics || {};
      DashboardApp.showToast(
        `Poloxy Synced (${m.transactionCount || 0} lines): +${m.newCustomersThisSync || 0} Customers, +${m.newSalesCentersThisSync || 0} Centers, +${m.newProductsThisSync || 0} Products`
      );
    }
  },

  async pollLiveServer() {
    if (!location.protocol.startsWith('http')) return;
    try {
      const res = await fetch('/api/live-data', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.lastSyncAt && data.lastSyncAt !== this.state.lastSyncAt) {
        this.applyLivePayload(data, true);
      }
      if (data?.scheduler) {
        this.updateSyncStatusChip(data.scheduler);
      }
    } catch {
      // Static file mode without local Python server
    }
  },

  startAutoPoll() {
    if (this.state.timerHandle) clearInterval(this.state.timerHandle);
    this.pollLiveServer();
    // Poll backend every 60s to pick up 30m/60m background syncs automatically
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

    if (location.protocol.startsWith('http')) {
      try {
        const res = await fetch('/api/sync-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ intervalMinutes: mins }),
        });
        const data = await res.json();
        if (data?.scheduler) this.updateSyncStatusChip(data.scheduler);
      } catch {
        // Ignore offline
      }
    }

    if (typeof DashboardApp !== 'undefined') {
      DashboardApp.showToast(
        mins > 0 ? `Poloxy Auto-Sync set to every ${mins} minutes.` : 'Poloxy Auto-Sync paused.'
      );
    }
  },

  async triggerSyncNow() {
    if (typeof AuthManager !== 'undefined' && !AuthManager.can('sync_erp')) {
      if (typeof DashboardApp !== 'undefined') DashboardApp.showToast('Only Admin / Super Admin can trigger Poloxy Sync.');
      return;
    }

    const btn = document.getElementById('poloxySyncNowBtn');
    this.state.isSyncing = true;
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ Syncing...';
    }

    try {
      if (!location.protocol.startsWith('http')) {
        throw new Error('Launch via run_dashboard.py (open_dashboard.bat) for live Poloxy ERP sync.');
      }
      const res = await fetch('/api/poloxy-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Poloxy sync returned HTTP ${res.status}`);
      }
      this.applyLivePayload(data, true);
      if (data.scheduler) this.updateSyncStatusChip(data.scheduler);
    } catch (err) {
      if (typeof DashboardApp !== 'undefined') {
        DashboardApp.showToast(`Poloxy Sync: ${err.message}`);
      }
    } finally {
      this.state.isSyncing = false;
      if (btn) {
        btn.disabled = false;
        btn.textContent = '🔄 Sync ERP';
      }
    }
  },

  updateSyncStatusChip(scheduler) {
    const chip = document.getElementById('poloxySyncStatusChip');
    if (!chip) return;
    const syncTime = this.state.lastSyncAt ? this.state.lastSyncAt.slice(11, 16) : 'Pending';
    const nextTxt = scheduler?.nextSyncAt ? ` • Next ${scheduler.nextSyncAt.slice(11, 16)}` : '';
    chip.textContent = `ERP Sync: ${syncTime}${nextTxt}`;
    chip.title = `Source: ${this.state.source} | Last Sync: ${this.state.lastSyncAt || 'None'}`;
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

    this.updateSyncStatusChip({ nextSyncAt: null });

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
