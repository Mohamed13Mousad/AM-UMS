// =====================================================
// DASHBOARD CHARTS
// =====================================================

let dashCharts = {};

function destroyDashChart(id) {
  if (dashCharts[id]) { dashCharts[id].destroy(); delete dashCharts[id]; }
}

function renderDashboard() {
  const tcs = DB.testCases;
  const bugs = DB.bugs;
  const users = DB.users;

  const passed = tcs.filter(t=>t.status==='Passed').length;
  const failed = tcs.filter(t=>t.status==='Failed').length;
  const inprog = tcs.filter(t=>t.status==='In Progress').length;
  const openBugs = bugs.filter(b=>b.status==='Open'||b.status==='Reopened').length;
  const criticalBugs = bugs.filter(b=>b.severity==='Critical'&&(b.status==='Open'||b.status==='Reopened')).length;
  const passRate = tcs.length ? Math.round(passed/tcs.length*100) : 0;
  const failRate = tcs.length ? Math.round(failed/tcs.length*100) : 0;

  // Today's additions
  const today = new Date(); today.setHours(0,0,0,0);
  const todayTCs = tcs.filter(t=>new Date(t.createdAt)>=today).length;

  document.getElementById('st-total').textContent = tcs.length;
  document.getElementById('st-passed').textContent = passed;
  document.getElementById('st-failed').textContent = failed;
  document.getElementById('st-bugs').textContent = openBugs;
  document.getElementById('st-users').textContent = users.filter(u=>u.status==='Active').length;
  document.getElementById('st-inprog').textContent = inprog;
  document.getElementById('st-total-ch').textContent = `+${todayTCs} today`;
  document.getElementById('st-pass-rate').textContent = `${passRate}% pass rate`;
  document.getElementById('st-fail-rate').textContent = `${failRate}% fail rate`;
  document.getElementById('st-bug-ch').textContent = `${criticalBugs} critical`;
  document.getElementById('st-bug-ch').className = `stat-change ${criticalBugs > 0 ? 'negative' : ''}`;

  renderTrendChart();
  renderStatusChart();
  renderRecentTests();
  renderRecentBugs();
  updateBadges();
}

function renderTrendChart() {
  const days = parseInt(document.getElementById('chartPeriod')?.value) || 30;
  const labels = [], passedData = [], failedData = [], totalData = [];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0,0,0,0);
    const next = new Date(d); next.setDate(next.getDate()+1);
    labels.push(d.toLocaleDateString('en-GB',{day:'2-digit',month:'short'}));
    const dayTCs = DB.testCases.filter(t=>{const u=new Date(t.updatedAt);return u>=d&&u<next;});
    totalData.push(dayTCs.length);
    passedData.push(dayTCs.filter(t=>t.status==='Passed').length);
    failedData.push(dayTCs.filter(t=>t.status==='Failed').length);
  }

  destroyDashChart('trendChart');
  const ctx = document.getElementById('trendChart');
  if (!ctx || typeof Chart === 'undefined') return;

  try {
    dashCharts['trendChart'] = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          { label: 'Total', data: totalData, borderColor: '#1A56DB', backgroundColor: 'rgba(26,86,219,.08)', tension: .4, fill: true, pointRadius: 3 },
          { label: 'Passed', data: passedData, borderColor: '#059669', backgroundColor: 'rgba(5,150,105,.05)', tension: .4, fill: true, pointRadius: 3 },
          { label: 'Failed', data: failedData, borderColor: '#DC2626', backgroundColor: 'rgba(220,38,38,.05)', tension: .4, fill: true, pointRadius: 3 },
        ]
      },
      options: {
        responsive: true,
        interaction: { mode: 'index', intersect: false },
        plugins: { legend: { position: 'top', labels: { font: { size: 11 }, padding: 12, usePointStyle: true } } },
        scales: {
          x: { grid: { display: false }, ticks: { maxTicksLimit: 10, font: { size: 10 } } },
          y: { beginAtZero: true, ticks: { precision: 0, font: { size: 10 } }, grid: { color: 'rgba(0,0,0,.05)' } }
        }
      }
    });
  } catch (err) {
    console.warn('Error rendering trendChart:', err);
  }
}

function renderStatusChart() {
  const statuses = ['Pending','In Progress','Passed','Failed','Blocked'];
  const counts = statuses.map(s => DB.testCases.filter(t=>t.status===s).length);
  const colors = ['#D97706','#0891B2','#059669','#DC2626','#9CA3AF'];

  destroyDashChart('statusChart');
  const ctx = document.getElementById('statusChart');
  if (!ctx || typeof Chart === 'undefined') return;

  try {
    dashCharts['statusChart'] = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: statuses,
        datasets: [{ data: counts, backgroundColor: colors, borderWidth: 3, borderColor: 'transparent', hoverBorderColor: '#fff' }]
      },
      options: {
        responsive: true,
        cutout: '70%',
        plugins: {
          legend: { position: 'bottom', labels: { font: { size: 11 }, padding: 10, usePointStyle: true } }
        }
      }
    });
  } catch (err) {
    console.warn('Error rendering statusChart:', err);
  }
}

function renderRecentTests() {
  const container = document.getElementById('recentTests');
  if (!container) return;
  const recent = DB.testCases.slice().sort((a,b)=>new Date(b.updatedAt)-new Date(a.updatedAt)).slice(0,6);
  if (!recent.length) { container.innerHTML = '<div class="empty-state"><i class="fas fa-flask"></i><p>No test cases yet</p></div>'; return; }
  container.innerHTML = recent.map(tc=>`
    <div class="mini-row">
      <span class="mini-id">${tc.id}</span>
      <span class="mini-title" title="${tc.title}">${tc.title}</span>
      ${statusBadge(tc.status)}
    </div>`).join('');
}

function renderRecentBugs() {
  const container = document.getElementById('recentBugs');
  if (!container) return;
  const recent = DB.bugs.filter(b=>b.status==='Open'||b.status==='Reopened').slice(0,6);
  if (!recent.length) { container.innerHTML = '<div class="empty-state" style="padding:1.5rem"><i class="fas fa-bug"></i><p>No open bugs! 🎉</p></div>'; return; }
  container.innerHTML = recent.map(b=>`
    <div class="mini-row">
      <span class="mini-id">${b.id}</span>
      <span class="mini-title" title="${b.title}">${b.title}</span>
      ${priorityBadge(b.severity)}
    </div>`).join('');
}
