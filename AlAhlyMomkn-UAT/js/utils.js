// =====================================================
// UTILITIES
// =====================================================

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' });
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' }) +
         ' ' + d.toLocaleTimeString('en-GB', { hour:'2-digit', minute:'2-digit' });
}

function statusBadge(status) {
  const map = {
    'Pending': 'badge-pending',
    'In Progress': 'badge-inprogress',
    'Passed': 'badge-passed',
    'Failed': 'badge-failed',
    'Blocked': 'badge-blocked',
    'Open': 'badge-open',
    'Resolved': 'badge-resolved',
    'Closed': 'badge-closed',
    'Reopened': 'badge-reopened'
  };
  const keyMap = {
    'Pending': 'status.pending',
    'In Progress': 'status.inProgress',
    'Passed': 'status.passed',
    'Failed': 'status.failed',
    'Blocked': 'status.blocked',
    'Open': 'status.open',
    'Resolved': 'status.resolved',
    'Closed': 'status.closed',
    'Reopened': 'status.reopened'
  };
  const label = typeof t === 'function' ? t(keyMap[status] || status) : status;
  const cls = map[status] || '';
  return `<span class="badge ${cls}">${label}</span>`;
}

function priorityBadge(p) {
  const map = { Critical:'badge-critical', High:'badge-high', Medium:'badge-medium', Low:'badge-low' };
  const dot = { Critical:'dot-critical', High:'dot-high', Medium:'dot-medium', Low:'dot-low' };
  const keyMap = {
    Critical: 'priority.critical',
    High: 'priority.high',
    Medium: 'priority.medium',
    Low: 'priority.low'
  };
  const label = typeof t === 'function' ? t(keyMap[p] || p) : p;
  return `<span class="badge ${map[p]||''}"><span class="priority-dot ${dot[p]||''}"></span>${label}</span>`;
}

function avatarColors(name) {
  const colors = ['#1A56DB','#059669','#7C3AED','#D97706','#DC2626','#0891B2','#0D9488'];
  let h = 0;
  for (let c of (name||'?')) h += c.charCodeAt(0);
  return colors[h % colors.length];
}

function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0,2);
}

function getUserName(id) {
  const u = DB.users.find(u => u.id === id);
  return u ? u.name : '—';
}

function getRoleName(id) {
  const r = DB.roles.find(r => r.id === id);
  if (!r) return '—';
  if (typeof t === 'function') {
    const translated = t('role.' + id);
    if (translated && translated !== 'role.' + id) return translated;
  }
  return r.name;
}

function showToast(msg, type = 'success') {
  const icons = { success:'fas fa-circle-check', error:'fas fa-circle-xmark', warning:'fas fa-triangle-exclamation', info:'fas fa-circle-info' };
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<i class="${icons[type]||icons.info}"></i><span>${msg}</span>`;
  document.getElementById('toastContainer').appendChild(t);
  setTimeout(() => { t.style.opacity='0'; t.style.transform='translateX(20px)'; t.style.transition='.3s'; setTimeout(()=>t.remove(),300); }, 3000);
}

// Modal helpers
function openModal(title, bodyHTML, footerHTML, size) {
  const overlay = document.getElementById('modalOverlay');
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = bodyHTML;
  document.getElementById('modalFooter').innerHTML = footerHTML || '';
  if (size === 'lg') document.getElementById('modalBox').style.maxWidth = '800px';
  else if (size === 'sm') document.getElementById('modalBox').style.maxWidth = '480px';
  else document.getElementById('modalBox').style.maxWidth = '640px';
  overlay.classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.add('hidden');
}

// Pagination builder
function buildPagination(containerId, total, perPage, currentPage, onPageChange) {
  const totalPages = Math.ceil(total / perPage);
  const c = document.getElementById(containerId);
  if (!c) return;
  const start = (currentPage - 1) * perPage + 1;
  const end = Math.min(currentPage * perPage, total);
  const showingText = typeof t === 'function' 
    ? t('tc.showingRecords', { start: total === 0 ? 0 : start, end, total })
    : `Showing ${total === 0 ? 0 : start}–${end} of ${total} records`;

  c.innerHTML = `
    <span>${showingText}</span>
    <div class="pagination-btns">
      <button class="page-btn" ${currentPage===1?'disabled':''} onclick="(${onPageChange})(${currentPage-1})">‹</button>
      ${Array.from({length:totalPages},(_,i)=>
        `<button class="page-btn ${i+1===currentPage?'active':''}" onclick="(${onPageChange})(${i+1})">${i+1}</button>`
      ).join('')}
      <button class="page-btn" ${currentPage===totalPages||totalPages===0?'disabled':''} onclick="(${onPageChange})(${currentPage+1})">›</button>
    </div>`;
}

// Sort helper
function sortArray(arr, key, dir) {
  return [...arr].sort((a, b) => {
    let av = a[key] ?? '', bv = b[key] ?? '';
    if (typeof av === 'string') av = av.toLowerCase(), bv = bv.toLowerCase();
    if (av < bv) return dir === 'asc' ? -1 : 1;
    if (av > bv) return dir === 'asc' ? 1 : -1;
    return 0;
  });
}

// Export to CSV
function exportCSV(data, filename) {
  if (!data.length) { showToast('No data to export', 'warning'); return; }
  const keys = Object.keys(data[0]);
  const csv = [keys.join(','), ...data.map(r => keys.map(k => `"${String(r[k]||'').replace(/"/g,'""')}"`).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  a.click(); URL.revokeObjectURL(url);
  addAuditEntry('EXPORT', 'Report', `Exported ${filename}`);
  showToast(`Exported ${filename}`);
}

// Deep clone
function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

// Date helpers
function isSameDay(d1, d2) {
  return d1.getFullYear()===d2.getFullYear() && d1.getMonth()===d2.getMonth() && d1.getDate()===d2.getDate();
}
function isSameMonth(d1, d2) {
  return d1.getFullYear()===d2.getFullYear() && d1.getMonth()===d2.getMonth();
}
function isSameYear(d1, d2) {
  return d1.getFullYear()===d2.getFullYear();
}
function isInRange(d, from, to) {
  return d >= from && d <= to;
}

// Debounce
function debounce(fn, ms=250) {
  let t; return (...a) => { clearTimeout(t); t = setTimeout(()=>fn(...a), ms); };
}

// Update nav badges
function updateBadges() {
  const openBugs = DB.bugs.filter(b => b.status === 'Open' || b.status === 'Reopened').length;
  const totalTC = DB.testCases.length;
  document.getElementById('tcBadge').textContent = totalTC;
  document.getElementById('bugBadge').textContent = openBugs;
}

// Update module filter
function populateModuleFilter() {
  const sel = document.getElementById('tcModuleFilter');
  if (!sel) return;
  const allModulesText = typeof t === 'function' ? t('tc.allModules') : 'All Projects';
  sel.innerHTML = `<option value="">${allModulesText}</option>`;
  const modules = DB.settings?.modules || MODULES;
  modules.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m; opt.textContent = m;
    sel.appendChild(opt);
  });
}

function populateUserRoleFilter() {
  const sel = document.getElementById('userRoleFilter');
  if (!sel) return;
  const allRolesText = typeof t === 'function' ? t('users.allRoles') : 'All Roles';
  sel.innerHTML = `<option value="">${allRolesText}</option>`;
  DB.roles.forEach(r => {
    const opt = document.createElement('option');
    opt.value = r.id; 
    opt.textContent = typeof getRoleName === 'function' ? getRoleName(r.id) : r.name;
    sel.appendChild(opt);
  });
}

function populateAutoAssignSelect() {
  const sel = document.getElementById('sysAutoAssign');
  if (!sel) return;
  sel.innerHTML = '';
  DB.users.forEach(u => {
    const opt = document.createElement('option');
    opt.value = u.id; opt.textContent = u.name;
    if (DB.settings.autoAssign === u.id) opt.selected = true;
    sel.appendChild(opt);
  });
}

// Confirm dialog
function confirmAction(msg, onConfirm) {
  if (confirm(msg)) onConfirm();
}

// Current session user
function currentUser() {
  const s = JSON.parse(sessionStorage.getItem('aam_session') || '{}');
  return DB.users.find(u => u.id === s.userId) || null;
}

function currentRole() {
  const u = currentUser();
  if (!u) return null;
  return DB.roles.find(r => r.id === u.role) || null;
}

function hasPermission(perm) {
  const r = currentRole();
  if (!r) return false;
  return r.permissions.includes(perm);
}
