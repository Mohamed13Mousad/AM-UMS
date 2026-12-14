// =====================================================
// AUDIT LOG MODULE
// =====================================================

let auditPage = 1, auditPerPage = 15;
let auditFiltered = [];

function renderAuditLog() {
  const search = document.getElementById('auditSearch')?.value.toLowerCase() || '';
  const typeF = document.getElementById('auditTypeFilter')?.value || '';

  auditFiltered = DB.auditLog.filter(e => {
    const matchSearch = !search || e.userName.toLowerCase().includes(search) || e.entity.toLowerCase().includes(search) || e.details.toLowerCase().includes(search);
    const matchType = !typeF || e.action === typeF;
    return matchSearch && matchType;
  });

  const pageData = auditFiltered.slice((auditPage - 1) * auditPerPage, auditPage * auditPerPage);
  const tbody = document.getElementById('auditTableBody');
  if (!tbody) return;

  if (!pageData.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><i class="fas fa-clock-rotate-left"></i><p>No audit entries found</p></div></td></tr>`;
  } else {
    tbody.innerHTML = pageData.map((e, i) => `
      <tr>
        <td style="color:var(--text-muted);font-size:.78rem">${(auditPage-1)*auditPerPage+i+1}</td>
        <td style="font-size:.82rem;white-space:nowrap">${formatDateTime(e.timestamp)}</td>
        <td>
          <div style="display:flex;align-items:center;gap:.4rem">
            <span style="width:26px;height:26px;border-radius:50%;background:${avatarColors(e.userName)};color:#fff;font-size:.62rem;display:flex;align-items:center;justify-content:center;font-weight:700">${getInitials(e.userName)}</span>
            <span style="font-size:.85rem">${e.userName}</span>
          </div>
        </td>
        <td><span class="audit-action audit-${e.action}">${e.action}</span></td>
        <td style="font-size:.85rem">${e.entity}</td>
        <td style="font-size:.82rem;color:var(--text-secondary);max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${e.details}">${e.details}</td>
        <td style="font-size:.78rem;color:var(--text-muted);font-family:monospace">${e.ip}</td>
      </tr>`).join('');
  }

  buildPagination('auditPagination', auditFiltered.length, auditPerPage, auditPage, function(p){ auditPage=p; renderAuditLog(); }.toString());
}

function initAuditPage() {
  document.getElementById('auditSearch')?.addEventListener('input', debounce(() => { auditPage=1; renderAuditLog(); }));
  document.getElementById('auditTypeFilter')?.addEventListener('change', () => { auditPage=1; renderAuditLog(); });
  document.getElementById('exportAuditBtn')?.addEventListener('click', () => {
    exportCSV(auditFiltered.map(e => ({
      Timestamp: formatDateTime(e.timestamp),
      User: e.userName,
      Action: e.action,
      Entity: e.entity,
      Details: e.details,
      IP: e.ip
    })), 'audit_log.csv');
  });
}
