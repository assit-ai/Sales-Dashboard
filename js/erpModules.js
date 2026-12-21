/**
 * erpModules.js — Complete ERP Operations, Targets, Bulk Excel Upload & Master Data Engine
 * Works with AuthManager (Super Admin, Admin, General User 1/2/3) & ERP_SCHEMA_DATA
 */

const ERPModules = {
  STORAGE_KEY: 'paragon_sales_dashboard_erp_state_v2',

  state: {
    inchargeChannel: 'ALL',
    inchargeGapTier: 'all',
    inchargeSearch: '',
    selectedMappingIds: new Set(),

    sugType: 'all',
    sugStatus: 'pending',
    sugConfidence: 'all',
    selectedSuggestionIds: new Set(),

    customerSearch: '',
    customerChannel: 'ALL',
    employeeRoleFilter: 'ALL',
    selectedCatalogChannel: 'ALL',

    targetSubTab: 'sr', // 'sr' | 'category' | 'channel' | 'bulk'
    targetMonth: '2026-11',
    targetChannel: 'ALL',

    bulkType: 'sr_targets',
    bulkPreviewRows: [],

    // Mutable persisted datasets
    channels: [],
    categories: [],
    skus: [],
    salesCenters: [],
    employees: [],
    customers: [],
    suggestions: [],
    srTargets: [],
    categoryTargets: [],
    channelTargets: [],
    datedSalesLogs: [],
    auditLog: [],
    editingCenterId: null,
  },

  init() {
    if (typeof ERP_SCHEMA_DATA === 'undefined') return;
    this.loadState();
    this.refreshAll();
  },

  buildDefaultDatasets() {
    const base = ERP_SCHEMA_DATA;

    // Flatten hierarchical channels for table management while keeping parent link
    const flatChannels = [];
    (base.hierarchicalChannels || []).forEach((ch) => {
      flatChannels.push({
        code: ch.code,
        name: ch.name,
        parent: null,
        color: ch.color,
        is_demo: true,
      });
      if (Array.isArray(ch.children)) {
        ch.children.forEach((sub) => {
          flatChannels.push({
            code: sub.code,
            name: sub.name,
            parent: ch.code,
            color: sub.color,
            is_demo: true,
          });
        });
      }
    });

    // Build Employee Roster (SR, Incharge, Manager, RSM) from real imported directory + managers
    const employees = [];
    const seenNames = new Set();
    (base.salesCenters || []).forEach((sc, idx) => {
      if (sc.manager && !seenNames.has(sc.manager)) {
        seenNames.add(sc.manager);
        employees.push({
          id: `EMP-MGR-${idx + 1}`,
          code: `PG-M${String(idx + 1).padStart(3, '0')}`,
          name: sc.manager,
          designation: idx < 6 ? 'RSM' : 'Manager',
          channel: sc.channel_code,
          region: sc.region,
          phone: `01711-${String(200000 + idx * 137).slice(0, 6)}`,
          status: 'active',
          is_demo: true,
        });
      }
    });

    const incNames = new Set();
    (base.customers || []).forEach((c) => {
      c.channel_mappings.forEach((m) => {
        if (m.incharge_name && m.incharge_name !== 'Incharge' && !seenNames.has(m.incharge_name) && incNames.size < 18) {
          seenNames.add(m.incharge_name);
          incNames.add(m.incharge_name);
          employees.push({
            id: `EMP-INC-${incNames.size}`,
            code: `PG-I${String(incNames.size).padStart(3, '0')}`,
            name: m.incharge_name,
            designation: 'Incharge',
            channel: m.top_channel,
            region: c.region || 'Dhaka',
            phone: `01819-${String(300000 + incNames.size * 211).slice(0, 6)}`,
            status: 'active',
            is_demo: true,
          });
        }
      });
    });

    (base.srDirectory || []).slice(0, 40).forEach((sr, idx) => {
      if (!seenNames.has(sr.name)) {
        seenNames.add(sr.name);
        employees.push({
          id: sr.id,
          code: `PG-S${String(idx + 1).padStart(3, '0')}`,
          name: sr.name,
          designation: 'SR',
          channel: sr.channels[0] || 'GT_FROZEN',
          region: sr.region || 'Dhaka North',
          phone: `01912-${String(400000 + idx * 179).slice(0, 6)}`,
          status: 'active',
          is_demo: true,
        });
      }
    });

    // Attach record_date & is_demo to customers
    const demoDates = ['2026-11-01', '2026-11-04', '2026-11-08', '2026-11-12', '2026-11-14', '2026-12-12'];
    const customers = JSON.parse(JSON.stringify(base.customers)).map((c, idx) => ({
      ...c,
      record_date: c.flags?.new_customer ? '2026-12-12' : demoDates[idx % (demoDates.length - 1)],
      is_demo: true,
    }));

    // Attach record_date & is_demo to SR targets
    const srTargets = JSON.parse(JSON.stringify(base.srTargetMatrix)).map((t) => ({
      ...t,
      record_date: `${t.month}-01`,
      is_demo: true,
    }));

    // Build Product Category-wise Demo Targets
    const categoryTargets = (base.categories || []).map((cat, idx) => {
      const targetVal = 4500000 + idx * 950000;
      const achRatio = [1.06, 0.94, 0.78, 1.02, 0.88, 0.57, 1.11, 0.91, 0.84, 1.04, 0.73, 0.96, 1.08, 0.68][idx % 14];
      return {
        id: idx + 1,
        category_code: cat.code,
        category_name: cat.name,
        channel_id: cat.channel_id,
        month: '2026-11',
        target_amount: targetVal,
        actual_amount: Math.round(targetVal * achRatio),
        target_volume_mt: Number((targetVal / 260000).toFixed(1)),
        record_date: '2026-11-01',
        is_demo: true,
      };
    });

    // Build Channel-wise Demo Targets (all 9 channels)
    const channelTargets = flatChannels.map((ch, idx) => {
      const salesTarget = ch.parent ? 18000000 + idx * 2500000 : 48000000 + idx * 14000000;
      const collTarget = Math.round(salesTarget * 0.92);
      const ratio = [1.03, 0.76, 1.05, 0.96, 0.99, 0.88, 0.72, 1.04, 0.58][idx % 9];
      return {
        id: idx + 1,
        channel_code: ch.code,
        channel_name: ch.name,
        parent_channel: ch.parent || 'Top-Level',
        month: '2026-11',
        sales_target: salesTarget,
        actual_sales: Math.round(salesTarget * ratio),
        collection_target: collTarget,
        actual_collection: Math.round(collTarget * (ratio - 0.03)),
        volume_target_mt: Number((salesTarget / 280000).toFixed(1)),
        record_date: '2026-11-01',
        is_demo: true,
      };
    });

    // Build Realistic Dated Sales & Collection Demo Entries (for Super Admin Single-Date / Date-Range Clear!)
    const datedSalesLogs = [];
    const chSample = ['GT_FROZEN', 'GT_TEA', 'KA', 'MT_FROZEN', 'MT_DAIRY', 'MT_DRY_FOOD'];
    for (let day = 1; day <= 14; day++) {
      const d = `2026-11-${String(day).padStart(2, '0')}`;
      datedSalesLogs.push({
        id: day,
        record_date: d,
        channel: chSample[day % chSample.length],
        sales_bdt: 24500000 + day * 420000,
        collection_bdt: 22100000 + day * 380000,
        orders_count: 145 + day * 7,
        is_demo: true,
      });
    }
    datedSalesLogs.push(
      { id: 15, record_date: '2026-12-12', channel: 'GT_FROZEN', sales_bdt: 18400000, collection_bdt: 16200000, orders_count: 118, is_demo: true },
      { id: 16, record_date: '2026-12-15', channel: 'MT_DAIRY', sales_bdt: 14900000, collection_bdt: 13800000, orders_count: 96, is_demo: true }
    );

    return {
      channels: flatChannels,
      categories: JSON.parse(JSON.stringify(base.categories)).map((c) => ({ ...c, is_demo: true })),
      skus: JSON.parse(JSON.stringify(base.skus)).map((k) => ({ ...k, unit_price: 220, is_demo: true })),
      salesCenters: JSON.parse(JSON.stringify(base.salesCenters)).map((s) => ({ ...s, is_demo: true })),
      employees,
      customers,
      suggestions: JSON.parse(JSON.stringify(base.suggestions)).map((s) => ({ ...s, is_demo: true })),
      srTargets,
      categoryTargets,
      channelTargets,
      datedSalesLogs,
      auditLog: [
        {
          timestamp: '2026-12-12 11:50',
          action: 'demo_seed',
          customer: 'Party Master Sync',
          channel: 'ALL',
          previous: '0',
          assigned_sr: '810 customers',
          reason: 'Initial demo & Party Master dataset loaded',
          by_role: 'super_admin',
        },
      ],
    };
  },

  loadState() {
    let saved = null;
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch {
      saved = null;
    }

    const defaults = this.buildDefaultDatasets();
    this.state.channels = saved?.channels ?? defaults.channels;
    this.state.categories = saved?.categories ?? defaults.categories;
    this.state.skus = saved?.skus ?? defaults.skus;
    this.state.salesCenters = saved?.salesCenters ?? defaults.salesCenters;
    this.state.employees = saved?.employees ?? defaults.employees;
    this.state.customers = saved?.customers ?? defaults.customers;
    this.state.suggestions = saved?.suggestions ?? defaults.suggestions;
    this.state.srTargets = saved?.srTargets ?? defaults.srTargets;
    this.state.categoryTargets = saved?.categoryTargets ?? defaults.categoryTargets;
    this.state.channelTargets = saved?.channelTargets ?? defaults.channelTargets;
    this.state.datedSalesLogs = saved?.datedSalesLogs ?? defaults.datedSalesLogs;
    this.state.auditLog = saved?.auditLog ?? defaults.auditLog;
  },

  persistState() {
    try {
      localStorage.setItem(
        this.STORAGE_KEY,
        JSON.stringify({
          channels: this.state.channels,
          categories: this.state.categories,
          skus: this.state.skus,
          salesCenters: this.state.salesCenters,
          employees: this.state.employees,
          customers: this.state.customers,
          suggestions: this.state.suggestions,
          srTargets: this.state.srTargets,
          categoryTargets: this.state.categoryTargets,
          channelTargets: this.state.channelTargets,
          datedSalesLogs: this.state.datedSalesLogs,
          auditLog: this.state.auditLog.slice(0, 150),
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  },

  resetDemoEdits() {
    localStorage.removeItem(this.STORAGE_KEY);
    this.state.selectedMappingIds.clear();
    this.state.selectedSuggestionIds.clear();
    this.loadState();
    this.refreshAll();
    if (typeof DashboardApp !== 'undefined') {
      DashboardApp.showToast('Full Demo & Party Master dataset loaded.');
    }
  },

  can(perm) {
    return typeof AuthManager !== 'undefined' ? AuthManager.can(perm) : true;
  },

  canViewChannel(channelCode) {
    return typeof AuthManager !== 'undefined' ? AuthManager.canViewChannel(channelCode) : true;
  },

  esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  formatBDT(val) {
    if (typeof FMCGMath !== 'undefined' && typeof DashboardApp !== 'undefined') {
      return FMCGMath.formatCurrency(val || 0, DashboardApp.state.notation);
    }
    return `৳ ${Math.round(val || 0).toLocaleString('en-US')}`;
  },

  getAllInchargeGapRows() {
    const rows = [];
    this.state.customers.forEach((c) => {
      c.channel_mappings.forEach((m) => {
        if (m.responsible_type === 'incharge' && this.canViewChannel(m.channel)) {
          rows.push({
            mappingId: m.id,
            erp_code: c.erp_code,
            customer_name: c.name,
            sales_center_id: c.sales_center_id,
            region: c.region,
            territory: c.territory,
            is_new: Boolean(c.flags?.new_customer),
            channel: m.channel,
            top_channel: m.top_channel,
            incharge_name: m.incharge_name,
            manager: m.manager,
            gap_days: m.gap_days || 0,
            total_target: m.total_target || 0,
          });
        }
      });
    });

    rows.sort((a, b) => {
      const aGt = a.channel === 'GT_FROZEN' ? 1 : 0;
      const bGt = b.channel === 'GT_FROZEN' ? 1 : 0;
      if (aGt !== bGt) return bGt - aGt;
      return b.gap_days - a.gap_days;
    });
    return rows;
  },

  getVisibleSuggestions() {
    return this.state.suggestions.filter((s) => this.canViewChannel(s.channel));
  },

  updateNavBadges() {
    const gaps = this.getAllInchargeGapRows();
    const gtFrozenGaps = gaps.filter((g) => g.channel === 'GT_FROZEN').length;
    const pendingSugs = this.getVisibleSuggestions().filter((s) => s.status === 'pending').length;

    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };

    setTxt('navOpsTotalBadge', gaps.length + pendingSugs);
    setTxt('ddBadgeIncharge', gaps.length);
    setTxt('ddBadgeSuggestions', pendingSugs);
    setTxt('ddBadgeCustomers', this.state.customers.length);
    setTxt('ddBadgeCenters', this.state.salesCenters.length);
    setTxt('ddBadgeEmployees', this.state.employees.length);
    setTxt('ddBadgeChannels', this.state.channels.length);
    setTxt('ddBadgeProducts', this.state.skus.length);
    setTxt('overviewGtFrozenGapCount', gtFrozenGaps);
  },

  refreshAll() {
    this.updateNavBadges();
    this.renderInchargeTab();
    this.renderSuggestionsTab();
    this.renderTargetsTab();
    this.renderCustomersMasterTab();
    this.renderSalesCentersTab();
    this.renderEmployeesTab();
    this.renderChannelsTab();
    if (typeof AuthManager !== 'undefined') {
      AuthManager.syncAuthUI();
    }
    if (typeof DashboardApp !== 'undefined' && typeof DashboardApp.renderNeedsAttention === 'function') {
      DashboardApp.renderNeedsAttention();
    }
  },

  // =========================================================================
  // INCHARGE GAP MANAGEMENT
  // =========================================================================
  renderInchargeTab() {
    const tbody = document.getElementById('inchargeGapTableBody');
    const summaryBar = document.getElementById('inchargeSummaryBar');
    const bulkBtn = document.getElementById('bulkAssignSrBtn');
    if (!tbody) return;

    const allGaps = this.getAllInchargeGapRows();
    const gtFrozenCount = allGaps.filter((r) => r.channel === 'GT_FROZEN').length;
    const over90Count = allGaps.filter((r) => r.gap_days > 90).length;
    const canManage = this.can('manage_incharge');

    if (summaryBar) {
      summaryBar.innerHTML = `
        <span class="badge badge-rose">⚠️ GT Frozen Gaps: ${gtFrozenCount}</span>
        <span class="badge badge-amber">90+ Days Unassigned: ${over90Count}</span>
        <span class="badge badge-blue">Visible Gaps: ${allGaps.length}</span>
        <span class="badge badge-emerald">Audit Logs: ${this.state.auditLog.length}</span>
      `;
    }

    const q = this.state.inchargeSearch.trim().toLowerCase();
    const filtered = allGaps.filter((r) => {
      if (this.state.inchargeChannel !== 'ALL' && r.top_channel !== this.state.inchargeChannel && r.channel !== this.state.inchargeChannel) return false;
      if (this.state.inchargeGapTier === '90plus' && r.gap_days <= 90) return false;
      if (this.state.inchargeGapTier === '31_90' && (r.gap_days < 31 || r.gap_days > 90)) return false;
      if (this.state.inchargeGapTier === '0_30' && r.gap_days > 30) return false;
      if (q) {
        return (
          r.customer_name.toLowerCase().includes(q) ||
          r.erp_code.toLowerCase().includes(q) ||
          r.region.toLowerCase().includes(q) ||
          r.incharge_name.toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (bulkBtn) {
      const count = this.state.selectedMappingIds.size;
      bulkBtn.style.display = canManage && count > 0 ? 'inline-flex' : 'none';
      bulkBtn.textContent = `👤 Bulk Assign SR (${count})`;
    }

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:2rem; color:var(--text-muted);">No Incharge gaps match the current filter.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered
      .map((r) => {
        const isGtFrozen = r.channel === 'GT_FROZEN';
        const checked = this.state.selectedMappingIds.has(r.mappingId);
        const gapBadgeClass = r.gap_days > 90 ? 'badge-rose' : r.gap_days > 30 ? 'badge-amber' : 'badge-emerald';

        return `
          <tr class="${isGtFrozen ? 'gt-frozen-gap-row' : ''}">
            <td>
              <input type="checkbox" ${checked ? 'checked' : ''} ${!canManage ? 'disabled' : ''}
                onchange="ERPModules.toggleSelectGap(${r.mappingId}, this.checked)"
                aria-label="Select ${this.esc(r.customer_name)}">
            </td>
            <td class="sticky-col">
              <div style="font-weight:${isGtFrozen ? '800' : '600'}; ${isGtFrozen ? 'text-decoration:underline; color:var(--color-rose);' : ''}">
                ${this.esc(r.customer_name)}
                ${r.is_new ? '<span class="badge badge-blue" style="margin-left:0.35rem; font-size:0.65rem;">ℹ️ New</span>' : ''}
              </div>
              <div style="font-size:0.7rem; color:var(--text-muted);">${this.esc(r.erp_code)} • ${this.esc(r.region)}${r.territory ? ' / ' + this.esc(r.territory) : ''}</div>
            </td>
            <td><span class="badge ${isGtFrozen ? 'badge-rose' : 'badge-blue'}">${this.esc(r.channel)}</span></td>
            <td><span class="badge badge-rose">⚠️ Incharge</span></td>
            <td>${this.esc(r.incharge_name || 'Incharge')}</td>
            <td><span class="badge ${gapBadgeClass}">${r.gap_days}d</span></td>
            <td>${this.formatBDT(r.total_target)}</td>
            <td>
              ${
                canManage
                  ? `<button class="btn-action btn-primary" style="height:26px; font-size:0.72rem; padding:0 0.55rem;" onclick="ERPModules.openAssignModal([${r.mappingId}])">Assign SR</button>`
                  : `<span class="badge badge-amber" style="font-size:0.68rem;">View Only</span>`
              }
            </td>
          </tr>
        `;
      })
      .join('');
  },

  toggleSelectGap(mappingId, checked) {
    if (checked) this.state.selectedMappingIds.add(mappingId);
    else this.state.selectedMappingIds.delete(mappingId);
    this.renderInchargeTab();
  },

  toggleSelectAllGaps(checked) {
    this.state.selectedMappingIds.clear();
    if (checked && this.can('manage_incharge')) {
      const q = this.state.inchargeSearch.trim().toLowerCase();
      this.getAllInchargeGapRows().forEach((r) => {
        if (this.state.inchargeChannel !== 'ALL' && r.top_channel !== this.state.inchargeChannel) return;
        if (q && !r.customer_name.toLowerCase().includes(q) && !r.region.toLowerCase().includes(q)) return;
        this.state.selectedMappingIds.add(r.mappingId);
      });
    }
    this.renderInchargeTab();
  },

  openAssignModal(mappingIds) {
    if (!this.can('manage_incharge')) return;
    const ids = mappingIds && mappingIds.length > 0 ? mappingIds : Array.from(this.state.selectedMappingIds);
    if (ids.length === 0) return;

    this.state.pendingAssignIds = ids;
    const rows = this.getAllInchargeGapRows().filter((r) => ids.includes(r.mappingId));
    const channelsInvolved = Array.from(new Set(rows.map((r) => r.top_channel)));

    const srs = this.state.employees.filter((e) => e.designation === 'SR' || e.designation === 'Incharge');
    const filteredSrs = srs.filter((e) => channelsInvolved.includes(e.channel));
    const options = filteredSrs.length > 0 ? filteredSrs : srs;

    const modal = document.getElementById('assignSrModal');
    const summary = document.getElementById('assignSrModalSummary');
    const select = document.getElementById('assignSrSelect');
    const reason = document.getElementById('assignSrReason');

    if (summary) {
      summary.innerHTML =
        `Assigning SR to <strong>${rows.length}</strong> account(s) in <strong>${channelsInvolved.join(', ')}</strong>:<br>` +
        rows.slice(0, 5).map((r) => `• ${this.esc(r.customer_name)} (${this.esc(r.channel)})`).join('<br>') +
        (rows.length > 5 ? `<br><em>...and ${rows.length - 5} more</em>` : '');
    }
    if (select) {
      select.innerHTML = options
        .map((e) => `<option value="${this.esc(e.name)}">${this.esc(e.name)} (${this.esc(e.designation)} • ${this.esc(e.channel)})</option>`)
        .join('');
    }
    if (reason) reason.value = 'Closing Incharge gap with dedicated SR assignment';
    if (modal) modal.classList.add('open');
  },

  closeAssignModal(event) {
    if (event && event.target !== event.currentTarget) return;
    document.getElementById('assignSrModal')?.classList.remove('open');
  },

  confirmAssignSR() {
    if (!this.can('manage_incharge')) return;
    const ids = this.state.pendingAssignIds || [];
    const srName = document.getElementById('assignSrSelect')?.value;
    const reason = (document.getElementById('assignSrReason')?.value || '').trim();
    if (!srName || ids.length === 0) return;

    let updated = 0;
    const idSet = new Set(ids);
    this.state.customers.forEach((c) => {
      let hasGapLeft = false;
      c.channel_mappings.forEach((m) => {
        if (idSet.has(m.id)) {
          const prev = m.incharge_name;
          m.sr_name = srName;
          m.responsible_type = 'sr';
          m.gap_days = 0;
          updated += 1;
          this.state.auditLog.unshift({
            timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
            action: ids.length > 1 ? 'bulk_assign' : 'assign',
            customer: c.name,
            channel: m.channel,
            previous: prev,
            assigned_sr: srName,
            reason: reason || 'SR Assigned',
            by_role: AuthManager.currentUser?.userId || 'admin',
          });
        }
        if (m.responsible_type === 'incharge') hasGapLeft = true;
      });
      c.flags.incharge_gap = hasGapLeft;
    });

    this.state.selectedMappingIds.clear();
    this.persistState();
    this.closeAssignModal();
    this.refreshAll();
    if (typeof DashboardApp !== 'undefined') DashboardApp.showToast(`Assigned ${srName} to ${updated} account(s).`);
  },

  exportInchargeGaps() {
    const rows = this.getAllInchargeGapRows().map((r) => [
      r.erp_code, r.customer_name, r.region, r.territory, r.channel, 'Incharge (GAP)', r.incharge_name, r.gap_days, r.total_target,
    ]);
    DashboardExport.exportSingleTable(
      'Paragon Agro - Incharge Gaps Action Report',
      ['ERP Code', 'Customer Name', 'Region', 'Territory', 'Channel', 'Coverage', 'Current Incharge', 'Gap Days', 'Target BDT'],
      rows,
      'Paragon_Incharge_Gaps.xlsx'
    );
    if (typeof DashboardApp !== 'undefined') DashboardApp.showToast('Incharge gaps exported to Excel.');
  },

  // =========================================================================
  // SUGGESTIONS REVIEW
  // =========================================================================
  renderSuggestionsTab() {
    const tbody = document.getElementById('suggestionsTableBody');
    const bulkActions = document.getElementById('suggestionsBulkActions');
    if (!tbody) return;
    const canManage = this.can('manage_suggestions');

    const visible = this.getVisibleSuggestions().filter((s) => {
      if (this.state.sugType !== 'all' && s.entity_type !== this.state.sugType) return false;
      if (this.state.sugStatus !== 'all' && s.status !== this.state.sugStatus) return false;
      if (this.state.sugConfidence === 'high' && s.confidence_score < 0.8) return false;
      if (this.state.sugConfidence === 'medium' && (s.confidence_score < 0.5 || s.confidence_score >= 0.8)) return false;
      if (this.state.sugConfidence === 'low' && s.confidence_score >= 0.5) return false;
      return true;
    });

    if (bulkActions) {
      const cnt = this.state.selectedSuggestionIds.size;
      bulkActions.style.display = canManage && cnt > 0 ? 'flex' : 'none';
      const lbl = document.getElementById('sugSelectedCount');
      if (lbl) lbl.textContent = String(cnt);
    }

    if (visible.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:2rem; color:var(--text-muted);">No sync suggestions match the selected filters.</td></tr>`;
      return;
    }

    tbody.innerHTML = visible
      .map((s) => {
        const pct = Math.round((s.confidence_score || 0) * 100);
        const confClass = s.confidence_score >= 0.8 ? 'badge-emerald' : s.confidence_score >= 0.5 ? 'badge-amber' : 'badge-rose';
        const statusClass = s.status === 'approved' ? 'badge-emerald' : s.status === 'rejected' ? 'badge-rose' : 'badge-amber';
        const canReview = s.status === 'pending' && canManage;
        const checked = this.state.selectedSuggestionIds.has(s.id);

        return `
          <tr>
            <td><input type="checkbox" ${checked ? 'checked' : ''} ${!canReview ? 'disabled' : ''} onchange="ERPModules.toggleSelectSuggestion(${s.id}, this.checked)"></td>
            <td><span class="badge ${s.entity_type === 'customer' ? 'badge-blue' : 'badge-amber'}">${this.esc(s.entity_type)}</span></td>
            <td style="font-family:monospace; font-weight:700;">${this.esc(s.entity_erp_code)}</td>
            <td style="font-weight:600;">${this.esc(s.entity_name)}</td>
            <td><span class="badge badge-blue">${this.esc(s.channel)}</span></td>
            <td style="font-weight:600;">${s.entity_type === 'customer' ? 'SR: ' : 'Category: '}${this.esc(s.suggested_value)}</td>
            <td><span class="badge ${confClass}">${pct}%</span></td>
            <td>
              ${
                canReview
                  ? `<div style="display:flex; gap:0.35rem;">
                      <button class="btn-action btn-primary" style="height:26px; font-size:0.72rem; padding:0 0.5rem;" onclick="ERPModules.reviewSuggestions([${s.id}], 'approved')">✓ Approve</button>
                      <button class="btn-action" style="height:26px; font-size:0.72rem; padding:0 0.5rem; color:var(--color-rose);" onclick="ERPModules.reviewSuggestions([${s.id}], 'rejected')">✕</button>
                    </div>`
                  : `<span class="badge ${statusClass}">${this.esc(s.status)}</span>`
              }
            </td>
          </tr>
        `;
      })
      .join('');
  },

  toggleSelectSuggestion(id, checked) {
    if (checked) this.state.selectedSuggestionIds.add(id);
    else this.state.selectedSuggestionIds.delete(id);
    this.renderSuggestionsTab();
  },

  reviewSuggestions(ids, decision) {
    if (!this.can('manage_suggestions')) return;
    const targetIds = ids && ids.length > 0 ? ids : Array.from(this.state.selectedSuggestionIds);
    if (targetIds.length === 0) return;

    const idSet = new Set(targetIds);
    let processed = 0;
    this.state.suggestions.forEach((s) => {
      if (!idSet.has(s.id) || s.status !== 'pending') return;
      s.status = decision;
      processed += 1;

      if (decision === 'approved' && s.entity_type === 'customer' && s.mapping_id) {
        this.state.customers.forEach((c) => {
          let gapLeft = false;
          c.channel_mappings.forEach((m) => {
            if (m.id === s.mapping_id) {
              m.sr_name = s.suggested_value;
              m.responsible_type = 'sr';
              m.gap_days = 0;
            }
            if (m.responsible_type === 'incharge') gapLeft = true;
          });
          c.flags.incharge_gap = gapLeft;
        });
      }
    });

    this.state.selectedSuggestionIds.clear();
    this.persistState();
    this.refreshAll();
    if (typeof DashboardApp !== 'undefined') DashboardApp.showToast(`${processed} suggestion(s) ${decision}.`);
  },

  // =========================================================================
  // TARGETS (SR-Wise, Product Category-Wise, Channel-Wise) + BULK EXCEL UPLOAD
  // =========================================================================
  switchTargetSubTab(subTab) {
    this.state.targetSubTab = subTab;
    ['sr', 'category', 'channel', 'bulk'].forEach((t) => {
      const btn = document.getElementById(`tgtSubBtn-${t}`);
      const panel = document.getElementById(`tgtSubPanel-${t}`);
      if (btn) btn.classList.toggle('active', t === subTab);
      if (panel) panel.style.display = t === subTab ? 'block' : 'none';
    });
    this.renderTargetsTab();
  },

  renderTargetsTab() {
    const canEdit = this.can('manage_targets');

    // 1. SR-Wise Targets
    const srBody = document.getElementById('srTargetMatrixBody');
    if (srBody) {
      const rows = this.state.srTargets.filter((t) => {
        if (!this.canViewChannel(t.channel_code)) return false;
        if (this.state.targetMonth !== 'ALL' && t.month !== this.state.targetMonth) return false;
        if (this.state.targetChannel !== 'ALL' && t.channel_code !== this.state.targetChannel) return false;
        return true;
      });
      srBody.innerHTML =
        rows.length === 0
          ? `<tr><td colspan="7" style="text-align:center; padding:1.5rem; color:var(--text-muted);">No SR targets in this selection.</td></tr>`
          : rows
              .map((r) => {
                const variance = r.actual_amount - r.target_amount;
                const pct = r.target_amount > 0 ? Number(((r.actual_amount / r.target_amount) * 100).toFixed(1)) : 0;
                const badgeClass = pct >= 100 ? 'badge-emerald' : pct >= 80 ? 'badge-blue' : pct >= 60 ? 'badge-amber' : 'badge-rose';
                const icon = pct >= 100 ? '✅' : pct >= 80 ? '•' : pct >= 60 ? '⚡' : '🔴';
                return `
                  <tr>
                    <td style="font-weight:700;">${this.esc(r.sr_name)}<div style="font-size:0.7rem; color:var(--text-muted);">${this.esc(r.region)} • ${this.esc(r.record_date || '')}</div></td>
                    <td><span class="badge badge-blue">${this.esc(r.channel_code)}</span></td>
                    <td>${this.esc(r.month)}</td>
                    <td><input type="number" class="inline-num-input" value="${r.target_amount}" ${!canEdit ? 'disabled' : ''} onchange="ERPModules.updateSrTargetCell(${r.id}, 'target_amount', this.value)"></td>
                    <td><input type="number" class="inline-num-input" value="${r.actual_amount}" ${!canEdit ? 'disabled' : ''} onchange="ERPModules.updateSrTargetCell(${r.id}, 'actual_amount', this.value)"></td>
                    <td style="font-weight:700; color:${variance >= 0 ? 'var(--color-emerald)' : 'var(--color-rose)'};">${this.formatBDT(variance)}</td>
                    <td style="min-width:150px;">
                      <span class="badge ${badgeClass}">${icon} ${pct}%</span>
                      <div class="progress-bar-container" style="margin-top:4px; height:6px;"><div class="progress-bar-fill" style="width:${Math.min(100, pct)}%; background:linear-gradient(90deg,#34d399,#059669);"></div></div>
                    </td>
                  </tr>
                `;
              })
              .join('');
    }

    // 2. Product Category-Wise Targets
    const catBody = document.getElementById('catTargetMatrixBody');
    if (catBody) {
      const rows = this.state.categoryTargets.filter((t) => this.canViewChannel(t.channel_id));
      catBody.innerHTML =
        rows.length === 0
          ? `<tr><td colspan="7" style="text-align:center; padding:1.5rem; color:var(--text-muted);">No product category targets available.</td></tr>`
          : rows
              .map((r) => {
                const pct = r.target_amount > 0 ? Number(((r.actual_amount / r.target_amount) * 100).toFixed(1)) : 0;
                const badgeClass = pct >= 100 ? 'badge-emerald' : pct >= 80 ? 'badge-blue' : pct >= 60 ? 'badge-amber' : 'badge-rose';
                return `
                  <tr>
                    <td style="font-weight:700;">${this.esc(r.category_name)}<div style="font-size:0.7rem; color:var(--text-muted);">${this.esc(r.category_code)}</div></td>
                    <td><span class="badge badge-blue">${this.esc(r.channel_id)}</span></td>
                    <td>${this.esc(r.month)}</td>
                    <td><input type="number" class="inline-num-input" value="${r.target_amount}" ${!canEdit ? 'disabled' : ''} onchange="ERPModules.updateCatTargetCell(${r.id}, 'target_amount', this.value)"></td>
                    <td><input type="number" class="inline-num-input" value="${r.actual_amount}" ${!canEdit ? 'disabled' : ''} onchange="ERPModules.updateCatTargetCell(${r.id}, 'actual_amount', this.value)"></td>
                    <td>${r.target_volume_mt || 0} MT</td>
                    <td style="min-width:140px;">
                      <span class="badge ${badgeClass}">${pct}%</span>
                      <div class="progress-bar-container" style="margin-top:4px; height:6px;"><div class="progress-bar-fill" style="width:${Math.min(100, pct)}%; background:linear-gradient(90deg,#34d399,#059669);"></div></div>
                    </td>
                  </tr>
                `;
              })
              .join('');
    }

    // 3. Channel-Wise Targets
    const chBody = document.getElementById('chTargetMatrixBody');
    if (chBody) {
      const rows = this.state.channelTargets.filter((t) => this.canViewChannel(t.channel_code));
      chBody.innerHTML =
        rows.length === 0
          ? `<tr><td colspan="7" style="text-align:center; padding:1.5rem; color:var(--text-muted);">No channel targets available.</td></tr>`
          : rows
              .map((r) => {
                const sPct = r.sales_target > 0 ? Number(((r.actual_sales / r.sales_target) * 100).toFixed(1)) : 0;
                const cPct = r.collection_target > 0 ? Number(((r.actual_collection / r.collection_target) * 100).toFixed(1)) : 0;
                const badgeClass = sPct >= 100 ? 'badge-emerald' : sPct >= 80 ? 'badge-blue' : sPct >= 60 ? 'badge-amber' : 'badge-rose';
                return `
                  <tr>
                    <td style="font-weight:700;">${this.esc(r.channel_name)}<div style="font-size:0.7rem; color:var(--text-muted);">${this.esc(r.channel_code)} (${this.esc(r.parent_channel)})</div></td>
                    <td>${this.esc(r.month)}</td>
                    <td><input type="number" class="inline-num-input" value="${r.sales_target}" ${!canEdit ? 'disabled' : ''} onchange="ERPModules.updateChTargetCell(${r.id}, 'sales_target', this.value)"></td>
                    <td><input type="number" class="inline-num-input" value="${r.actual_sales}" ${!canEdit ? 'disabled' : ''} onchange="ERPModules.updateChTargetCell(${r.id}, 'actual_sales', this.value)"></td>
                    <td><input type="number" class="inline-num-input" value="${r.collection_target}" ${!canEdit ? 'disabled' : ''} onchange="ERPModules.updateChTargetCell(${r.id}, 'collection_target', this.value)"></td>
                    <td><span class="badge ${badgeClass}">${sPct}% Sales</span></td>
                    <td><span class="badge badge-blue">${cPct}% Coll</span></td>
                  </tr>
                `;
              })
              .join('');
    }

    // Populate dropdown options in Add Target forms
    const catSelect = document.getElementById('addCatTgtCategory');
    if (catSelect && catSelect.options.length !== this.state.categories.length) {
      catSelect.innerHTML = this.state.categories
        .map((c) => `<option value="${this.esc(c.code)}">[${this.esc(c.channel_id)}] ${this.esc(c.name)}</option>`)
        .join('');
    }
    const chSelect = document.getElementById('addChTgtChannel');
    if (chSelect && chSelect.options.length !== this.state.channels.length) {
      chSelect.innerHTML = this.state.channels
        .map((c) => `<option value="${this.esc(c.code)}">${this.esc(c.name)} (${this.esc(c.code)})</option>`)
        .join('');
    }
  },

  updateSrTargetCell(id, field, raw) {
    if (!this.can('manage_targets')) return;
    const row = this.state.srTargets.find((r) => r.id === id);
    if (!row) return;
    row[field] = Math.max(0, Number(raw) || 0);
    row.is_demo = false;
    this.persistState();
    this.renderTargetsTab();
  },

  updateCatTargetCell(id, field, raw) {
    if (!this.can('manage_targets')) return;
    const row = this.state.categoryTargets.find((r) => r.id === id);
    if (!row) return;
    row[field] = Math.max(0, Number(raw) || 0);
    row.is_demo = false;
    this.persistState();
    this.renderTargetsTab();
  },

  updateChTargetCell(id, field, raw) {
    if (!this.can('manage_targets')) return;
    const row = this.state.channelTargets.find((r) => r.id === id);
    if (!row) return;
    row[field] = Math.max(0, Number(raw) || 0);
    row.is_demo = false;
    this.persistState();
    this.renderTargetsTab();
  },

  addSrTarget(event) {
    if (event) event.preventDefault();
    if (!this.can('manage_targets')) return;
    const sr_name = (document.getElementById('addSrTgtName')?.value || '').trim();
    const channel_code = document.getElementById('addSrTgtChannel')?.value || 'GT_FROZEN';
    const region = (document.getElementById('addSrTgtRegion')?.value || '').trim() || 'Dhaka';
    const month = document.getElementById('addSrTgtMonth')?.value || '2026-11';
    const target_amount = Math.max(0, Number(document.getElementById('addSrTgtAmt')?.value) || 0);
    const actual_amount = Math.max(0, Number(document.getElementById('addSrTgtAct')?.value) || 0);
    if (!sr_name) return;

    this.state.srTargets.unshift({
      id: Date.now(),
      sr_name,
      channel_code,
      region,
      month,
      target_amount,
      actual_amount,
      record_date: `${month}-01`,
      is_demo: false,
    });
    this.persistState();
    this.renderTargetsTab();
    document.getElementById('addSrTargetForm')?.reset();
    if (typeof DashboardApp !== 'undefined') DashboardApp.showToast(`Added SR Target for ${sr_name}`);
  },

  addCategoryTarget(event) {
    if (event) event.preventDefault();
    if (!this.can('manage_targets')) return;
    const catCode = document.getElementById('addCatTgtCategory')?.value;
    const cat = this.state.categories.find((c) => c.code === catCode);
    const month = document.getElementById('addCatTgtMonth')?.value || '2026-11';
    const target_amount = Math.max(0, Number(document.getElementById('addCatTgtAmt')?.value) || 0);
    const target_volume_mt = Math.max(0, Number(document.getElementById('addCatTgtVol')?.value) || 0);
    if (!cat) return;

    this.state.categoryTargets.unshift({
      id: Date.now(),
      category_code: cat.code,
      category_name: cat.name,
      channel_id: cat.channel_id,
      month,
      target_amount,
      actual_amount: 0,
      target_volume_mt,
      record_date: `${month}-01`,
      is_demo: false,
    });
    this.persistState();
    this.renderTargetsTab();
    if (typeof DashboardApp !== 'undefined') DashboardApp.showToast(`Added Category Target for ${cat.name}`);
  },

  addChannelTarget(event) {
    if (event) event.preventDefault();
    if (!this.can('manage_targets')) return;
    const chCode = document.getElementById('addChTgtChannel')?.value;
    const ch = this.state.channels.find((c) => c.code === chCode);
    const month = document.getElementById('addChTgtMonth')?.value || '2026-11';
    const sales_target = Math.max(0, Number(document.getElementById('addChTgtSales')?.value) || 0);
    const collection_target = Math.max(0, Number(document.getElementById('addChTgtColl')?.value) || 0);
    if (!ch) return;

    this.state.channelTargets.unshift({
      id: Date.now(),
      channel_code: ch.code,
      channel_name: ch.name,
      parent_channel: ch.parent || 'Top-Level',
      month,
      sales_target,
      actual_sales: 0,
      collection_target,
      actual_collection: 0,
      volume_target_mt: Number((sales_target / 280000).toFixed(1)),
      record_date: `${month}-01`,
      is_demo: false,
    });
    this.persistState();
    this.renderTargetsTab();
    if (typeof DashboardApp !== 'undefined') DashboardApp.showToast(`Added Channel Target for ${ch.name}`);
  },

  // --- Bulk Excel / CSV Template & Upload Engine (SheetJS) ---
  downloadBulkTemplate(type) {
    const t = type || document.getElementById('bulkUploadType')?.value || 'sr_targets';
    const templates = {
      sr_targets: {
        name: 'Template_SR_Targets.xlsx',
        headers: ['sr_name', 'channel_code', 'region', 'month', 'target_amount', 'actual_amount', 'record_date'],
        rows: [
          ['Md. Tahmid Hossain Murad', 'GT_FROZEN', 'Dhaka North', '2026-12', 2500000, 1800000, '2026-12-01'],
          ['Tanjina Ferdous Sharmin', 'MT', 'Dhaka Central', '2026-12', 4500000, 3900000, '2026-12-01'],
        ],
      },
      category_targets: {
        name: 'Template_Category_Targets.xlsx',
        headers: ['category_code', 'category_name', 'channel_id', 'month', 'target_amount', 'actual_amount', 'target_volume_mt', 'record_date'],
        rows: [
          ['GT_FRZ_PARATHA', 'Frozen Paratha & Flatbread', 'GT_FROZEN', '2026-12', 8500000, 6200000, 32.5, '2026-12-01'],
          ['MT_DAIRY_LIQUID', 'Pasteurized & UHT Liquid Milk', 'MT_DAIRY', '2026-12', 6000000, 4900000, 24.0, '2026-12-01'],
        ],
      },
      channel_targets: {
        name: 'Template_Channel_Targets.xlsx',
        headers: ['channel_code', 'channel_name', 'month', 'sales_target', 'actual_sales', 'collection_target', 'actual_collection', 'record_date'],
        rows: [
          ['GT_FROZEN', 'GT Frozen', '2026-12', 65000000, 48000000, 60000000, 45000000, '2026-12-01'],
          ['MT_FROZEN', 'MT Frozen', '2026-12', 30000000, 26000000, 28000000, 24000000, '2026-12-01'],
        ],
      },
      customers: {
        name: 'Template_New_Customers.xlsx',
        headers: ['erp_code', 'name', 'sales_center_id', 'region', 'channel', 'sr_name', 'incharge_name', 'total_target'],
        rows: [
          ['ERP-9001', 'Green Fresh Mart, Dhanmondi', 'SC-DHK-S', 'Dhaka South', 'GT_FROZEN', '', 'Saiful Islam', 350000],
          ['ERP-9002', 'City Superstore, Uttara', 'SC-MT-HQ', 'Dhaka North', 'MT_DAIRY', 'Samme Akter', 'Md. Naeem', 520000],
        ],
      },
    };
    const tpl = templates[t] || templates.sr_targets;
    DashboardExport.exportSingleTable(`Bulk Upload Template (${t})`, tpl.headers, tpl.rows, tpl.name);
    if (typeof DashboardApp !== 'undefined') DashboardApp.showToast(`Downloaded ${tpl.name}`);
  },

  handleBulkFileSelect(input) {
    if (!this.can('bulk_upload') || !input?.files?.[0]) return;
    const file = input.files[0];
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rawAoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        // Find header row (handles our exported template where row 0 is title and row 2 is headers)
        let headerIdx = rawAoa.findIndex((r) => r.length >= 3 && r.some((cell) => /sr_name|category_code|channel_code|erp_code/i.test(String(cell))));
        if (headerIdx < 0) headerIdx = 0;
        const headers = rawAoa[headerIdx].map((h) => String(h).trim().toLowerCase());
        const objects = rawAoa
          .slice(headerIdx + 1)
          .filter((r) => r.some((cell) => String(cell).trim() !== ''))
          .map((r) => {
            const obj = {};
            headers.forEach((h, i) => {
              obj[h] = r[i];
            });
            return obj;
          });

        this.state.bulkPreviewRows = objects;
        this.renderBulkPreview();
      } catch (err) {
        if (typeof DashboardApp !== 'undefined') DashboardApp.showToast(`Upload parse error: ${err.message}`);
      }
    };
    reader.readAsArrayBuffer(file);
  },

  renderBulkPreview() {
    const box = document.getElementById('bulkPreviewBox');
    const commitBtn = document.getElementById('bulkCommitBtn');
    if (!box) return;
    const rows = this.state.bulkPreviewRows;
    if (!rows.length) {
      box.innerHTML = `<p style="font-size:0.8rem; color:var(--text-muted);">No rows loaded yet. Upload an .xlsx or .csv file to preview.</p>`;
      if (commitBtn) commitBtn.style.display = 'none';
      return;
    }
    const cols = Object.keys(rows[0]).slice(0, 8);
    box.innerHTML = `
      <div style="margin-bottom:0.5rem; font-size:0.8rem;"><span class="badge badge-emerald">✓ Ready: ${rows.length} rows parsed</span></div>
      <div class="table-responsive" style="max-height:240px; overflow-y:auto;">
        <table class="enterprise-table">
          <thead><tr>${cols.map((c) => `<th>${this.esc(c)}</th>`).join('')}</tr></thead>
          <tbody>${rows.slice(0, 15).map((r) => `<tr>${cols.map((c) => `<td>${this.esc(r[c])}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>
      </div>
    `;
    if (commitBtn) commitBtn.style.display = 'inline-flex';
  },

  commitBulkUpload() {
    if (!this.can('bulk_upload')) return;
    const type = document.getElementById('bulkUploadType')?.value || 'sr_targets';
    const rows = this.state.bulkPreviewRows;
    if (!rows.length) return;
    const today = new Date().toISOString().slice(0, 10);

    let inserted = 0;
    rows.forEach((r, i) => {
      if (type === 'sr_targets' && r.sr_name) {
        this.state.srTargets.unshift({
          id: Date.now() + i,
          sr_name: String(r.sr_name).trim(),
          channel_code: String(r.channel_code || 'GT_FROZEN').trim().toUpperCase(),
          region: String(r.region || 'Dhaka').trim(),
          month: String(r.month || '2026-12').trim(),
          target_amount: Number(r.target_amount) || 0,
          actual_amount: Number(r.actual_amount) || 0,
          record_date: String(r.record_date || today).slice(0, 10),
          is_demo: false,
        });
        inserted += 1;
      } else if (type === 'category_targets' && r.category_code) {
        this.state.categoryTargets.unshift({
          id: Date.now() + i,
          category_code: String(r.category_code).trim().toUpperCase(),
          category_name: String(r.category_name || r.category_code).trim(),
          channel_id: String(r.channel_id || 'GT_FROZEN').trim().toUpperCase(),
          month: String(r.month || '2026-12').trim(),
          target_amount: Number(r.target_amount) || 0,
          actual_amount: Number(r.actual_amount) || 0,
          target_volume_mt: Number(r.target_volume_mt) || 0,
          record_date: String(r.record_date || today).slice(0, 10),
          is_demo: false,
        });
        inserted += 1;
      } else if (type === 'channel_targets' && r.channel_code) {
        this.state.channelTargets.unshift({
          id: Date.now() + i,
          channel_code: String(r.channel_code).trim().toUpperCase(),
          channel_name: String(r.channel_name || r.channel_code).trim(),
          parent_channel: String(r.channel_code || '').startsWith('MT_') ? 'MT' : 'Top-Level',
          month: String(r.month || '2026-12').trim(),
          sales_target: Number(r.sales_target) || 0,
          actual_sales: Number(r.actual_sales) || 0,
          collection_target: Number(r.collection_target) || 0,
          actual_collection: Number(r.actual_collection) || 0,
          volume_target_mt: Number(((Number(r.sales_target) || 0) / 280000).toFixed(1)),
          record_date: String(r.record_date || today).slice(0, 10),
          is_demo: false,
        });
        inserted += 1;
      } else if (type === 'customers' && r.name) {
        const ch = String(r.channel || 'GT_FROZEN').trim().toUpperCase();
        const top = ch.startsWith('MT') ? 'MT' : ch;
        const sr = String(r.sr_name || '').trim();
        const isInc = !sr || sr.toLowerCase() === 'incharge';
        this.state.customers.unshift({
          erp_code: String(r.erp_code || `ERP-${Date.now() + i}`).trim(),
          name: String(r.name).trim(),
          sales_center_id: String(r.sales_center_id || 'SC-DHK-N').trim(),
          region: String(r.region || 'Dhaka').trim(),
          territory: '',
          status: 'active',
          record_date: today,
          is_demo: false,
          flags: { new_customer: true, incharge_gap: isInc },
          channel_mappings: [
            {
              id: Date.now() + i,
              channel: ch,
              top_channel: top,
              pgid: '',
              sr_name: isInc ? 'Incharge' : sr,
              incharge_name: String(r.incharge_name || 'Incharge').trim(),
              manager: '',
              responsible_type: isInc ? 'incharge' : 'sr',
              gap_days: isInc ? 1 : 0,
              total_target: Number(r.total_target) || 0,
              collection: 0,
            },
          ],
        });
        inserted += 1;
      }
    });

    this.state.bulkPreviewRows = [];
    this.renderBulkPreview();
    this.persistState();
    this.refreshAll();
    if (typeof DashboardApp !== 'undefined') DashboardApp.showToast(`Bulk uploaded ${inserted} record(s) into ${type}.`);
  },

  exportTargetMatrix() {
    const rows = this.state.srTargets
      .filter((t) => this.canViewChannel(t.channel_code))
      .map((r) => {
        const pct = r.target_amount > 0 ? Number(((r.actual_amount / r.target_amount) * 100).toFixed(1)) : 0;
        return [r.sr_name, r.channel_code, r.region, r.month, r.target_amount, r.actual_amount, r.actual_amount - r.target_amount, `${pct}%`];
      });
    DashboardExport.exportSingleTable(
      'Paragon Agro - SR Targets vs Actuals',
      ['SR Name', 'Channel', 'Region', 'Month', 'Target BDT', 'Actual BDT', 'Variance BDT', 'Achievement %'],
      rows,
      'Paragon_SR_Targets_Matrix.xlsx'
    );
  },

  // =========================================================================
  // MASTER DATA: CUSTOMERS, SALES CENTERS, EMPLOYEES, CHANNELS, PRODUCTS & CATEGORIES
  // =========================================================================
  renderCustomersMasterTab() {
    const tbody = document.getElementById('customersMasterTableBody');
    if (!tbody) return;
    const q = this.state.customerSearch.trim().toLowerCase();
    const chF = this.state.customerChannel;

    const visible = this.state.customers.filter((c) => {
      const allowedMaps = c.channel_mappings.filter((m) => this.canViewChannel(m.channel));
      if (allowedMaps.length === 0) return false;
      if (chF !== 'ALL' && !allowedMaps.some((m) => m.top_channel === chF || m.channel === chF)) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.erp_code.toLowerCase().includes(q) && !(c.region || '').toLowerCase().includes(q)) return false;
      return true;
    });

    tbody.innerHTML = visible
      .slice(0, 120)
      .map((c) => {
        const hasGtGap = c.channel_mappings.some((m) => m.channel === 'GT_FROZEN' && m.responsible_type === 'incharge');
        return `
          <tr class="${hasGtGap ? 'gt-frozen-gap-row' : ''}">
            <td style="font-family:monospace; font-weight:700;">${this.esc(c.erp_code)}</td>
            <td style="font-weight:${hasGtGap ? '800' : '600'}; ${hasGtGap ? 'text-decoration:underline; color:var(--color-rose);' : ''}">
              ${this.esc(c.name)}
              ${c.flags?.new_customer ? '<span class="badge badge-blue" style="margin-left:4px; font-size:0.65rem;">ℹ️ New</span>' : ''}
            </td>
            <td>${this.esc(c.sales_center_id)} • ${this.esc(c.region)}</td>
            <td>
              ${c.channel_mappings
                .filter((m) => this.canViewChannel(m.channel))
                .map(
                  (m) =>
                    `<span class="badge ${m.responsible_type === 'incharge' ? 'badge-rose' : 'badge-emerald'}" style="margin:1px 3px 1px 0;">
                      ${this.esc(m.channel)}: ${m.responsible_type === 'incharge' ? '⚠️ Incharge' : this.esc(m.sr_name)}
                    </span>`
                )
                .join('')}
            </td>
            <td style="font-size:0.75rem; color:var(--text-muted);">${this.esc(c.record_date || '-')}</td>
          </tr>
        `;
      })
      .join('');
  },

  addNewCustomer(event) {
    if (event) event.preventDefault();
    if (!this.can('add_customer')) return;
    const erp_code = (document.getElementById('newCustErp')?.value || '').trim().toUpperCase() || `ERP-${Date.now().toString().slice(-4)}`;
    const name = (document.getElementById('newCustName')?.value || '').trim();
    const sales_center_id = document.getElementById('newCustSc')?.value || 'SC-DHK-N';
    const channel = document.getElementById('newCustChannel')?.value || 'GT_FROZEN';
    const sr_name = (document.getElementById('newCustSr')?.value || '').trim();
    const incharge_name = (document.getElementById('newCustInc')?.value || '').trim() || 'Incharge';
    const region = (document.getElementById('newCustRegion')?.value || '').trim() || 'Dhaka';
    if (!name) return;

    const top_channel = channel.startsWith('MT') ? 'MT' : channel;
    const isInc = !sr_name || sr_name.toLowerCase() === 'incharge';

    this.state.customers.unshift({
      erp_code,
      name,
      sales_center_id,
      region,
      territory: '',
      status: 'active',
      record_date: new Date().toISOString().slice(0, 10),
      is_demo: false,
      flags: { new_customer: true, incharge_gap: isInc },
      channel_mappings: [
        {
          id: Date.now(),
          channel,
          top_channel,
          pgid: '',
          sr_name: isInc ? 'Incharge' : sr_name,
          incharge_name,
          manager: '',
          responsible_type: isInc ? 'incharge' : 'sr',
          gap_days: isInc ? 1 : 0,
          total_target: 250000,
          collection: 0,
        },
      ],
    });
    this.persistState();
    this.refreshAll();
    document.getElementById('addCustomerForm')?.reset();
    if (typeof DashboardApp !== 'undefined') DashboardApp.showToast(`Customer "${name}" added.`);
  },

  renderEmployeesTab() {
    const tbody = document.getElementById('employeesTableBody');
    if (!tbody) return;
    const f = this.state.employeeRoleFilter;
    const visible = this.state.employees.filter((e) => {
      if (!this.canViewChannel(e.channel)) return false;
      if (f !== 'ALL' && e.designation !== f) return false;
      return true;
    });

    tbody.innerHTML = visible
      .map(
        (e) => `
        <tr>
          <td style="font-family:monospace; font-weight:700;">${this.esc(e.code)}</td>
          <td style="font-weight:600;">${this.esc(e.name)}</td>
          <td><span class="badge ${e.designation === 'Manager' || e.designation === 'RSM' ? 'badge-emerald' : e.designation === 'Incharge' ? 'badge-amber' : 'badge-blue'}">${this.esc(e.designation)}</span></td>
          <td><span class="badge badge-blue">${this.esc(e.channel)}</span></td>
          <td>${this.esc(e.region)}</td>
          <td style="font-family:monospace; font-size:0.78rem;">${this.esc(e.phone || '-')}</td>
          <td><span class="badge badge-emerald">${this.esc(e.status)}</span></td>
        </tr>
      `
      )
      .join('');
  },

  addNewEmployee(event) {
    if (event) event.preventDefault();
    if (!this.can('add_employee')) return;
    const code = (document.getElementById('newEmpCode')?.value || '').trim().toUpperCase() || `PG-${Date.now().toString().slice(-4)}`;
    const name = (document.getElementById('newEmpName')?.value || '').trim();
    const designation = document.getElementById('newEmpDesig')?.value || 'SR';
    const channel = document.getElementById('newEmpChannel')?.value || 'GT_FROZEN';
    const region = (document.getElementById('newEmpRegion')?.value || '').trim() || 'Dhaka';
    const phone = (document.getElementById('newEmpPhone')?.value || '').trim();
    if (!name) return;

    this.state.employees.unshift({
      id: `EMP-${Date.now()}`,
      code,
      name,
      designation,
      channel,
      region,
      phone,
      status: 'active',
      is_demo: false,
    });
    this.persistState();
    this.refreshAll();
    document.getElementById('addEmployeeForm')?.reset();
    if (typeof DashboardApp !== 'undefined') DashboardApp.showToast(`Employee "${name}" (${designation}) added.`);
  },

  renderChannelsTab() {
    const tbody = document.getElementById('channelsMasterTableBody');
    if (!tbody) return;
    const visible = this.state.channels.filter((ch) => this.canViewChannel(ch.code));
    tbody.innerHTML = visible
      .map(
        (ch) => `
        <tr>
          <td style="font-family:monospace; font-weight:700;">${this.esc(ch.code)}</td>
          <td style="font-weight:700;"><span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:${this.esc(ch.color)}; margin-right:6px;"></span>${this.esc(ch.name)}</td>
          <td>${ch.parent ? `<span class="badge badge-blue">Sub of ${this.esc(ch.parent)}</span>` : '<span class="badge badge-emerald">Top-Level Channel</span>'}</td>
          <td style="font-family:monospace; font-size:0.76rem;">${this.esc(ch.color)}</td>
          <td>${this.state.categories.filter((c) => c.channel_id === ch.code).length} categories</td>
        </tr>
      `
      )
      .join('');
  },

  addNewChannel(event) {
    if (event) event.preventDefault();
    if (!this.can('add_channel')) {
      if (typeof DashboardApp !== 'undefined') DashboardApp.showToast('Only Super Admin can create new channels.');
      return;
    }
    const code = (document.getElementById('newChCode')?.value || '').trim().toUpperCase().replace(/\s+/g, '_');
    const name = (document.getElementById('newChName')?.value || '').trim();
    const parent = document.getElementById('newChParent')?.value || null;
    const color = document.getElementById('newChColor')?.value || '#06B6D4';
    if (!code || !name) return;
    if (this.state.channels.some((c) => c.code === code)) {
      if (typeof DashboardApp !== 'undefined') DashboardApp.showToast('Channel code already exists.');
      return;
    }

    this.state.channels.push({ code, name, parent: parent || null, color, is_demo: false });
    this.persistState();
    this.refreshAll();
    document.getElementById('addChannelForm')?.reset();
    if (typeof DashboardApp !== 'undefined') DashboardApp.showToast(`Channel "${name}" (${code}) created.`);
  },

  renderSalesCentersTab() {
    const scBody = document.getElementById('salesCentersTableBody');
    const catBody = document.getElementById('channelCategoriesTableBody');
    const skuBody = document.getElementById('skuConversionTableBody');
    const canEditSc = this.can('add_sales_center');

    const countsBySc = {};
    this.state.customers.forEach((c) => {
      countsBySc[c.sales_center_id] = (countsBySc[c.sales_center_id] || 0) + 1;
    });

    if (scBody) {
      const visibleCenters = this.state.salesCenters.filter((sc) => this.canViewChannel(sc.channel_code));
      scBody.innerHTML = visibleCenters
        .map(
          (sc) => `
          <tr>
            <td style="font-family:monospace; font-weight:700;">${this.esc(sc.code)}</td>
            <td style="font-weight:600;">${this.esc(sc.name)}</td>
            <td>${this.esc(sc.region)}</td>
            <td><span class="badge badge-blue">${this.esc(sc.channel_code)}</span></td>
            <td>${this.esc(sc.manager)}</td>
            <td style="font-weight:700;">${countsBySc[sc.id] || 0}</td>
            <td>
              ${
                canEditSc
                  ? `<div style="display:flex; gap:0.35rem;">
                      <button class="btn-action" style="height:26px; font-size:0.72rem;" onclick="ERPModules.openSalesCenterModal('${this.esc(sc.id)}')">Edit</button>
                      <button class="btn-action" style="height:26px; font-size:0.72rem; color:var(--color-rose);" onclick="ERPModules.deleteSalesCenter('${this.esc(sc.id)}')">Delete</button>
                    </div>`
                  : `<span class="badge badge-amber" style="font-size:0.68rem;">View Only</span>`
              }
            </td>
          </tr>
        `
        )
        .join('');
    }

    const chFilter = this.state.selectedCatalogChannel;
    if (catBody) {
      const cats = this.state.categories.filter((cat) => {
        if (!this.canViewChannel(cat.channel_id)) return false;
        if (chFilter === 'ALL') return true;
        if (chFilter === 'MT') return cat.channel_id.startsWith('MT');
        return cat.channel_id === chFilter;
      });
      catBody.innerHTML = cats
        .map(
          (c) => `
          <tr>
            <td style="font-family:monospace; font-weight:700;">${this.esc(c.code)}</td>
            <td style="font-weight:600;">${this.esc(c.name)}</td>
            <td><span class="badge badge-blue">${this.esc(c.channel_id)}</span></td>
            <td>${c.conversion_factor}</td>
          </tr>
        `
        )
        .join('');
    }

    if (skuBody) {
      const skus = this.state.skus.filter((sk) => {
        if (!this.canViewChannel(sk.channel_id)) return false;
        if (chFilter === 'ALL') return true;
        if (chFilter === 'MT') return sk.channel_id.startsWith('MT');
        return sk.channel_id === chFilter;
      });
      skuBody.innerHTML = skus
        .map(
          (sk) => `
          <tr>
            <td style="font-family:monospace; font-weight:700;">${this.esc(sk.sku)}</td>
            <td style="font-weight:600;">${this.esc(sk.name)}</td>
            <td><span class="badge badge-blue">${this.esc(sk.channel_id)}</span></td>
            <td>${this.esc(sk.category_id)}</td>
            <td><span class="badge badge-emerald">1 ${this.esc(sk.conversion_uom)} = ${sk.conversion_factor} ${this.esc(sk.base_uom)}</span></td>
          </tr>
        `
        )
        .join('');
    }

    // Sync select options for New Product / New Category / New Customer forms
    const prodCatSel = document.getElementById('newProdCat');
    if (prodCatSel) {
      prodCatSel.innerHTML = this.state.categories
        .map((c) => `<option value="${this.esc(c.code)}">[${this.esc(c.channel_id)}] ${this.esc(c.name)}</option>`)
        .join('');
    }
    const catChSel = document.getElementById('newCatChannel');
    if (catChSel) {
      catChSel.innerHTML = this.state.channels
        .map((c) => `<option value="${this.esc(c.code)}">${this.esc(c.name)} (${this.esc(c.code)})</option>`)
        .join('');
    }
    const custScSel = document.getElementById('newCustSc');
    if (custScSel) {
      custScSel.innerHTML = this.state.salesCenters
        .map((sc) => `<option value="${this.esc(sc.id)}">${this.esc(sc.name)}</option>`)
        .join('');
    }
  },

  addNewCategory(event) {
    if (event) event.preventDefault();
    if (!this.can('add_category')) {
      if (typeof DashboardApp !== 'undefined') DashboardApp.showToast('Only Super Admin can create new product categories.');
      return;
    }
    const code = (document.getElementById('newCatCode')?.value || '').trim().toUpperCase().replace(/\s+/g, '_');
    const name = (document.getElementById('newCatName')?.value || '').trim();
    const channel_id = document.getElementById('newCatChannel')?.value || 'GT_FROZEN';
    const conversion_factor = Math.max(1, Number(document.getElementById('newCatFactor')?.value) || 12);
    if (!code || !name) return;

    this.state.categories.unshift({ code, name, channel_id, conversion_factor, is_demo: false });
    this.persistState();
    this.refreshAll();
    document.getElementById('addCategoryForm')?.reset();
    if (typeof DashboardApp !== 'undefined') DashboardApp.showToast(`Product Category "${name}" added.`);
  },

  addNewProduct(event) {
    if (event) event.preventDefault();
    if (!this.can('add_product')) return;
    const sku = (document.getElementById('newProdSku')?.value || '').trim().toUpperCase();
    const name = (document.getElementById('newProdName')?.value || '').trim();
    const category_id = document.getElementById('newProdCat')?.value || '';
    const cat = this.state.categories.find((c) => c.code === category_id);
    const base_uom = (document.getElementById('newProdBaseUom')?.value || 'PCS').trim().toUpperCase();
    const conversion_uom = (document.getElementById('newProdConvUom')?.value || 'CTN').trim().toUpperCase();
    const conversion_factor = Math.max(1, Number(document.getElementById('newProdFactor')?.value) || 12);
    if (!sku || !name || !cat) return;

    this.state.skus.unshift({
      sku,
      name,
      category_id: cat.code,
      channel_id: cat.channel_id,
      base_uom,
      conversion_uom,
      conversion_factor,
      is_demo: false,
    });
    this.persistState();
    this.refreshAll();
    document.getElementById('addProductForm')?.reset();
    if (typeof DashboardApp !== 'undefined') DashboardApp.showToast(`Product SKU "${sku}" added.`);
  },

  openSalesCenterModal(centerId) {
    if (!this.can('add_sales_center')) return;
    const modal = document.getElementById('salesCenterModal');
    const existing = centerId ? this.state.salesCenters.find((s) => s.id === centerId) : null;
    this.state.editingCenterId = existing ? existing.id : null;

    document.getElementById('scModalTitle').textContent = existing ? `Edit ${existing.code}` : 'Add Sales Center';
    document.getElementById('scCodeInput').value = existing ? existing.code : '';
    document.getElementById('scNameInput').value = existing ? existing.name : '';
    document.getElementById('scRegionInput').value = existing ? existing.region : '';
    document.getElementById('scChannelInput').value = existing ? existing.channel_code : 'GT_FROZEN';
    document.getElementById('scManagerInput').value = existing ? existing.manager : '';
    if (modal) modal.classList.add('open');
  },

  closeSalesCenterModal(event) {
    if (event && event.target !== event.currentTarget) return;
    document.getElementById('salesCenterModal')?.classList.remove('open');
  },

  saveSalesCenter() {
    if (!this.can('add_sales_center')) return;
    const code = (document.getElementById('scCodeInput')?.value || '').trim().toUpperCase();
    const name = (document.getElementById('scNameInput')?.value || '').trim();
    const region = (document.getElementById('scRegionInput')?.value || '').trim();
    const channel_code = document.getElementById('scChannelInput')?.value || 'GT_FROZEN';
    const manager = (document.getElementById('scManagerInput')?.value || '').trim();
    if (!code || !name) return;

    if (this.state.editingCenterId) {
      const target = this.state.salesCenters.find((s) => s.id === this.state.editingCenterId);
      if (target) {
        target.code = code;
        target.name = name;
        target.region = region;
        target.channel_code = channel_code;
        target.manager = manager;
        target.is_demo = false;
      }
    } else {
      this.state.salesCenters.unshift({
        id: code,
        code,
        name,
        region,
        channel_code,
        manager,
        status: 'active',
        is_demo: false,
      });
    }
    this.persistState();
    this.closeSalesCenterModal();
    this.refreshAll();
    if (typeof DashboardApp !== 'undefined') DashboardApp.showToast(`Sales Center ${code} saved.`);
  },

  deleteSalesCenter(centerId) {
    if (!this.can('add_sales_center')) return;
    this.state.salesCenters = this.state.salesCenters.filter((s) => s.id !== centerId);
    this.persistState();
    this.refreshAll();
  },
};
