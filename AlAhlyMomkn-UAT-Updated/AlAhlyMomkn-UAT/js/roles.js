// =====================================================
// ROLES MODULE
// =====================================================

function renderRoles() {
  const grid = document.getElementById('rolesGrid');
  if (!grid) return;

  grid.innerHTML = DB.roles.map(role => {
    const usersCount = DB.users.filter(u => u.role === role.id).length;
    return `
      <div class="role-card ${role.system ? 'system-role' : ''}">
        <div class="role-card-header">
          <div class="role-icon" style="background:${role.color}22;color:${role.color}">
            <i class="${role.icon}"></i>
          </div>
          <div>
            <div class="role-name">${role.name}</div>
            <div class="role-desc">${role.desc}</div>
          </div>
        </div>
        <div class="role-perms">
          ${role.permissions.slice(0,5).map(p=>`<span class="perm-chip">${ALL_PERMISSIONS.find(x=>x.id===p)?.label||p}</span>`).join('')}
          ${role.permissions.length > 5 ? `<span class="perm-chip" style="background:var(--primary-light);color:var(--primary)">+${role.permissions.length-5} more</span>` : ''}
        </div>
        <div class="role-users-count"><i class="fas fa-users" style="margin-right:.3rem;color:var(--text-muted)"></i>${usersCount} user${usersCount!==1?'s':''} assigned</div>
        <div class="role-card-actions">
          <button class="btn-secondary" onclick="viewRolePerms('${role.id}')"><i class="fas fa-eye"></i> Permissions</button>
          ${!role.system ? `<button class="btn-ghost" onclick="editRole('${role.id}')"><i class="fas fa-pen"></i> Edit</button>` : ''}
          ${!role.system && usersCount === 0 ? `<button class="btn-ghost" onclick="deleteRole('${role.id}')" style="color:var(--danger)"><i class="fas fa-trash"></i></button>` : ''}
        </div>
      </div>`;
  }).join('');
}

function viewRolePerms(id) {
  const role = DB.roles.find(r => r.id === id);
  if (!role) return;
  const body = `
    <p style="margin-bottom:1rem;color:var(--text-secondary)">Permissions assigned to <b>${role.name}</b>:</p>
    <div class="perm-grid">
      ${ALL_PERMISSIONS.map(p => `
        <div class="perm-row">
          <input type="checkbox" disabled ${role.permissions.includes(p.id)?'checked':''} />
          <span>${p.label}</span>
        </div>`).join('')}
    </div>
  `;
  openModal(`${role.name} — Permissions`, body, `<button class="btn-ghost" onclick="closeModal()">Close</button>`);
}

function editRole(id) {
  const role = DB.roles.find(r => r.id === id) || { permissions: [] };
  const isNew = !id || !DB.roles.find(r => r.id === id);
  const body = `
    <div class="form-row">
      <div class="form-group">
        <label class="form-label-required">Role Name</label>
        <input id="rf-name" class="form-input" value="${role.name||''}" placeholder="e.g. Senior QA" />
      </div>
      <div class="form-group">
        <label>Icon Class (FontAwesome)</label>
        <input id="rf-icon" class="form-input" value="${role.icon||'fas fa-user'}" placeholder="fas fa-user" />
      </div>
    </div>
    <div class="form-group">
      <label>Description</label>
      <input id="rf-desc" class="form-input" value="${role.desc||''}" placeholder="Short role description" />
    </div>
    <div class="form-group">
      <label>Accent Color</label>
      <input id="rf-color" type="color" class="form-input" value="${role.color||'#1A56DB'}" style="height:42px;padding:.2rem" />
    </div>
    <div class="form-group">
      <label>Permissions</label>
      <div class="perm-grid">
        ${ALL_PERMISSIONS.map(p => `
          <div class="perm-row">
            <input type="checkbox" id="perm-${p.id}" ${role.permissions.includes(p.id)?'checked':''} />
            <label for="perm-${p.id}" style="cursor:pointer">${p.label}</label>
          </div>`).join('')}
      </div>
    </div>
  `;
  openModal(isNew ? 'Create Role' : `Edit Role: ${role.name}`, body, `
    <button class="btn-ghost" onclick="closeModal()">Cancel</button>
    <button class="btn-primary" onclick="saveRole('${id}')"><i class="fas fa-save"></i> ${isNew?'Create Role':'Save Changes'}</button>
  `);
}

function saveRole(id) {
  const name = document.getElementById('rf-name')?.value.trim();
  if (!name) { showToast('Role name required', 'error'); return; }
  const perms = ALL_PERMISSIONS.map(p => p.id).filter(pid => document.getElementById(`perm-${pid}`)?.checked);
  const data = {
    name,
    desc: document.getElementById('rf-desc')?.value,
    icon: document.getElementById('rf-icon')?.value || 'fas fa-user',
    color: document.getElementById('rf-color')?.value || '#1A56DB',
    permissions: perms
  };

  if (id && DB.roles.find(r => r.id === id)) {
    const role = DB.roles.find(r => r.id === id);
    Object.assign(role, data);
    addAuditEntry('UPDATE', 'Role', `Updated role: ${name}`);
    showToast(`Role "${name}" updated`);
  } else {
    const newRole = { id: 'role-' + Date.now(), system: false, ...data };
    DB.roles.push(newRole);
    addAuditEntry('CREATE', 'Role', `Created role: ${name}`);
    showToast(`Role "${name}" created`, 'success');
  }

  saveDB();
  closeModal();
  renderRoles();
  populateUserRoleFilter();
}

function deleteRole(id) {
  const role = DB.roles.find(r => r.id === id);
  if (!role) return;
  confirmAction(`Delete role "${role.name}"?`, () => {
    DB.roles = DB.roles.filter(r => r.id !== id);
    saveDB();
    addAuditEntry('DELETE', 'Role', `Deleted role: ${role.name}`);
    renderRoles();
    showToast(`Role "${role.name}" deleted`, 'warning');
  });
}

function initRolesPage() {
  document.getElementById('addRoleBtn')?.addEventListener('click', () => {
    editRole(null);
  });
}
