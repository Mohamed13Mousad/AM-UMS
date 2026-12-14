// =====================================================
// REPORTS MODULE
// =====================================================

let activeReportTab = 'daily';
let reportCharts = {};

function initReports() {
  initSummaryReports();
  renderSummaryReports();
  document.querySelectorAll('.report-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.report-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeReportTab = btn.dataset.tab;

      ['dailyControls','monthlyControls','yearlyControls','customControls'].forEach(id => {
        document.getElementById(id)?.classList.add('hidden');
      });
      document.getElementById(activeReportTab + 'Controls')?.classList.remove('hidden');
      document.getElementById('reportOutput').innerHTML = `
        <div class="report-empty">
          <i class="fas fa-chart-line"></i>
          <p>Select a date range and click Generate Report</p>
        </div>`;
    });
  });

  // Set today as default date
  const today = new Date().toISOString().split('T')[0];
  const thisMonth = today.slice(0,7);
  if (document.getElementById('reportDate')) document.getElementById('reportDate').value = today;
  if (document.getElementById('reportMonth')) document.getElementById('reportMonth').value = thisMonth;
  if (document.getElementById('reportYear')) document.getElementById('reportYear').value = new Date().getFullYear();
  if (document.getElementById('customFrom')) document.getElementById('customFrom').value = new Date(Date.now() - 30*86400000).toISOString().split('T')[0];
  if (document.getElementById('customTo')) document.getElementById('customTo').value = today;

  document.getElementById('genDailyBtn')?.addEventListener('click', () => generateReport('daily'));
  document.getElementById('genMonthlyBtn')?.addEventListener('click', () => generateReport('monthly'));
  document.getElementById('genYearlyBtn')?.addEventListener('click', () => generateReport('yearly'));
  document.getElementById('genCustomBtn')?.addEventListener('click', () => generateReport('custom'));

  document.getElementById('exportDailyBtn')?.addEventListener('click', () => exportReport('daily'));
  document.getElementById('exportMonthlyBtn')?.addEventListener('click', () => exportReport('monthly'));
  document.getElementById('exportYearlyBtn')?.addEventListener('click', () => exportReport('yearly'));
  document.getElementById('exportCustomBtn')?.addEventListener('click', () => exportReport('custom'));
}

function getReportDateRange(type) {
  if (type === 'daily') {
    const d = new Date(document.getElementById('reportDate')?.value || new Date());
    const start = new Date(d); start.setHours(0,0,0,0);
    const end = new Date(d); end.setHours(23,59,59,999);
    return { start, end, label: `Daily Report — ${formatDate(start.toISOString())}` };
  }
  if (type === 'monthly') {
    const val = document.getElementById('reportMonth')?.value || new Date().toISOString().slice(0,7);
    const [y, m] = val.split('-').map(Number);
    const start = new Date(y, m-1, 1);
    const end = new Date(y, m, 0, 23, 59, 59);
    return { start, end, label: `Monthly Report — ${start.toLocaleString('default',{month:'long',year:'numeric'})}` };
  }
  if (type === 'yearly') {
    const y = parseInt(document.getElementById('reportYear')?.value) || new Date().getFullYear();
    const start = new Date(y, 0, 1);
    const end = new Date(y, 11, 31, 23, 59, 59);
    return { start, end, label: `Yearly Report — ${y}` };
  }
  if (type === 'custom') {
    const start = new Date(document.getElementById('customFrom')?.value);
    const end = new Date(document.getElementById('customTo')?.value);
    end.setHours(23,59,59,999);
    return { start, end, label: `Custom Report: ${formatDate(start.toISOString())} → ${formatDate(end.toISOString())}` };
  }
}

function generateReport(type) {
  const range = getReportDateRange(type);
  if (!range) return;
  const { start, end, label } = range;

  const tcs = DB.testCases.filter(tc => {
    const d = new Date(tc.updatedAt);
    return d >= start && d <= end;
  });
  const bugs = DB.bugs.filter(b => {
    const d = new Date(b.createdAt);
    return d >= start && d <= end;
  });

  const passed = tcs.filter(t=>t.status==='Passed').length;
  const failed = tcs.filter(t=>t.status==='Failed').length;
  const pending = tcs.filter(t=>t.status==='Pending').length;
  const inprog = tcs.filter(t=>t.status==='In Progress').length;
  const blocked = tcs.filter(t=>t.status==='Blocked').length;
  const passRate = tcs.length ? Math.round(passed/tcs.length*100) : 0;

  const openBugs = bugs.filter(b=>b.status==='Open'||b.status==='Reopened').length;
  const resolvedBugs = bugs.filter(b=>b.status==='Resolved'||b.status==='Closed').length;
  const criticalBugs = bugs.filter(b=>b.severity==='Critical').length;

  const moduleStats = {};
  tcs.forEach(tc => {
    if (!moduleStats[tc.module]) moduleStats[tc.module] = { total:0, passed:0, failed:0 };
    moduleStats[tc.module].total++;
    if (tc.status==='Passed') moduleStats[tc.module].passed++;
    if (tc.status==='Failed') moduleStats[tc.module].failed++;
  });

  const testerStats = {};
  tcs.forEach(tc => {
    const name = getUserName(tc.assignedTo);
    if (!testerStats[name]) testerStats[name] = { total:0, passed:0, failed:0 };
    testerStats[name].total++;
    if (tc.status==='Passed') testerStats[name].passed++;
    if (tc.status==='Failed') testerStats[name].failed++;
  });

  const output = document.getElementById('reportOutput');
  output.innerHTML = `
    <div class="report-header">
      <h2><i class="fas fa-chart-line" style="color:var(--primary);margin-right:.5rem"></i>${label}</h2>
      <p>Generated on ${formatDateTime(new Date().toISOString())} by ${currentUser()?.name||'Super Admin'}</p>
      <div class="report-meta">
        <span class="report-meta-item"><b>Period:</b> ${formatDate(start.toISOString())} — ${formatDate(end.toISOString())}</span>
        <span class="report-meta-item"><b>Total TCs:</b> ${tcs.length}</span>
        <span class="report-meta-item"><b>Pass Rate:</b> ${passRate}%</span>
        <span class="report-meta-item"><b>Open Bugs:</b> ${openBugs}</span>
      </div>
    </div>

    <div class="report-stats">
      <div class="report-stat">
        <div class="report-stat-value" style="color:var(--primary)">${tcs.length}</div>
        <div class="report-stat-label">Total Tests</div>
      </div>
      <div class="report-stat">
        <div class="report-stat-value" style="color:var(--success)">${passed}</div>
        <div class="report-stat-label">Passed</div>
      </div>
      <div class="report-stat">
        <div class="report-stat-value" style="color:var(--danger)">${failed}</div>
        <div class="report-stat-label">Failed</div>
      </div>
      <div class="report-stat">
        <div class="report-stat-value" style="color:var(--info)">${inprog}</div>
        <div class="report-stat-label">In Progress</div>
      </div>
      <div class="report-stat">
        <div class="report-stat-value" style="color:var(--warning)">${pending}</div>
        <div class="report-stat-label">Pending</div>
      </div>
      <div class="report-stat">
        <div class="report-stat-value" style="color:var(--text-muted)">${blocked}</div>
        <div class="report-stat-label">Blocked</div>
      </div>
      <div class="report-stat">
        <div class="report-stat-value" style="color:var(--success)">${passRate}%</div>
        <div class="report-stat-label">Pass Rate</div>
      </div>
      <div class="report-stat">
        <div class="report-stat-value" style="color:var(--danger)">${criticalBugs}</div>
        <div class="report-stat-label">Critical Bugs</div>
      </div>
    </div>

    <!-- Pass rate visual bar -->
    <div style="margin-bottom:1.5rem">
      <div style="display:flex;justify-content:space-between;font-size:.82rem;font-weight:600;margin-bottom:.4rem">
        <span>Pass Rate</span><span style="color:${passRate>=80?'var(--success)':passRate>=50?'var(--warning)':'var(--danger)'}">${passRate}%</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill ${passRate>=80?'green':passRate>=50?'orange':'red'}" style="width:${passRate}%"></div>
      </div>
    </div>

    <div class="report-charts">
      <div class="report-chart-box">
        <h4>Test Status Distribution</h4>
        <canvas id="reportStatusChart" height="200"></canvas>
      </div>
      <div class="report-chart-box">
        <h4>Bug Severity Breakdown</h4>
        <canvas id="reportBugChart" height="200"></canvas>
      </div>
    </div>

    <!-- Module breakdown -->
    <div class="report-table-section" style="margin-bottom:1.5rem">
      <h4>Module Coverage</h4>
      <table class="data-table">
        <thead><tr><th>Module</th><th>Total</th><th>Passed</th><th>Failed</th><th>Pass Rate</th></tr></thead>
        <tbody>
          ${Object.entries(moduleStats).map(([mod, s]) => `
            <tr>
              <td>${mod}</td>
              <td>${s.total}</td>
              <td style="color:var(--success)">${s.passed}</td>
              <td style="color:var(--danger)">${s.failed}</td>
              <td>
                <div style="display:flex;align-items:center;gap:.5rem">
                  <div class="progress-bar" style="flex:1;height:6px"><div class="progress-fill ${s.total?Math.round(s.passed/s.total*100)>=80?'green':'orange':'blue'}" style="width:${s.total?Math.round(s.passed/s.total*100):0}%"></div></div>
                  <span style="font-size:.78rem;font-weight:600">${s.total?Math.round(s.passed/s.total*100):0}%</span>
                </div>
              </td>
            </tr>`).join('') || '<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">No data</td></tr>'}
        </tbody>
      </table>
    </div>

    <!-- Tester performance -->
    <div class="report-table-section" style="margin-bottom:1.5rem">
      <h4>Tester Performance</h4>
      <table class="data-table">
        <thead><tr><th>Tester</th><th>Assigned</th><th>Passed</th><th>Failed</th><th>Pass Rate</th></tr></thead>
        <tbody>
          ${Object.entries(testerStats).map(([name, s]) => `
            <tr>
              <td><div style="display:flex;align-items:center;gap:.5rem"><span style="width:28px;height:28px;border-radius:50%;background:${avatarColors(name)};color:#fff;font-size:.65rem;display:flex;align-items:center;justify-content:center;font-weight:700">${getInitials(name)}</span>${name}</div></td>
              <td>${s.total}</td>
              <td style="color:var(--success)">${s.passed}</td>
              <td style="color:var(--danger)">${s.failed}</td>
              <td style="font-weight:700">${s.total?Math.round(s.passed/s.total*100):0}%</td>
            </tr>`).join('') || '<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">No data</td></tr>'}
        </tbody>
      </table>
    </div>

    <!-- Bug list -->
    <div class="report-table-section">
      <h4>Bugs in Period (${bugs.length})</h4>
      ${bugs.length ? `
      <table class="data-table">
        <thead><tr><th>ID</th><th>Title</th><th>Severity</th><th>Status</th><th>Module</th></tr></thead>
        <tbody>
          ${bugs.map(b=>`<tr><td style="font-family:monospace;font-size:.8rem">${b.id}</td><td>${b.title}</td><td>${priorityBadge(b.severity)}</td><td>${statusBadge(b.status)}</td><td>${b.module||'—'}</td></tr>`).join('')}
        </tbody>
      </table>` : '<p style="color:var(--text-muted);font-size:.88rem">No bugs reported in this period.</p>'}
    </div>
  `;

  // Render charts
  destroyChart('reportStatusChart');
  destroyChart('reportBugChart');

  setTimeout(() => {
    if (typeof Chart === 'undefined') return;
    try {
      const statusCtx = document.getElementById('reportStatusChart');
      if (statusCtx && (passed+failed+pending+inprog+blocked)) {
        reportCharts['reportStatusChart'] = new Chart(statusCtx, {
          type: 'doughnut',
          data: {
            labels: ['Passed','Failed','In Progress','Pending','Blocked'],
            datasets: [{ data: [passed,failed,inprog,pending,blocked], backgroundColor: ['#059669','#DC2626','#0891B2','#D97706','#9CA3AF'], borderWidth: 2, borderColor: '#fff' }]
          },
          options: { responsive:true, plugins:{ legend:{ position:'bottom', labels:{ font:{size:11}, padding:12 } } } }
        });
      }

      const bugSeverityCounts = ['Critical','High','Medium','Low'].map(s => bugs.filter(b=>b.severity===s).length);
      const bugCtx = document.getElementById('reportBugChart');
      if (bugCtx) {
        reportCharts['reportBugChart'] = new Chart(bugCtx, {
          type: 'bar',
          data: {
            labels: ['Critical','High','Medium','Low'],
            datasets: [{ label: 'Bugs', data: bugSeverityCounts, backgroundColor: ['#991B1B','#DC2626','#D97706','#059669'], borderRadius: 6 }]
          },
          options: { responsive:true, plugins:{ legend:{ display:false } }, scales:{ y:{ beginAtZero:true, ticks:{ precision:0 } } } }
        });
      }
    } catch (e) {
      console.warn('Report charts error:', e);
    }
  }, 100);

  addAuditEntry('EXPORT', 'Report', `Generated ${type} report: ${label}`);
}

function destroyChart(id) {
  if (reportCharts[id]) { reportCharts[id].destroy(); delete reportCharts[id]; }
}

function exportReport(type) {
  const range = getReportDateRange(type);
  if (!range) return;
  const { start, end } = range;
  const tcs = DB.testCases.filter(tc => { const d = new Date(tc.updatedAt); return d >= start && d <= end; });
  const bugs = DB.bugs.filter(b => { const d = new Date(b.createdAt); return d >= start && d <= end; });
  const filename = `report_${type}_${start.toISOString().split('T')[0]}.csv`;
  exportCSV(tcs.map(t => ({ ID:t.id, Title:t.title, Module:t.module, Priority:t.priority, Status:t.status, AssignedTo:getUserName(t.assignedTo), Updated:formatDate(t.updatedAt) })), filename);
}
