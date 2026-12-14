// =====================================================
// MAIN APP — Navigation, Init, Settings, Notifications
// =====================================================

function allowedPage(page) {
 const user=typeof currentUser==='function'?currentUser():null;
 if(!user)return false;
 if(user.role==='role-super')return true;
 if(user.role==='role-pmo')return page==='reports';
 const requirements={dashboard:null,releaseNotes:'view_reports',testCases:'run_tc',bugs:'create_bug',generator:'create_tc',users:'manage_users',roles:'manage_roles',reports:'view_reports',auditLog:'view_audit',settings:'manage_settings'};
 return Object.hasOwn(requirements,page) && (!requirements[page] || hasPermission(requirements[page]));
}
function enforceRoleUI() {
 const user=typeof currentUser==='function'?currentUser():null;
 if(!user)return;
 document.querySelectorAll('[data-page]').forEach(el=>{
   const page=el.dataset.page;
   if(page)el.style.display=allowedPage(page)?'':'none';
 });
 if(user.role==='role-pmo')navigateTo('reports');
}
function navigateTo(page) {
 if(!allowedPage(page)) {page='reports';if(!allowedPage(page))return;}

  // Update active nav
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.page === page);
  });

  // Hide all pages
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

  // Show target page
  const target = document.getElementById(`page-${page}`);
  if (target) target.classList.add('active');

  // Update page title
  const titles = {
    dashboard: typeof t === 'function' ? t('title.dashboard') : 'Dashboard',
    releaseNotes: 'Release Notes',
    testCases: typeof t === 'function' ? t('title.testCases') : 'Test Cases',
    bugs: typeof t === 'function' ? t('title.bugs') : 'Bug Tracker',
    generator: typeof t === 'function' ? t('title.generator') : 'AI Note to Test Case Generator ✨',
    users: typeof t === 'function' ? t('title.users') : 'User Management',
    roles: typeof t === 'function' ? t('title.roles') : 'Roles & Permissions',
    reports: typeof t === 'function' ? t('title.reports') : 'Reports',
    auditLog: typeof t === 'function' ? t('title.auditLog') : 'Audit Log',
    settings: typeof t === 'function' ? t('title.settings') : 'Settings'
  };
  document.getElementById('pageTitle').textContent = titles[page] || page;

  // Render page content
  switch (page) {
    case 'dashboard': renderDashboard(); break;
    case 'releaseNotes': if(typeof renderReleaseNotes==='function')renderReleaseNotes(); break;
    case 'testCases': renderTestCases(); break;
    case 'bugs': renderBugs(); break;
    case 'generator': updateApiKeyButtonState(); break;
    case 'users': renderUsers(); break;
    case 'roles': renderRoles(); break;
    case 'reports': if(typeof renderSummaryReports==='function')renderSummaryReports(); break;
    case 'auditLog': renderAuditLog(); break;
    case 'settings': renderSettings(); break;
  }

  // Close mobile sidebar
  document.getElementById('sidebar').classList.remove('mobile-open');
}

function renderSettings() {
  const user = currentUser();
  if (!user) return;
  if (document.getElementById('settingName')) document.getElementById('settingName').value = user.name;
  if (document.getElementById('settingEmail')) document.getElementById('settingEmail').value = user.email;
  if (document.getElementById('settingDept')) document.getElementById('settingDept').value = user.department || '';
  if (document.getElementById('sysName')) document.getElementById('sysName').value = DB.settings.systemName || '';
  if (document.getElementById('sysModules')) document.getElementById('sysModules').value = (DB.settings.modules||[]).join(',');
  populateAutoAssignSelect();

  // Sync theme buttons
  document.querySelectorAll('.theme-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.theme === (DB.settings.theme || 'light'));
  });

  // Sync accent swatches
  document.querySelectorAll('.swatch').forEach(s => {
    s.classList.toggle('active', s.dataset.color === (DB.settings.accentColor || '#1A56DB'));
  });

  // Sync language buttons
  const currentLang = typeof getCurrentLanguage === 'function' ? getCurrentLanguage() : 'en';
  document.querySelectorAll('.lang-choice-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === currentLang);
  });
}

function applyTheme(theme) {
  if (theme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
  document.querySelectorAll('.theme-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.theme === theme);
  });
}

function applyAccent(color) {
  document.documentElement.style.setProperty('--primary', color);
  const hex = color.replace('#','');
  const r = parseInt(hex.slice(0,2),16), g = parseInt(hex.slice(2,4),16), b = parseInt(hex.slice(4,6),16);
  document.documentElement.style.setProperty('--primary-light', `rgba(${r},${g},${b},.12)`);
  document.documentElement.style.setProperty('--primary-dark', `rgba(${Math.max(r-30,0)},${Math.max(g-30,0)},${Math.max(b-30,0)},1)`);
}

function renderNotifications() {
  const list = document.getElementById('notifList');
  if (!list) return;
  const notifs = DB.notifications || [];
  const unread = notifs.filter(n => !n.read).length;
  document.getElementById('notifDot').style.display = unread > 0 ? '' : 'none';

  list.innerHTML = notifs.length ? notifs.map(n => `
    <div class="notif-item ${n.read?'':'unread'}" onclick="markNotifRead(${n.id})">
      <div class="notif-icon" style="background:${n.iconBg||'var(--primary-light)'};color:${n.iconColor||'var(--primary)'}">
        <i class="${n.icon||'fas fa-bell'}"></i>
      </div>
      <div class="notif-text">
        <div class="notif-title">${n.title}</div>
        <div class="notif-time">${n.time}</div>
      </div>
    </div>`).join('') : '<div style="padding:1.5rem;text-align:center;color:var(--text-muted)">No notifications</div>';
}

function markNotifRead(id) {
  const n = DB.notifications?.find(x => x.id === id);
  if (n) { n.read = true; saveDB(); renderNotifications(); }
}

function initApp() {
  // Init DB
  initDB();
  applyUATAccountPolicy();
  if(typeof initReleaseNotes==='function')initReleaseNotes();
  if(typeof initUATExtensions==='function')initUATExtensions();

  // Init i18n bilingual support
  if (typeof initI18n === 'function') {
    initI18n();
  }

  // Init auth
  initAuth();

  // Navigation clicks
  document.querySelectorAll('.nav-item[data-page]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      navigateTo(el.dataset.page);
    });
  });

  document.querySelectorAll('.link-sm[data-page]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      navigateTo(el.dataset.page);
    });
  });

  // Mobile menu
  document.getElementById('mobileMenu')?.addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('mobile-open');
  });

  // Sidebar collapse
  document.getElementById('sidebarToggle')?.addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('collapsed');
  });

  // Modal close
  document.getElementById('modalClose')?.addEventListener('click', closeModal);
  document.getElementById('modalOverlay')?.addEventListener('click', (e) => {
    if (e.target === document.getElementById('modalOverlay')) closeModal();
  });

  // Notifications
  document.getElementById('notifBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('notifPanel').classList.toggle('hidden');
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#notifPanel') && !e.target.closest('#notifBtn')) {
      document.getElementById('notifPanel')?.classList.add('hidden');
    }
  });
  document.getElementById('markAllRead')?.addEventListener('click', () => {
    DB.notifications?.forEach(n => n.read = true);
    saveDB();
    renderNotifications();
  });

  // Profile form
  document.getElementById('profileForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const user = currentUser();
    if (!user) return;
    user.name = document.getElementById('settingName')?.value.trim() || user.name;
    user.email = document.getElementById('settingEmail')?.value.trim() || user.email;
    user.department = document.getElementById('settingDept')?.value;
    user.avatar = getInitials(user.name);
    saveDB();
    document.getElementById('sidebarName').textContent = user.name;
    document.getElementById('sidebarAvatar').textContent = user.avatar;
    document.getElementById('topbarAvatar').textContent = user.avatar;
    addAuditEntry('UPDATE', 'User', `Profile updated: ${user.name}`);
    showToast('Profile updated successfully');
  });

  // Password form
  document.getElementById('passwordForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const user = currentUser();
    if (!user) return;
    const current = document.getElementById('currentPw')?.value;
    const newPw = document.getElementById('newPw')?.value;
    const confirm = document.getElementById('confirmPw')?.value;
    if (user.password !== current) { showToast('Current password is incorrect', 'error'); return; }
    if (newPw.length < 6) { showToast('New password must be at least 6 characters', 'error'); return; }
    if (newPw !== confirm) { showToast('Passwords do not match', 'error'); return; }
    user.password = newPw;
    saveDB();
    document.getElementById('passwordForm').reset();
    addAuditEntry('UPDATE', 'User', `Password changed for ${user.name}`);
    showToast('Password updated successfully');
  });

  // System settings form
  document.getElementById('sysForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    DB.settings.systemName = document.getElementById('sysName')?.value;
    DB.settings.modules = document.getElementById('sysModules')?.value.split(',').map(m=>m.trim()).filter(Boolean);
    DB.settings.autoAssign = document.getElementById('sysAutoAssign')?.value;
    saveDB();
    populateModuleFilter();
    addAuditEntry('UPDATE', 'Settings', 'System settings updated');
    showToast('System settings saved');
  });

  // Theme buttons
  document.querySelectorAll('.theme-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const theme = btn.dataset.theme;
      DB.settings.theme = theme;
      saveDB();
      applyTheme(theme);
      showToast(`${theme.charAt(0).toUpperCase()+theme.slice(1)} theme applied`);
    });
  });

  // Accent swatches
  document.getElementById('colorSwatches')?.addEventListener('click', (e) => {
    const swatch = e.target.closest('.swatch');
    if (!swatch) return;
    document.querySelectorAll('.swatch').forEach(s=>s.classList.remove('active'));
    swatch.classList.add('active');
    const color = swatch.dataset.color;
    DB.settings.accentColor = color;
    saveDB();
    applyAccent(color);
    showToast('Accent color updated');
  });

  // Chart period change
  document.getElementById('chartPeriod')?.addEventListener('change', () => {
    renderTrendChart();
  });

  // ESC to close modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  // Global search
  document.getElementById('globalSearch')?.addEventListener('input', debounce((e) => {
    const q = e.target.value.trim().toLowerCase();
    if (!q) return;
    // Simple: navigate to test cases and filter
    if (q.startsWith('tc-') || q.startsWith('bug-')) {
      navigateTo(q.startsWith('bug-') ? 'bugs' : 'testCases');
    }
  }));

  // Page link clicks inside dashboard
  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-page]');
    if (link && !link.classList.contains('nav-item')) {
      e.preventDefault();
      navigateTo(link.dataset.page);
    }
  });

  // Init page modules
  initTestCasePage();
  initBugsPage();
  initUsersPage();
  initRolesPage();
  initReports();
  initAuditPage();
  initGeneratorPage();
}

// Boot
document.addEventListener('DOMContentLoaded', initApp);
