// =====================================================
// BUGS MODULE
// =====================================================

let bugPage = 1, bugPerPage = 10;
let bugFiltered = [];

function renderBugs() {
  const search = document.getElementById('bugSearch')?.value.toLowerCase() || '';
  const statusF = document.getElementById('bugStatusFilter')?.value || '';
  const severityF = document.getElementById('bugSeverityFilter')?.value || '';

  bugFiltered = DB.bugs.filter(b => {
    const matchSearch = !search || b.id.toLowerCase().includes(search) || b.title.toLowerCase().includes(search);
    const matchStatus = !statusF || b.status === statusF;
    const matchSeverity = !severityF || b.severity === severityF;
    return matchSearch && matchStatus && matchSeverity;
  });

  const pageData = bugFiltered.slice((bugPage - 1) * bugPerPage, bugPage * bugPerPage);
  const tbody = document.getElementById('bugTableBody');
  if (!tbody) return;

  if (!pageData.length) {
    tbody.innerHTML = `<tr><td colspan="9"><div class="empty-state"><i class="fas fa-bug"></i><p>No bugs found</p></div></td></tr>`;
  } else {
    tbody.innerHTML = pageData.map(b => `
      <tr>
        <td><span style="font-family:monospace;font-size:.8rem;color:var(--text-muted)">${b.id}</span></td>
        <td><span class="bug-title-link" data-id="${b.id}" style="cursor:pointer;color:var(--primary);font-weight:500">${b.title}</span></td>
        <td><span style="font-size:.8rem;color:var(--text-muted)">${b.linkedTC||'—'}</span></td>
        <td>${priorityBadge(b.severity)}</td>
        <td>${statusBadge(b.status)}</td>
        <td>${getUserName(b.reportedBy)}</td>
        <td>${getUserName(b.assignedTo)}</td>
        <td style="color:var(--text-muted);font-size:.82rem">${formatDate(b.createdAt)}</td>
        <td>
          <div class="action-btns">
            <button class="btn-ghost" title="View" onclick="viewBug('${b.id}')"><i class="fas fa-eye"></i></button>
            ${hasPermission('edit_bug') ? `<button class="btn-ghost" title="Edit" onclick="editBug('${b.id}')"><i class="fas fa-pen"></i></button>` : ''}
            ${hasPermission('edit_bug') ? `<button class="btn-ghost" title="Update Status" onclick="changeBugStatus('${b.id}')"><i class="fas fa-arrows-rotate"></i></button>` : ''}
            ${hasPermission('delete_bug') ? `<button class="btn-ghost" title="Delete" onclick="deleteBug('${b.id}')" style="color:var(--danger)"><i class="fas fa-trash"></i></button>` : ''}
          </div>
        </td>
      </tr>`).join('');

    tbody.querySelectorAll('.bug-title-link').forEach(el => {
      el.addEventListener('click', () => viewBug(el.dataset.id));
    });
  }

  buildPagination('bugPagination', bugFiltered.length, bugPerPage, bugPage, function(p){ bugPage=p; renderBugs(); }.toString());
  updateBadges();
}

function viewBug(id) {
  const b = DB.bugs.find(x => x.id === id);
  if (!b) return;
  const body = `
    <div class="detail-section">
      <h4>Bug Info</h4>
      <div class="detail-row"><span class="detail-label">ID</span><span class="detail-value">${b.id}</span></div>
      <div class="detail-row"><span class="detail-label">Title</span><span class="detail-value">${b.title}</span></div>
      <div class="detail-row"><span class="detail-label">Severity</span><span class="detail-value">${priorityBadge(b.severity)}</span></div>
      <div class="detail-row"><span class="detail-label">Status</span><span class="detail-value">${statusBadge(b.status)}</span></div>
      <div class="detail-row"><span class="detail-label">Project</span><span class="detail-value">${b.module||'—'}</span></div>
      <div class="detail-row"><span class="detail-label">Linked TC</span><span class="detail-value">${b.linkedTC||'—'}</span></div>
      <div class="detail-row"><span class="detail-label">Reported By</span><span class="detail-value">${getUserName(b.reportedBy)}</span></div>
      <div class="detail-row"><span class="detail-label">Assigned To</span><span class="detail-value">${getUserName(b.assignedTo)}</span></div>
      <div class="detail-row"><span class="detail-label">Environment</span><span class="detail-value">${b.environment||'UAT'}</span></div>
      <div class="detail-row"><span class="detail-label">Created</span><span class="detail-value">${formatDateTime(b.createdAt)}</span></div>
    </div>
    <div class="detail-section">
      <h4>Description</h4>
      <p style="font-size:.88rem;color:var(--text-secondary)">${b.description}</p>
    </div>
    <div class="detail-section">
      <h4>Steps to Reproduce</h4>
      <ol class="steps-list">
        ${(b.stepsToReproduce||[]).map(s=>`<li class="step-item"><span class="step-num"></span><span>${s}</span></li>`).join('')}
      </ol>
    </div>
    <div class="detail-section">
      <h4>Expected vs Actual</h4>
      <div class="detail-row"><span class="detail-label">Expected</span><span class="detail-value">${b.expectedBehavior||'—'}</span></div>
      <div class="detail-row"><span class="detail-label">Actual</span><span class="detail-value">${b.actualBehavior||'—'}</span></div>
    </div>
    ${b.fixNotes ? `<div class="detail-section"><h4>Fix Notes</h4><p style="font-size:.88rem;color:var(--success)">${b.fixNotes}</p></div>` : ''}
  `;
  const footer = `
    ${hasPermission('edit_bug') ? `<button class="btn-secondary" onclick="closeModal();editBug('${id}')"><i class="fas fa-pen"></i> Edit</button>` : ''}
    ${hasPermission('edit_bug') ? `<button class="btn-primary" onclick="closeModal();changeBugStatus('${id}')"><i class="fas fa-arrows-rotate"></i> Update Status</button>` : ''}
    <button class="btn-ghost" onclick="closeModal()">Close</button>
  `;
  openModal(`${b.id} — ${b.title}`, body, footer, 'lg');
}

function bugFormHTML(bug={}) {
  const modules = DB.settings?.modules || MODULES;
  const tcs = DB.testCases.map(t => `<option value="${t.id}" ${bug.linkedTC===t.id?'selected':''}>${t.id}: ${t.title.slice(0,40)}</option>`).join('');
  return `
    <div class="form-group">
      <label class="form-label-required">Bug Title</label>
      <input id="bf-title" class="form-input" value="${bug.title||''}" placeholder="Short descriptive title" />
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Project</label>
        <select id="bf-module" class="form-input">
          ${modules.map(m=>`<option ${bug.module===m?'selected':''}>${m}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Severity</label>
        <select id="bf-severity" class="form-input">
          ${['Critical','High','Medium','Low'].map(s=>`<option ${bug.severity===s?'selected':''}>${s}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Status</label>
        <select id="bf-status" class="form-input">
          ${['Open','In Progress','Resolved','Closed','Reopened'].map(s=>`<option ${bug.status===s?'selected':''}>${s}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Linked Test Case</label>
        <select id="bf-tc" class="form-input">
          <option value="">— None —</option>
          ${tcs}
        </select>
      </div>
    </div>
    <div class="form-group">
      <label>Assigned To</label>
      <select id="bf-assigned" class="form-input"></select>
    </div>
    <div class="form-group">
      <label>Description</label>
      <textarea id="bf-desc" class="form-textarea">${bug.description||''}</textarea>
    </div>
    <div class="form-group">
      <label>Steps to Reproduce (one per line)</label>
      <textarea id="bf-steps" class="form-textarea">${(bug.stepsToReproduce||[]).join('\n')}</textarea>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Expected Behavior</label>
        <textarea id="bf-expected" class="form-textarea" style="min-height:60px">${bug.expectedBehavior||''}</textarea>
      </div>
      <div class="form-group">
        <label>Actual Behavior</label>
        <textarea id="bf-actual" class="form-textarea" style="min-height:60px">${bug.actualBehavior||''}</textarea>
      </div>
    </div>
    <div class="form-group">
      <label>Fix Notes (if resolved)</label>
      <textarea id="bf-fixnotes" class="form-textarea" style="min-height:50px">${bug.fixNotes||''}</textarea>
    </div>
  `;
}

function populateBugFormUsers() {
  const sel = document.getElementById('bf-assigned');
  if (!sel) return;
  sel.innerHTML = DB.users.map(u => `<option value="${u.id}">${u.name}</option>`).join('');
}

function editBug(id) {
  const bug = DB.bugs.find(b => b.id === id) || {};
  openModal(id ? `Edit ${id}` : 'Report Bug', bugFormHTML(bug), `
    <button class="btn-ghost" onclick="closeModal()">Cancel</button>
    <button class="btn-primary" onclick="saveBug('${id}')"><i class="fas fa-save"></i> Save Bug</button>
  `, 'lg');
  populateBugFormUsers();
  if (bug.assignedTo) document.getElementById('bf-assigned').value = bug.assignedTo;
}

function saveBug(id) {
  const title = document.getElementById('bf-title')?.value.trim();
  if (!title) { showToast('Title is required', 'error'); return; }
  const data = {
    title,
    module: document.getElementById('bf-module')?.value,
    severity: document.getElementById('bf-severity')?.value,
    status: document.getElementById('bf-status')?.value,
    linkedTC: document.getElementById('bf-tc')?.value,
    assignedTo: document.getElementById('bf-assigned')?.value,
    description: document.getElementById('bf-desc')?.value,
    stepsToReproduce: document.getElementById('bf-steps')?.value.split('\n').filter(Boolean),
    expectedBehavior: document.getElementById('bf-expected')?.value,
    actualBehavior: document.getElementById('bf-actual')?.value,
    fixNotes: document.getElementById('bf-fixnotes')?.value,
    updatedAt: new Date().toISOString()
  };

  if (id && DB.bugs.find(b => b.id === id)) {
    const bug = DB.bugs.find(b => b.id === id);
    Object.assign(bug, data);
    addAuditEntry('UPDATE', 'Bug', `Updated ${id}: ${title}`);
    showToast(`Bug ${id} updated`);
  } else {
    const newBug = {
      id: generateId('BUG'),
      ...data,
      environment: 'UAT',
      reportedBy: currentUser()?.id || 'user-super',
      createdAt: new Date().toISOString()
    };
    DB.bugs.unshift(newBug);
    addAuditEntry('CREATE', 'Bug', `Reported ${newBug.id}: ${title}`);
    showToast(`Bug ${newBug.id} reported`, 'success');

    // Add notification for critical bugs
    if (data.severity === 'Critical') {
      DB.notifications.unshift({ id: Date.now(), title: `Critical bug reported: ${title.slice(0,40)}`, time: 'just now', read: false, icon: 'fas fa-bug', iconBg: '#FEE2E2', iconColor: '#DC2626' });
      document.getElementById('notifDot').style.display = '';
    }
  }

  saveDB();
  closeModal();
  renderBugs();
  renderDashboard();
  updateBadges();
}

function changeBugStatus(id) {
  const bug = DB.bugs.find(b => b.id === id);
  if (!bug) return;
  const statuses = ['Open','In Progress','Resolved','Closed','Reopened'];
  const body = `
    <p style="margin-bottom:.75rem;color:var(--text-secondary)">Current status: ${statusBadge(bug.status)}</p>
    <div class="form-group">
      <label>New Status</label>
      <select id="new-status" class="form-input">
        ${statuses.map(s=>`<option ${s===bug.status?'selected':''}>${s}</option>`).join('')}
      </select>
    </div>
    <div class="form-group">
      <label>Fix / Resolution Notes</label>
      <textarea id="fix-notes" class="form-textarea" style="min-height:70px">${bug.fixNotes||''}</textarea>
    </div>
  `;
  openModal(`Update Status: ${id}`, body, `
    <button class="btn-ghost" onclick="closeModal()">Cancel</button>
    <button class="btn-primary" onclick="applyBugStatus('${id}')">Update</button>
  `, 'sm');
}

function applyBugStatus(id) {
  const bug = DB.bugs.find(b => b.id === id);
  if (!bug) return;
  const newStatus = document.getElementById('new-status')?.value;
  const fixNotes = document.getElementById('fix-notes')?.value;
  const old = bug.status;
  bug.status = newStatus;
  bug.fixNotes = fixNotes;
  bug.updatedAt = new Date().toISOString();
  saveDB();
  addAuditEntry('UPDATE', 'Bug', `${id} status changed ${old} → ${newStatus}`);
  closeModal();
  renderBugs();
  renderDashboard();
  showToast(`Bug ${id} status updated to ${newStatus}`);
  updateBadges();
}

function deleteBug(id) {
  confirmAction(`Delete bug ${id}? This cannot be undone.`, () => {
    DB.bugs = DB.bugs.filter(b => b.id !== id);
    addAuditEntry('DELETE', 'Bug', `Deleted ${id}`);
    saveDB();
    renderBugs();
    renderDashboard();
    updateBadges();
    showToast(`Bug ${id} deleted`, 'warning');
  });
}

function initBugsPage() {
  document.getElementById('addBugBtn')?.addEventListener('click', () => {
    if (!hasPermission('create_bug')) { showToast('No permission to report bugs', 'error'); return; }
    openModal('Report Bug', bugFormHTML({}), `
      <button class="btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn-primary" onclick="saveBug(null)"><i class="fas fa-save"></i> Report Bug</button>
    `, 'lg');
    populateBugFormUsers();
  });

  document.getElementById('bugSearch')?.addEventListener('input', debounce(() => { bugPage=1; renderBugs(); }));
  document.getElementById('bugStatusFilter')?.addEventListener('change', () => { bugPage=1; renderBugs(); });
  document.getElementById('bugSeverityFilter')?.addEventListener('change', () => { bugPage=1; renderBugs(); });
}
