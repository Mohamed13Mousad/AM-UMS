// =====================================================
// USERS MODULE
// =====================================================

function renderUsers() {
  const search = document.getElementById('userSearch')?.value.toLowerCase() || '';
  const roleF = document.getElementById('userRoleFilter')?.value || '';
  const statusF = document.getElementById('userStatusFilter')?.value || '';

  const filtered = DB.users.filter(u => {
    const matchSearch = !search || u.name.toLowerCase().includes(search) || u.email.toLowerCase().includes(search);
    const matchRole = !roleF || u.role === roleF;
    const matchStatus = !statusF || u.status === statusF;
    return matchSearch && matchRole && matchStatus;
  });

  const grid = document.getElementById('usersGrid');
  if (!grid) return;

  if (!filtered.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><i class="fas fa-users"></i><p>No users found</p></div>`;
    return;
  }

  grid.innerHTML = filtered.map(u => `
    <div class="user-card">
      <span class="user-status-dot ${u.status.toLowerCase()}"></span>
      <div class="user-card-avatar" style="background:${avatarColors(u.name)}">${getInitials(u.name)}</div>
      <div class="user-card-name">${u.name}</div>
      <div class="user-card-email">${u.email}</div>
      <div class="user-card-role">
        <span class="badge" style="background:var(--primary-light);color:var(--primary)">${getRoleName(u.role)}</span>
      </div>
      <div style="font-size:.78rem;color:var(--text-muted);margin-bottom:.5rem">${u.department||'—'}</div>
      <div style="font-size:.75rem;color:var(--text-muted)">Last login: ${formatDate(u.lastLogin)}</div>
      <div class="user-card-actions">
        <button class="btn-secondary" onclick="editUser('${u.id}')"><i class="fas fa-pen"></i> Edit</button>
        ${u.id !== currentUser()?.id ? `<button class="btn-ghost" onclick="toggleUserStatus('${u.id}')">${u.status==='Active'?'<i class="fas fa-ban"></i> Deactivate':'<i class="fas fa-check"></i> Activate'}</button>` : ''}
        ${u.id !== 'user-super' && u.id !== currentUser()?.id ? `<button class="btn-ghost" onclick="deleteUser('${u.id}')" style="color:var(--danger)"><i class="fas fa-trash"></i></button>` : ''}
      </div>
    </div>
  `).join('');
}

function userFormHTML(user={}) {
  return `
    <div class="form-row">
      <div class="form-group">
        <label class="form-label-required">Full Name</label>
        <input id="uf-name" class="form-input" value="${user.name||''}" placeholder="Full name" />
      </div>
      <div class="form-group">
        <label class="form-label-required">Email</label>
        <div style="display:flex;align-items:center;gap:0;">
          <input id="uf-email" class="form-input" type="text" value="${(user.email||'').split('@')[0]}" placeholder="username" style="border-top-right-radius:0;border-bottom-right-radius:0;" />
          <span style="padding:0.55rem 0.75rem;background:var(--surface2);border:1.5px solid var(--border);border-left:none;border-radius:0 var(--radius-sm) var(--radius-sm) 0;font-size:0.85rem;font-weight:600;color:var(--primary);white-space:nowrap;">@AM.com</span>
        </div>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Department</label>
        <input id="uf-dept" class="form-input" value="${user.department||''}" placeholder="e.g. QA Engineering" />
      </div>
      <div class="form-group">
        <label class="form-label-required">Role</label>
        <select id="uf-role" class="form-input">
          ${DB.roles.map(r=>`<option value="${r.id}" ${user.role===r.id?'selected':''}>${r.name}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>${user.id ? 'New Password (leave blank to keep)' : 'Password *'}</label>
        <input id="uf-password" class="form-input" type="password" placeholder="••••••••" />
      </div>
      <div class="form-group">
        <label>Status</label>
        <select id="uf-status" class="form-input">
          <option value="Active" ${user.status==='Active'?'selected':''}>Active</option>
          <option value="Inactive" ${user.status==='Inactive'?'selected':''}>Inactive</option>
        </select>
      </div>
    </div>
  `;
}

function editUser(id) {
  const user = DB.users.find(u => u.id === id) || {};
  const isNew = !id;
  openModal(isNew ? 'Add User' : `Edit: ${user.name}`, userFormHTML(user), `
    <button class="btn-ghost" onclick="closeModal()">Cancel</button>
    <button class="btn-primary" onclick="saveUser('${id}')"><i class="fas fa-save"></i> ${isNew?'Add User':'Save Changes'}</button>
  `);
}

function saveUser(id) {
  const isArabic = typeof getCurrentLanguage === 'function' ? getCurrentLanguage() === 'ar' : false;
  const name = document.getElementById('uf-name')?.value.trim();
  const rawEmailInput = document.getElementById('uf-email')?.value.trim() || '';
  const password = document.getElementById('uf-password')?.value;

  if (!name || !rawEmailInput) {
    showToast(isArabic ? 'الاسم واسم المستخدم مطلوبان' : 'Name and email username are required', 'error');
    return;
  }

  let localPart = rawEmailInput;
  if (rawEmailInput.includes('@')) {
    const parts = rawEmailInput.split('@');
    if ((parts[1] || '').toLowerCase() !== 'am.com') {
      showToast(isArabic ? 'مسموح فقط بدومين @AM.com (غير مسموح بدومين الأهلي ممكن أو أي دومين آخر)' : 'Only @AM.com domain is allowed.', 'error');
      return;
    }
    localPart = parts[0].trim();
  }

  if (!/^[a-zA-Z0-9._-]+$/.test(localPart)) {
    showToast(isArabic ? 'أدخل اسم مستخدم صحيح قبل @AM.com بدون مسافات' : 'Enter a valid username before @AM.com without spaces', 'error');
    return;
  }
  const email = `${localPart}@AM.com`;

  if (id && DB.users.find(u => u.id === id)) {
    const user = DB.users.find(u => u.id === id);
    user.name = name;
    user.email = email;
    user.department = document.getElementById('uf-dept')?.value;
    user.role = document.getElementById('uf-role')?.value;
    user.status = document.getElementById('uf-status')?.value;
    if (password) user.password = password;
    user.avatar = getInitials(name);
    addAuditEntry('UPDATE', 'User', `Updated user ${name}`);
    showToast(`User ${name} updated`);
  } else {
    if (!password) { showToast('Password is required for new user', 'error'); return; }
    if (DB.users.find(u => (u.email || '').toLowerCase() === email.toLowerCase())) { showToast('Email already exists', 'error'); return; }
    const newUser = {
      id: 'user-' + Date.now(),
      name, email, password,
      department: document.getElementById('uf-dept')?.value || '',
      role: document.getElementById('uf-role')?.value,
      status: document.getElementById('uf-status')?.value || 'Active',
      avatar: getInitials(name),
      createdAt: new Date().toISOString(),
      lastLogin: null
    };
    DB.users.push(newUser);
    addAuditEntry('CREATE', 'User', `Created user ${name} (${email})`);
    showToast(`User ${name} added`, 'success');

    DB.notifications.unshift({ id: Date.now(), title: `New user added: ${name}`, time: 'just now', read: false, icon: 'fas fa-user-plus', iconBg: '#D1FAE5', iconColor: '#059669' });
  }

  saveDB();
  closeModal();
  renderUsers();
  updateBadges();
  populateUserRoleFilter();
}

function toggleUserStatus(id) {
  const user = DB.users.find(u => u.id === id);
  if (!user) return;
  user.status = user.status === 'Active' ? 'Inactive' : 'Active';
  saveDB();
  addAuditEntry('UPDATE', 'User', `${user.name} status → ${user.status}`);
  renderUsers();
  showToast(`${user.name} is now ${user.status}`);
}

function deleteUser(id) {
  const user = DB.users.find(u => u.id === id);
  if (!user) return;
  confirmAction(`Delete user "${user.name}"? This cannot be undone.`, () => {
    DB.users = DB.users.filter(u => u.id !== id);
    saveDB();
    addAuditEntry('DELETE', 'User', `Deleted user ${user.name}`);
    renderUsers();
    showToast(`User ${user.name} deleted`, 'warning');
  });
}

function initUsersPage() {
  document.getElementById('addUserBtn')?.addEventListener('click', () => {
    editUser(null);
  });
  document.getElementById('userSearch')?.addEventListener('input', debounce(() => renderUsers()));
  document.getElementById('userRoleFilter')?.addEventListener('change', () => renderUsers());
  document.getElementById('userStatusFilter')?.addEventListener('change', () => renderUsers());
}
