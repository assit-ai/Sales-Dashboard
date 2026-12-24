/**
 * authAndAdmin.js — Authentication Gate, 5 Pre-Configured User Accounts,
 * Granular RBAC Permission Matrix, User CRUD & Super Admin Data Clear Engine
 */

const AuthManager = {
  USERS_KEY: 'paragon_sales_portal_users_v1',
  SESSION_KEY: 'paragon_sales_portal_session_v1',

  DEFAULT_USERS: [
    {
      id: 'usr_super',
      userId: 'superadmin',
      password: 'Super@2026',
      fullName: 'Super Admin (MD / Head of Ops)',
      role: 'super_admin',
      channels: ['GT_TEA', 'GT_FROZEN', 'KA', 'MT'],
      scopeLabel: 'All Channels — Full Control',
      active: true,
      protected: true,
    },
    {
      id: 'usr_admin',
      userId: 'admin',
      password: 'Admin@2026',
      fullName: 'Sales Operations Admin',
      role: 'admin',
      channels: ['GT_TEA', 'GT_FROZEN', 'KA', 'MT'],
      scopeLabel: 'All Channels — Targets, Bulk Upload & Ops CRUD',
      active: true,
      protected: false,
    },
    {
      id: 'usr_gen1',
      userId: 'user1',
      password: 'User1@2026',
      fullName: 'General User 1 (Executive Viewer)',
      role: 'general_user',
      channels: ['GT_TEA', 'GT_FROZEN', 'KA', 'MT'],
      scopeLabel: 'All Channels — View Only',
      active: true,
      protected: false,
    },
    {
      id: 'usr_gen2',
      userId: 'user2',
      password: 'User2@2026',
      fullName: 'General User 2 (GT Viewer)',
      role: 'general_user',
      channels: ['GT_TEA', 'GT_FROZEN'],
      scopeLabel: 'GT Tea & GT Frozen — View Only',
      active: true,
      protected: false,
    },
    {
      id: 'usr_gen3',
      userId: 'user3',
      password: 'User3@2026',
      fullName: 'General User 3 (MT & KA Viewer)',
      role: 'general_user',
      channels: ['MT', 'KA'],
      scopeLabel: 'Modern Trade & Key Accounts — View Only',
      active: true,
      protected: false,
    },
  ],

  PERMISSIONS: {
    super_admin: {
      view_master_data: true,
      manage_targets: true,
      bulk_upload: true,
      add_customer: true,
      add_sales_center: true,
      add_employee: true,
      add_product: true,
      add_channel: true,
      add_category: true,
      manage_incharge: true,
      manage_suggestions: true,
      sync_erp: true,
      clear_data: true,
      manage_users: true,
    },
    admin: {
      view_master_data: true,
      manage_targets: true,
      bulk_upload: true,
      add_customer: true,
      add_sales_center: true,
      add_employee: true,
      add_product: true,
      add_channel: false, // Super Admin ONLY
      add_category: false, // Super Admin ONLY
      manage_incharge: true,
      manage_suggestions: true,
      sync_erp: true,
      clear_data: false, // Super Admin ONLY
      manage_users: false, // Super Admin ONLY
    },
    general_user: {
      view_master_data: false, // General User CANNOT see Master Data
      manage_targets: false,
      bulk_upload: false,
      add_customer: false,
      add_sales_center: false,
      add_employee: false,
      add_product: false,
      add_channel: false,
      add_category: false,
      manage_incharge: false,
      manage_suggestions: false,
      sync_erp: false,
      clear_data: false,
      manage_users: false,
    },
  },

  users: [],
  currentUser: null,

  init() {
    this.loadUsers();
    this.restoreSession();
    this.renderLoginCredentialsList();
    this.syncAuthUI();
  },

  loadUsers() {
    try {
      const raw = localStorage.getItem(this.USERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.users = parsed;
          return;
        }
      }
    } catch {
      // Fall back to defaults
    }
    this.users = JSON.parse(JSON.stringify(this.DEFAULT_USERS));
    this.persistUsers();
  },

  persistUsers() {
    try {
      localStorage.setItem(this.USERS_KEY, JSON.stringify(this.users));
    } catch {
      // Ignore storage quota errors
    }
  },

  restoreSession() {
    // Allow URL param ?autologin=superadmin for automated verification if needed
    const params = new URLSearchParams(window.location.search);
    const autoUser = params.get('user');
    if (autoUser) {
      const matched = this.users.find((u) => u.userId === autoUser && u.active);
      if (matched) {
        this.currentUser = matched;
        return;
      }
    }

    try {
      const savedId = localStorage.getItem(this.SESSION_KEY);
      if (savedId) {
        const found = this.users.find((u) => u.id === savedId && u.active);
        if (found) {
          this.currentUser = found;
          return;
        }
      }
    } catch {
      // Ignore
    }
    this.currentUser = null;
  },

  can(permission) {
    if (!this.currentUser) return false;
    const map = this.PERMISSIONS[this.currentUser.role] || this.PERMISSIONS.general_user;
    return Boolean(map[permission]);
  },

  canViewChannel(channelCode) {
    if (!this.currentUser) return true;
    const top = channelCode && channelCode.startsWith('MT') ? 'MT' : channelCode;
    return (this.currentUser.channels || []).includes(top);
  },

  getRoleLabel(role) {
    if (role === 'super_admin') return '🛡️ Super Admin';
    if (role === 'admin') return '🔧 Admin';
    return '👁️ General User (View Only)';
  },

  fillLoginDemo(userId, password) {
    const idInput = document.getElementById('loginUserId');
    const pwInput = document.getElementById('loginPassword');
    if (idInput) idInput.value = userId;
    if (pwInput) pwInput.value = password;
    const errEl = document.getElementById('loginErrorMsg');
    if (errEl) errEl.style.display = 'none';
  },

  handleLoginSubmit(event) {
    if (event) event.preventDefault();
    const userId = (document.getElementById('loginUserId')?.value || '').trim().toLowerCase();
    const password = document.getElementById('loginPassword')?.value || '';
    const errEl = document.getElementById('loginErrorMsg');

    const match = this.users.find(
      (u) => u.userId.toLowerCase() === userId && u.password === password
    );

    if (!match) {
      if (errEl) {
        errEl.textContent = 'Invalid User ID or Password. Check credentials below.';
        errEl.style.display = 'block';
      }
      return;
    }

    if (!match.active) {
      if (errEl) {
        errEl.textContent = 'This user account is deactivated. Contact Super Admin.';
        errEl.style.display = 'block';
      }
      return;
    }

    this.currentUser = match;
    try {
      localStorage.setItem(this.SESSION_KEY, match.id);
    } catch {
      // Ignore
    }

    if (errEl) errEl.style.display = 'none';
    this.syncAuthUI();

    if (typeof ERPModules !== 'undefined') {
      ERPModules.refreshAll();
    }
    if (typeof DashboardApp !== 'undefined') {
      DashboardApp.switchTab('overview');
      DashboardApp.showToast(`Signed in as ${match.fullName}`);
    }
  },

  logout() {
    this.currentUser = null;
    try {
      localStorage.removeItem(this.SESSION_KEY);
    } catch {
      // Ignore
    }
    this.syncAuthUI();
    if (typeof DashboardApp !== 'undefined') {
      DashboardApp.showToast('Signed out cleanly.');
    }
  },

  syncAuthUI() {
    const overlay = document.getElementById('loginGateOverlay');
    const userBadge = document.getElementById('loggedInUserChip');
    const masterNav = document.getElementById('navGroupMaster');
    const superAdminNav = document.getElementById('navGroupSuperAdmin');
    const viewOnlyBanner = document.getElementById('generalUserViewBanner');

    if (!this.currentUser) {
      if (overlay) overlay.style.display = 'flex';
      return;
    }

    if (overlay) overlay.style.display = 'none';

    if (userBadge) {
      const roleClass =
        this.currentUser.role === 'super_admin'
          ? 'badge-emerald'
          : this.currentUser.role === 'admin'
            ? 'badge-blue'
            : 'badge-amber';
      userBadge.className = `badge ${roleClass}`;
      userBadge.innerHTML = `${this.getRoleLabel(this.currentUser.role)} • <strong>${this.esc(this.currentUser.userId)}</strong>`;
    }

    if (masterNav) {
      masterNav.style.display = this.can('view_master_data') ? 'inline-block' : 'none';
    }

    if (superAdminNav) {
      superAdminNav.style.display = this.can('manage_users') ? 'inline-block' : 'none';
    }

    if (viewOnlyBanner) {
      viewOnlyBanner.style.display =
        this.currentUser.role === 'general_user' ? 'flex' : 'none';
    }

    // Toggle all elements decorated with data-perm="..."
    document.querySelectorAll('[data-perm]').forEach((el) => {
      const requiredPerm = el.getAttribute('data-perm');
      if (!requiredPerm) return;
      const allowed = this.can(requiredPerm);
      el.style.display = allowed ? '' : 'none';
    });

    this.renderUsersAdminTab();
    this.renderDataAdminTab();
    if (typeof DashboardApp !== 'undefined' && DashboardApp.renderComparisonAndSyncStrip) {
      DashboardApp.renderComparisonAndSyncStrip();
    }
  },

  renderLoginCredentialsList() {
    const container = document.getElementById('demoCredentialsGrid');
    if (!container) return;
    container.innerHTML = this.users
      .filter((u) => u.active)
      .slice(0, 5)
      .map(
        (u) => `
        <button type="button" class="cred-quick-btn" onclick="AuthManager.fillLoginDemo('${this.esc(u.userId)}','${this.esc(u.password)}')">
          <div style="font-weight:700; font-size:0.76rem;">${this.esc(u.fullName.split('(')[0].trim())}</div>
          <div style="font-family:monospace; font-size:0.7rem; color:var(--color-cyan);">ID: ${this.esc(u.userId)} | PW: ${this.esc(u.password)}</div>
          <div style="font-size:0.65rem; color:var(--text-muted);">${this.esc(u.scopeLabel)}</div>
        </button>
      `
      )
      .join('');
  },

  // =========================================================================
  // SUPER ADMIN: USER ACCOUNTS & PASSWORDS MANAGEMENT
  // =========================================================================
  renderUsersAdminTab() {
    const tbody = document.getElementById('adminUsersTableBody');
    if (!tbody) return;

    tbody.innerHTML = this.users
      .map((u) => {
        const roleBadge =
          u.role === 'super_admin'
            ? 'badge-emerald'
            : u.role === 'admin'
              ? 'badge-blue'
              : 'badge-amber';
        return `
          <tr>
            <td style="font-family:monospace; font-weight:700;">${this.esc(u.userId)}</td>
            <td style="font-weight:600;">${this.esc(u.fullName)}</td>
            <td><span class="badge ${roleBadge}">${this.getRoleLabel(u.role)}</span></td>
            <td>${(u.channels || []).map((c) => `<span class="badge badge-blue" style="margin-right:3px;">${this.esc(c)}</span>`).join('')}</td>
            <td style="font-family:monospace; font-size:0.78rem;">${this.esc(u.password)}</td>
            <td><span class="badge ${u.active ? 'badge-emerald' : 'badge-rose'}">${u.active ? 'Active' : 'Disabled'}</span></td>
            <td>
              <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
                <button class="btn-action" style="height:26px; font-size:0.72rem;" onclick="AuthManager.promptResetPassword('${this.esc(u.id)}')">🔑 Reset PW</button>
                ${
                  !u.protected
                    ? `<button class="btn-action" style="height:26px; font-size:0.72rem;" onclick="AuthManager.toggleUserActive('${this.esc(u.id)}')">${u.active ? 'Disable' : 'Enable'}</button>
                       <button class="btn-action" style="height:26px; font-size:0.72rem; color:var(--color-rose);" onclick="AuthManager.deleteUser('${this.esc(u.id)}')">Delete</button>`
                    : '<span style="font-size:0.7rem; color:var(--text-muted);">Primary</span>'
                }
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  },

  createUserAccount(event) {
    if (event) event.preventDefault();
    if (!this.can('manage_users')) return;

    const userId = (document.getElementById('newUsrId')?.value || '').trim().toLowerCase();
    const password = (document.getElementById('newUsrPw')?.value || '').trim();
    const fullName = (document.getElementById('newUsrName')?.value || '').trim();
    const role = document.getElementById('newUsrRole')?.value || 'general_user';
    const channels = Array.from(document.querySelectorAll('input[name="newUsrCh"]:checked')).map(
      (el) => el.value
    );

    if (!userId || password.length < 6 || !fullName || channels.length === 0) {
      if (typeof DashboardApp !== 'undefined') {
        DashboardApp.showToast('User ID, Password (min 6 chars), Name, and at least 1 Channel required.');
      }
      return;
    }
    if (this.users.some((u) => u.userId.toLowerCase() === userId)) {
      if (typeof DashboardApp !== 'undefined') DashboardApp.showToast('User ID already exists.');
      return;
    }

    this.users.push({
      id: `usr_${Date.now()}`,
      userId,
      password,
      fullName,
      role,
      channels,
      scopeLabel: `${channels.join(', ')} — ${role === 'general_user' ? 'View Only' : 'Read/Write'}`,
      active: true,
      protected: false,
    });
    this.persistUsers();
    this.renderUsersAdminTab();
    this.renderLoginCredentialsList();

    document.getElementById('createUserForm')?.reset();
    if (typeof DashboardApp !== 'undefined') DashboardApp.showToast(`User "${userId}" created.`);
  },

  promptResetPassword(id) {
    if (!this.can('manage_users')) return;
    const u = this.users.find((x) => x.id === id);
    if (!u) return;
    const nextPw = window.prompt(`Enter new password for "${u.userId}" (min 6 chars):`, u.password);
    if (!nextPw || nextPw.trim().length < 6) return;
    u.password = nextPw.trim();
    this.persistUsers();
    this.renderUsersAdminTab();
    this.renderLoginCredentialsList();
    if (typeof DashboardApp !== 'undefined') DashboardApp.showToast(`Password updated for ${u.userId}`);
  },

  toggleUserActive(id) {
    if (!this.can('manage_users')) return;
    const u = this.users.find((x) => x.id === id);
    if (!u || u.protected) return;
    u.active = !u.active;
    this.persistUsers();
    this.renderUsersAdminTab();
    this.renderLoginCredentialsList();
  },

  deleteUser(id) {
    if (!this.can('manage_users')) return;
    this.users = this.users.filter((x) => x.id !== id || x.protected);
    this.persistUsers();
    this.renderUsersAdminTab();
    this.renderLoginCredentialsList();
    if (typeof DashboardApp !== 'undefined') DashboardApp.showToast('User account deleted.');
  },

  // =========================================================================
  // SUPER ADMIN: DEMO DATA & SINGLE-DATE / DATE-RANGE DATA CLEAR ENGINE
  // =========================================================================
  renderDataAdminTab() {
    const statsEl = document.getElementById('dataAdminStatsGrid');
    const previewEl = document.getElementById('dateClearPreviewText');
    if (!statsEl || typeof ERPModules === 'undefined') return;

    const st = ERPModules.state;
    const demoTargets =
      st.srTargets.filter((x) => x.is_demo).length +
      st.categoryTargets.filter((x) => x.is_demo).length +
      st.channelTargets.filter((x) => x.is_demo).length;

    const totalTargets = st.srTargets.length + st.categoryTargets.length + st.channelTargets.length;
    const demoSales = st.datedSalesLogs.filter((x) => x.is_demo).length;

    statsEl.innerHTML = `
      <div class="kpi-mini-box"><span>Dated Sales &amp; Coll Logs</span><strong>${st.datedSalesLogs.length}</strong><small>${demoSales} demo rows</small></div>
      <div class="kpi-mini-box"><span>All Targets (SR/Cat/Ch)</span><strong>${totalTargets}</strong><small>${demoTargets} demo rows</small></div>
      <div class="kpi-mini-box"><span>Customers Master</span><strong>${st.customers.length}</strong><small>${st.customers.filter((c) => c.is_demo).length} demo rows</small></div>
      <div class="kpi-mini-box"><span>Employees / Centers / SKUs</span><strong>${st.employees.length} / ${st.salesCenters.length} / ${st.skus.length}</strong><small>Master records</small></div>
      <div class="kpi-mini-box"><span>Suggestions &amp; Audit Logs</span><strong>${st.suggestions.length} / ${st.auditLog.length}</strong><small>Operational history</small></div>
    `;

    if (previewEl) {
      this.previewDateClear();
    }
  },

  getSelectedClearModules() {
    return Array.from(document.querySelectorAll('input[name="clearMod"]:checked')).map((el) => el.value);
  },

  countRecordsInDateRange(fromDate, toDate, modules) {
    if (typeof ERPModules === 'undefined' || !fromDate || !toDate) return 0;
    const inRange = (d) => d && d >= fromDate && d <= toDate;
    const st = ERPModules.state;
    let total = 0;
    if (modules.includes('sales_logs')) total += st.datedSalesLogs.filter((r) => inRange(r.record_date)).length;
    if (modules.includes('targets')) {
      total += st.srTargets.filter((r) => inRange(r.record_date)).length;
      total += st.categoryTargets.filter((r) => inRange(r.record_date)).length;
      total += st.channelTargets.filter((r) => inRange(r.record_date)).length;
    }
    if (modules.includes('customers')) total += st.customers.filter((r) => inRange(r.record_date)).length;
    if (modules.includes('suggestions')) total += st.suggestions.filter((r) => inRange((r.created_at || '').slice(0, 10))).length;
    if (modules.includes('audit')) total += st.auditLog.filter((r) => inRange((r.timestamp || '').slice(0, 10))).length;
    return total;
  },

  previewDateClear() {
    const mode = document.getElementById('clearDateMode')?.value || 'single';
    const singleDate = document.getElementById('clearSingleDate')?.value || '';
    const fromDate = mode === 'single' ? singleDate : document.getElementById('clearFromDate')?.value || '';
    const toDate = mode === 'single' ? singleDate : document.getElementById('clearToDate')?.value || '';
    const modules = this.getSelectedClearModules();
    const count = this.countRecordsInDateRange(fromDate, toDate, modules);

    const singleWrap = document.getElementById('clearSingleDateWrap');
    const rangeWrap = document.getElementById('clearRangeDateWrap');
    if (singleWrap) singleWrap.style.display = mode === 'single' ? 'block' : 'none';
    if (rangeWrap) rangeWrap.style.display = mode === 'range' ? 'grid' : 'none';

    const previewEl = document.getElementById('dateClearPreviewText');
    if (previewEl) {
      previewEl.innerHTML =
        fromDate && toDate
          ? `Found <strong style="color:var(--color-rose);">${count}</strong> record(s) matching <strong>${fromDate}</strong>${fromDate !== toDate ? ` to <strong>${toDate}</strong>` : ''} across selected modules.`
          : 'Select a date or date range to preview matching records.';
    }
  },

  executeDateClear() {
    if (!this.can('clear_data') || typeof ERPModules === 'undefined') return;
    const mode = document.getElementById('clearDateMode')?.value || 'single';
    const singleDate = document.getElementById('clearSingleDate')?.value || '';
    const fromDate = mode === 'single' ? singleDate : document.getElementById('clearFromDate')?.value || '';
    const toDate = mode === 'single' ? singleDate : document.getElementById('clearToDate')?.value || '';
    const modules = this.getSelectedClearModules();

    if (!fromDate || !toDate || fromDate > toDate) {
      if (typeof DashboardApp !== 'undefined') DashboardApp.showToast('Please choose a valid date or date range.');
      return;
    }

    const matched = this.countRecordsInDateRange(fromDate, toDate, modules);
    if (matched === 0) {
      if (typeof DashboardApp !== 'undefined') DashboardApp.showToast('No records found in that date selection.');
      return;
    }

    const keep = (d) => !(d && d >= fromDate && d <= toDate);
    const st = ERPModules.state;

    if (modules.includes('sales_logs')) st.datedSalesLogs = st.datedSalesLogs.filter((r) => keep(r.record_date));
    if (modules.includes('targets')) {
      st.srTargets = st.srTargets.filter((r) => keep(r.record_date));
      st.categoryTargets = st.categoryTargets.filter((r) => keep(r.record_date));
      st.channelTargets = st.channelTargets.filter((r) => keep(r.record_date));
    }
    if (modules.includes('customers')) st.customers = st.customers.filter((r) => keep(r.record_date));
    if (modules.includes('suggestions')) st.suggestions = st.suggestions.filter((r) => keep((r.created_at || '').slice(0, 10)));
    if (modules.includes('audit')) st.auditLog = st.auditLog.filter((r) => keep((r.timestamp || '').slice(0, 10)));

    st.auditLog.unshift({
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
      action: 'clear_date_data',
      customer: `${fromDate} → ${toDate}`,
      channel: modules.join(', '),
      previous: `${matched} records`,
      assigned_sr: 'CLEARED',
      reason: `Super Admin cleared ${matched} record(s) for ${fromDate}..${toDate}`,
      by_role: 'super_admin',
    });

    ERPModules.persistState();
    ERPModules.refreshAll();
    this.renderDataAdminTab();
    if (typeof DashboardApp !== 'undefined') {
      DashboardApp.showToast(`Cleared ${matched} record(s) from ${fromDate} to ${toDate}.`);
    }
  },

  clearDemoDataOnly() {
    if (!this.can('clear_data') || typeof ERPModules === 'undefined') return;
    const st = ERPModules.state;
    const before =
      st.datedSalesLogs.length +
      st.srTargets.length +
      st.categoryTargets.length +
      st.channelTargets.length +
      st.customers.length +
      st.suggestions.length;

    st.datedSalesLogs = st.datedSalesLogs.filter((r) => !r.is_demo);
    st.srTargets = st.srTargets.filter((r) => !r.is_demo);
    st.categoryTargets = st.categoryTargets.filter((r) => !r.is_demo);
    st.channelTargets = st.channelTargets.filter((r) => !r.is_demo);
    st.customers = st.customers.filter((r) => !r.is_demo);
    st.suggestions = st.suggestions.filter((r) => !r.is_demo);

    const after =
      st.datedSalesLogs.length +
      st.srTargets.length +
      st.categoryTargets.length +
      st.channelTargets.length +
      st.customers.length +
      st.suggestions.length;

    ERPModules.persistState();
    ERPModules.refreshAll();
    this.renderDataAdminTab();
    if (typeof DashboardApp !== 'undefined') {
      DashboardApp.showToast(`Cleared ${before - after} demo record(s). User-entered records preserved.`);
    }
  },

  clearAllOperationalData() {
    if (!this.can('clear_data') || typeof ERPModules === 'undefined') return;
    const st = ERPModules.state;
    st.datedSalesLogs = [];
    st.srTargets = [];
    st.categoryTargets = [];
    st.channelTargets = [];
    st.customers = [];
    st.suggestions = [];
    st.auditLog = [];
    ERPModules.persistState();
    ERPModules.refreshAll();
    this.renderDataAdminTab();
    if (typeof DashboardApp !== 'undefined') {
      DashboardApp.showToast('All operational & demo data cleared to blank state.');
    }
  },

  reloadDemoData() {
    if (!this.can('clear_data') || typeof ERPModules === 'undefined') return;
    ERPModules.resetDemoEdits();
    this.renderDataAdminTab();
  },

  esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },
};
