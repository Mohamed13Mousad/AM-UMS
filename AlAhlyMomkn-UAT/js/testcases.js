// =====================================================
// TEST CASES MODULE
// =====================================================

let tcPage = 1, tcPerPage = 10, tcSort = { key: 'updatedAt', dir: 'desc' };
let tcFiltered = [];

function renderTestCases() {
  const search = document.getElementById('tcSearch')?.value.toLowerCase() || '';
  const statusF = document.getElementById('tcStatusFilter')?.value || '';
  const priorityF = document.getElementById('tcPriorityFilter')?.value || '';
  const moduleF = document.getElementById('tcModuleFilter')?.value || '';

  tcFiltered = DB.testCases.filter(tc => {
    const matchSearch = !search || tc.id.toLowerCase().includes(search) || tc.title.toLowerCase().includes(search) || tc.module.toLowerCase().includes(search) || (tc.groupId || '').toLowerCase().includes(search);
    const matchStatus = !statusF || tc.status === statusF;
    const matchPriority = !priorityF || tc.priority === priorityF;
    const matchModule = !moduleF || tc.module === moduleF;
    return matchSearch && matchStatus && matchPriority && matchModule;
  });

  tcFiltered = sortArray(tcFiltered, tcSort.key, tcSort.dir);
  const pageData = tcFiltered.slice((tcPage - 1) * tcPerPage, tcPage * tcPerPage);

  const tbody = document.getElementById('tcTableBody');
  if (!tbody) return;

  if (!pageData.length) {
    tbody.innerHTML = `<tr><td colspan="10"><div class="empty-state"><i class="fas fa-flask"></i><p>No test cases found</p></div></td></tr>`;
  } else {
    tbody.innerHTML = pageData.map(tc => `
      <tr>
        <td><input type="checkbox" class="tc-select" data-id="${tc.id}" /></td>
        <td><span style="font-family:monospace;font-size:.8rem;color:var(--text-muted)">${tc.id}</span></td>
        <td><span class="group-id-badge" title="${tc.groupId || 'Manual Test Case'}">${tc.groupId ? String(tc.groupId).replace(/[&<>"']/g, '') : '-'}</span></td>
        <td><span class="tc-title-link" data-id="${tc.id}" style="cursor:pointer;color:var(--primary);font-weight:500">${tc.title}</span></td>
        <td><span class="badge" style="background:var(--surface2);color:var(--text-secondary)">${tc.module}</span></td>
        <td>${priorityBadge(tc.priority)}</td>
        <td>${statusBadge(tc.status)}</td>
        <td>
          <div style="display:flex;align-items:center;gap:.4rem">
            <span style="width:24px;height:24px;border-radius:50%;background:${avatarColors(getUserName(tc.assignedTo))};color:#fff;font-size:.65rem;display:flex;align-items:center;justify-content:center;font-weight:700">${getInitials(getUserName(tc.assignedTo))}</span>
            ${getUserName(tc.assignedTo)}
          </div>
        </td>
        <td style="color:var(--text-muted);font-size:.82rem">${formatDate(tc.updatedAt)}</td>
        <td>
          <div class="action-btns">
            <button class="btn-ghost" title="View" onclick="viewTC('${tc.id}')"><i class="fas fa-eye"></i></button>
            ${hasPermission('edit_tc') ? `<button class="btn-ghost" title="Edit" onclick="editTC('${tc.id}')"><i class="fas fa-pen"></i></button>` : ''}
            ${hasPermission('run_tc') ? `<button class="btn-ghost" title="Run" onclick="runTC('${tc.id}')"><i class="fas fa-play"></i></button>` : ''}
            ${hasPermission('delete_tc') ? `<button class="btn-ghost" title="Delete" onclick="deleteTC('${tc.id}')" style="color:var(--danger)"><i class="fas fa-trash"></i></button>` : ''}
          </div>
        </td>
      </tr>`).join('');

    // Bind title click
    tbody.querySelectorAll('.tc-title-link').forEach(el => {
      el.addEventListener('click', () => viewTC(el.dataset.id));
    });
  }

  buildPagination('tcPagination', tcFiltered.length, tcPerPage, tcPage, function(p){ tcPage=p; renderTestCases(); }.toString());
  updateBadges();
}

function viewTC(id) {
  const tc = DB.testCases.find(t => t.id === id);
  if (!tc) return;
  const body = `
    <div class="detail-section">
      <h4>Basic Info</h4>
      <div class="detail-row"><span class="detail-label">ID</span><span class="detail-value">${tc.id}</span></div>
      <div class="detail-row"><span class="detail-label">Title</span><span class="detail-value">${tc.title}</span></div>
      <div class="detail-row"><span class="detail-label">Project</span><span class="detail-value">${tc.module}</span></div>
      <div class="detail-row"><span class="detail-label">Priority</span><span class="detail-value">${priorityBadge(tc.priority)}</span></div>
      <div class="detail-row"><span class="detail-label">Status</span><span class="detail-value">${statusBadge(tc.status)}</span></div>
      <div class="detail-row"><span class="detail-label">Assigned To</span><span class="detail-value">${getUserName(tc.assignedTo)}</span></div>
      <div class="detail-row"><span class="detail-label">Environment</span><span class="detail-value">${tc.environment}</span></div>
      <div class="detail-row"><span class="detail-label">Version</span><span class="detail-value">${tc.version}</span></div>
      <div class="detail-row"><span class="detail-label">Created</span><span class="detail-value">${formatDateTime(tc.createdAt)}</span></div>
      <div class="detail-row"><span class="detail-label">Updated</span><span class="detail-value">${formatDateTime(tc.updatedAt)}</span></div>
    </div>
    <div class="detail-section">
      <h4>Description</h4>
      <p style="font-size:.88rem;color:var(--text-secondary)">${tc.description}</p>
    </div>
    <div class="detail-section">
      <h4>Preconditions</h4>
      <p style="font-size:.88rem;color:var(--text-secondary)">${tc.preconditions}</p>
    </div>
    <div class="detail-section">
      <h4>Test Steps</h4>
      <ol class="steps-list">
        ${(tc.steps||[]).map(s=>`<li class="step-item"><span class="step-num"></span><span>${s}</span></li>`).join('')}
      </ol>
    </div>
    <div class="detail-section">
      <h4>Expected Result</h4>
      <p style="font-size:.88rem;color:var(--text-secondary)">${tc.expectedResult}</p>
    </div>
    ${tc.actualResult ? `<div class="detail-section"><h4>Actual Result</h4><p style="font-size:.88rem;color:var(--text-secondary)">${tc.actualResult}</p></div>` : ''}
  `;
  const footer = `
    ${hasPermission('edit_tc') ? `<button class="btn-secondary" onclick="closeModal();editTC('${id}')"><i class="fas fa-pen"></i> Edit</button>` : ''}
    ${hasPermission('run_tc') ? `<button class="btn-primary" onclick="closeModal();runTC('${id}')"><i class="fas fa-play"></i> Run Test</button>` : ''}
    <button class="btn-ghost" onclick="closeModal()">Close</button>
  `;
  openModal(`${tc.id} — ${tc.title}`, body, footer, 'lg');
}

function editTC(id) {
  const tc = DB.testCases.find(t => t.id === id) || {};
  const isNew = !id;
  openModal(isNew ? 'New Test Case' : `Edit ${tc.id}`, tcFormHTML(tc), `
    <button class="btn-ghost" onclick="closeModal()">Cancel</button>
    <button class="btn-primary" onclick="saveTC('${id}')"><i class="fas fa-save"></i> ${isNew ? 'Create' : 'Save Changes'}</button>
  `, 'lg');
  populateTcFormUsers();
  populateTcFormModules();
}

function tcFormHTML(tc={}) {
  const modules = DB.settings?.modules || MODULES;
  return `
    <div class="form-row">
      <div class="form-group">
        <label class="form-label-required">Title</label>
        <input id="f-title" class="form-input" value="${tc.title||''}" placeholder="Descriptive test case title" />
      </div>
      <div class="form-group">
        <label class="form-label-required">Project</label>
        <select id="f-module" class="form-input">
          ${modules.map(m=>`<option ${tc.module===m?'selected':''}>${m}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Priority</label>
        <select id="f-priority" class="form-input">
          ${['Critical','High','Medium','Low'].map(p=>`<option ${tc.priority===p?'selected':''}>${p}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Status</label>
        <select id="f-status" class="form-input">
          ${['Pending','In Progress','Passed','Failed','Blocked'].map(s=>`<option ${tc.status===s?'selected':''}>${s}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Assigned To</label>
        <select id="f-assigned" class="form-input"></select>
      </div>
      <div class="form-group">
        <label>Environment</label>
        <select id="f-env" class="form-input">
          ${['UAT','Staging','Production','Dev'].map(e=>`<option ${tc.environment===e?'selected':''}>${e}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-group">
      <label>Description</label>
      <textarea id="f-desc" class="form-textarea">${tc.description||''}</textarea>
    </div>
    <div class="form-group">
      <label>Preconditions</label>
      <textarea id="f-pre" class="form-textarea" style="min-height:60px">${tc.preconditions||''}</textarea>
    </div>
    <div class="form-group">
      <label>Test Steps (one per line)</label>
      <textarea id="f-steps" class="form-textarea">${(tc.steps||[]).join('\n')}</textarea>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Expected Result</label>
        <textarea id="f-expected" class="form-textarea" style="min-height:60px">${tc.expectedResult||''}</textarea>
      </div>
      <div class="form-group">
        <label>Actual Result</label>
        <textarea id="f-actual" class="form-textarea" style="min-height:60px">${tc.actualResult||''}</textarea>
      </div>
    </div>
    <div class="form-group">
      <label>Version / Build</label>
      <input id="f-version" class="form-input" value="${tc.version||''}" placeholder="e.g. 2.4.1" style="max-width:200px" />
    </div>
  `;
}

function populateTcFormUsers() {
  const sel = document.getElementById('f-assigned');
  if (!sel) return;
  sel.innerHTML = DB.users.map(u => `<option value="${u.id}">${u.name}</option>`).join('');
}

function populateTcFormModules() { /* handled in tcFormHTML */ }

function saveTC(id) {
  const title = document.getElementById('f-title')?.value.trim();
  if (!title) { showToast('Title is required', 'error'); return; }
  const data = {
    title,
    module: document.getElementById('f-module')?.value,
    priority: document.getElementById('f-priority')?.value,
    status: document.getElementById('f-status')?.value,
    assignedTo: document.getElementById('f-assigned')?.value,
    environment: document.getElementById('f-env')?.value,
    description: document.getElementById('f-desc')?.value,
    preconditions: document.getElementById('f-pre')?.value,
    steps: document.getElementById('f-steps')?.value.split('\n').filter(Boolean),
    expectedResult: document.getElementById('f-expected')?.value,
    actualResult: document.getElementById('f-actual')?.value,
    version: document.getElementById('f-version')?.value,
    updatedAt: new Date().toISOString()
  };

  if (id && DB.testCases.find(t => t.id === id)) {
    const tc = DB.testCases.find(t => t.id === id);
    Object.assign(tc, data);
    addAuditEntry('UPDATE', 'Test Case', `Updated ${id}: ${title}`);
    showToast(`Test case ${id} updated`);
  } else {
    const newTC = {
      id: generateId('TC'),
      ...data,
      createdBy: currentUser()?.id || 'user-super',
      createdAt: new Date().toISOString()
    };
    DB.testCases.unshift(newTC);
    addAuditEntry('CREATE', 'Test Case', `Created ${newTC.id}: ${title}`);
    showToast(`Test case ${newTC.id} created`, 'success');
  }

  saveDB();
  closeModal();
  renderTestCases();
  renderDashboard();
}

function deleteTC(id) {
  confirmAction(`Delete test case ${id}? This cannot be undone.`, () => {
    DB.testCases = DB.testCases.filter(t => t.id !== id);
    addAuditEntry('DELETE', 'Test Case', `Deleted ${id}`);
    saveDB();
    renderTestCases();
    renderDashboard();
    showToast(`Test case ${id} deleted`, 'warning');
  });
}

function runTC(id) {
  const tc = DB.testCases.find(t => t.id === id);
  if (!tc) return;
  const body = `
    <p style="margin-bottom:1rem;color:var(--text-secondary)">Running: <b>${tc.id} — ${tc.title}</b></p>
    <div class="form-group">
      <label>Test Result</label>
      <div style="display:flex;gap:.5rem;margin-top:.5rem">
        <button class="btn-primary" id="markPassed" style="background:var(--success)"><i class="fas fa-check"></i> Passed</button>
        <button class="btn-danger" id="markFailed"><i class="fas fa-xmark"></i> Failed</button>
        <button class="btn-secondary" id="markBlocked"><i class="fas fa-ban"></i> Blocked</button>
      </div>
    </div>
    <div class="form-group">
      <label>Actual Result / Notes</label>
      <textarea id="run-actual" class="form-textarea" placeholder="Describe what happened...">${tc.actualResult||''}</textarea>
    </div>
    <div class="form-group">
      <label>Report a Bug?</label>
      <label class="checkbox-label"><input type="checkbox" id="run-bug" /> Yes, create a bug report</label>
    </div>
  `;
  openModal(`Execute: ${tc.id}`, body, `<button class="btn-ghost" onclick="closeModal()">Cancel</button>`, 'sm');

  ['Passed','Failed','Blocked'].forEach(result => {
    const btn = document.getElementById(`mark${result}`);
    if (btn) btn.addEventListener('click', () => {
      const actual = document.getElementById('run-actual')?.value || '';
      const createBug = document.getElementById('run-bug')?.checked;
      tc.status = result;
      tc.actualResult = actual;
      tc.updatedAt = new Date().toISOString();
      saveDB();
      addAuditEntry('UPDATE', 'Test Case', `Executed ${id} → ${result}`);
      closeModal();
      renderTestCases();
      renderDashboard();
      showToast(`Test ${id} marked as ${result}`, result === 'Passed' ? 'success' : 'warning');
      if (createBug && result === 'Failed') {
        setTimeout(() => {
          addBugFromTC(tc);
        }, 300);
      }
    });
  });
}

function addBugFromTC(tc) {
  openModal('Report Bug from Test Case', bugFormHTML({
    title: `[${tc.id}] ${tc.title} failed`,
    linkedTC: tc.id,
    module: tc.module,
    severity: tc.priority === 'Critical' ? 'Critical' : tc.priority === 'High' ? 'High' : 'Medium'
  }), `
    <button class="btn-ghost" onclick="closeModal()">Cancel</button>
    <button class="btn-primary" onclick="saveBug(null)"><i class="fas fa-save"></i> Report Bug</button>
  `, 'lg');
  populateBugFormUsers();
}

function initTestCasePage() {
  document.getElementById('addTcBtn')?.addEventListener('click', () => {
    if (!hasPermission('create_tc')) { showToast('No permission to create test cases', 'error'); return; }
    editTC(null);
  });

  document.getElementById('tcSearch')?.addEventListener('input', debounce(() => { tcPage=1; renderTestCases(); }));
  document.getElementById('tcStatusFilter')?.addEventListener('change', () => { tcPage=1; renderTestCases(); });
  document.getElementById('tcPriorityFilter')?.addEventListener('change', () => { tcPage=1; renderTestCases(); });
  document.getElementById('tcModuleFilter')?.addEventListener('change', () => { tcPage=1; renderTestCases(); });

  // Sort headers
  document.querySelectorAll('#tcTable th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
      const key = th.dataset.sort;
      if (tcSort.key === key) tcSort.dir = tcSort.dir === 'asc' ? 'desc' : 'asc';
      else { tcSort.key = key; tcSort.dir = 'asc'; }
      tcPage = 1;
      renderTestCases();
    });
  });

  document.getElementById('exportTcBtn')?.addEventListener('click', () => {
    exportCSV(tcFiltered.map(t => ({ ID:t.id, Title:t.title, Project:t.module, Priority:t.priority, Status:t.status, AssignedTo:getUserName(t.assignedTo), Created:formatDate(t.createdAt), Updated:formatDate(t.updatedAt) })), 'test_cases.csv');
  });

  document.getElementById('importTcBtn')?.addEventListener('click', () => {
    document.getElementById('importFileInput').click();
  });

  document.getElementById('importFileInput')?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        if (file.name.endsWith('.json')) {
          const imported = JSON.parse(ev.target.result);
          if (Array.isArray(imported)) {
            imported.forEach(tc => {
              if (!DB.testCases.find(t => t.id === tc.id)) {
                DB.testCases.push({ ...tc, createdAt: tc.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString() });
              }
            });
            saveDB();
            renderTestCases();
            showToast(`Imported ${imported.length} test cases`);
          }
        } else {
          showToast('Only JSON import is supported currently', 'warning');
        }
      } catch { showToast('Import failed — invalid file format', 'error'); }
      e.target.value = '';
    };
    reader.readAsText(file);
  });
}
