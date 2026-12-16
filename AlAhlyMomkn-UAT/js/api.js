// =====================================================
// AL AHLY MOMKN UAT SYSTEM — REST API CLIENT LAYER
// Connects Frontend seamlessly with the Backend Server
// =====================================================

const IS_LOCAL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const API_BASE_URL = IS_LOCAL ? `${window.location.origin}/api` : '/api';

const API = {
  isOnline: false,

  async checkHealth() {
    // On Cloudflare / any non-localhost host: force offline/localStorage mode
    if (!IS_LOCAL) {
      this.isOnline = false;
      this.updateBackendIndicator(false);
      return null;
    }
    try {
      const res = await fetch(`${API_BASE_URL}/health`, { method: 'GET' });
      if (res.ok) {
        const data = await res.json();
        this.isOnline = true;
        console.log('✅ Connected to UAT Backend Server:', data.server, '| DB:', data.database);
        this.updateBackendIndicator(true, data.server, data.database || '');
        return data;
      }
    } catch (e) {
      this.isOnline = false;
      this.updateBackendIndicator(false);
    }
    return null;
  },

  updateBackendIndicator(online, serverName = '', dbLabel = '') {
    this._lastBackendState = { online, serverName, dbLabel };
    const el = document.getElementById('backendStatusBadge');
    if (!el) return;
    const tr = typeof t === 'function' ? t : (k) => k;
    if (online) {
      el.className = 'backend-badge online';
      const isPg = dbLabel && dbLabel.toLowerCase().includes('postgresql') && dbLabel.includes('Connected');
      const badgeText = isPg ? tr('topbar.pgConnected') : tr('topbar.backendConnected');
      el.innerHTML = `<span class="pulse-dot-green"></span> <span>${badgeText}</span>`;
      el.title = `${badgeText} (${dbLabel || serverName})`;
    } else {
      el.className = 'backend-badge offline';
      el.innerHTML = `<span class="pulse-dot-amber"></span> <span>${tr('topbar.offlineMode')}</span>`;
      el.title = tr('topbar.offlineMode');
    }
  },

  async login(username, password) {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async getTestCases() {
    try {
      const res = await fetch(`${API_BASE_URL}/testcases`);
      if (res.ok) return await res.json();
    } catch (e) {}
    return null;
  },

  async createTestCase(data) {
    try {
      const res = await fetch(`${API_BASE_URL}/testcases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (res.ok) return await res.json();
    } catch (e) {}
    return null;
  },

  async getBugs() {
    try {
      const res = await fetch(`${API_BASE_URL}/bugs`);
      if (res.ok) return await res.json();
    } catch (e) {}
    return null;
  },

  async createBug(data) {
    try {
      const res = await fetch(`${API_BASE_URL}/bugs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (res.ok) return await res.json();
    } catch (e) {}
    return null;
  },

  async syncWithBackend() {
    const health = await this.checkHealth();
    if (!health) return;

    // Fetch live data from backend
    const [tcs, bugs] = await Promise.all([this.getTestCases(), this.getBugs()]);
    if (Array.isArray(tcs) && tcs.length > 0) {
      window.DB.testCases = tcs;
    }
    if (Array.isArray(bugs) && bugs.length > 0) {
      window.DB.bugs = bugs;
    }
    if (typeof saveDB === 'function') saveDB();
    if (typeof renderTestCases === 'function') renderTestCases();
    if (typeof renderBugs === 'function') renderBugs();
    if (typeof renderDashboard === 'function') renderDashboard();
  }
};

// Check backend on window load
window.addEventListener('DOMContentLoaded', () => {
  API.checkHealth().then(online => {
    if (online) {
      API.syncWithBackend();
    }
  });
});
