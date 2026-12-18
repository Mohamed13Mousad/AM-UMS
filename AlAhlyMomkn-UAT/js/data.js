// =====================================================
// DATA LAYER — Seed data + LocalStorage persistence
// =====================================================

const DB_KEY = 'aam_uat_db';

const DEFAULT_ROLES = [
  {id:'role-pmo',name:'PMO Management',desc:'Reports only',icon:'fas fa-chart-bar',color:'#0F766E',permissions:['view_reports','export_reports'],system:true},
  {
    id: 'role-super', name: 'Super Admin', desc: 'Full system access — all permissions', icon: 'fas fa-crown',
    color: '#7C3AED', system: true,
    permissions: ['create_tc','edit_tc','delete_tc','run_tc','create_bug','edit_bug','delete_bug',
                  'manage_users','manage_roles','view_reports','export_reports','view_audit','manage_settings']
  },
  {
    id: 'role-lead', name: 'QA Lead', desc: 'Manage test cases & bugs, view all reports', icon: 'fas fa-user-tie',
    color: '#1A56DB', system: false,
    permissions: ['create_tc','edit_tc','delete_tc','run_tc','create_bug','edit_bug','delete_bug',
                  'view_reports','export_reports','view_audit']
  },
  {
    id: 'role-tester', name: 'QA Tester', desc: 'Create and execute test cases, report bugs', icon: 'fas fa-flask',
    color: '#059669', system: false,
    permissions: ['create_tc','edit_tc','run_tc','create_bug','edit_bug','view_reports']
  },
  {
    id: 'role-viewer', name: 'Viewer', desc: 'Read-only access to reports and test cases', icon: 'fas fa-eye',
    color: '#6B7280', system: false,
    permissions: ['view_reports']
  },
  {
    id: 'role-dev', name: 'Developer', desc: 'View assigned bugs and update status', icon: 'fas fa-code',
    color: '#D97706', system: false,
    permissions: ['edit_bug','view_reports']
  }
];

const ALL_PERMISSIONS = [
  { id: 'create_tc', label: 'Create Test Cases' },
  { id: 'edit_tc', label: 'Edit Test Cases' },
  { id: 'delete_tc', label: 'Delete Test Cases' },
  { id: 'run_tc', label: 'Execute Test Cases' },
  { id: 'create_bug', label: 'Report Bugs' },
  { id: 'edit_bug', label: 'Edit Bugs' },
  { id: 'delete_bug', label: 'Delete Bugs' },
  { id: 'manage_users', label: 'Manage Users' },
  { id: 'manage_roles', label: 'Manage Roles' },
  { id: 'view_reports', label: 'View Reports' },
  { id: 'export_reports', label: 'Export Reports' },
  { id: 'view_audit', label: 'View Audit Log' },
  { id: 'manage_settings', label: 'System Settings' }
];

const MODULES = ['Payments', 'KYC', 'Lending', 'Cards', 'Wallets', 'Transfers', 'Reports', 'Authentication', 'Notifications'];

// Seed test cases
function seedTestCases() {
  const statuses = ['Pending', 'In Progress', 'Passed', 'Failed', 'Blocked'];
  const priorities = ['Critical', 'High', 'Medium', 'Low'];
  const cases = [];
  const titles = [
    'Verify user login with valid credentials',
    'Verify user login with invalid password',
    'Test OTP verification flow',
    'Verify KYC document upload',
    'Test payment initiation for EGP transfer',
    'Validate card PIN change flow',
    'Test wallet top-up via card',
    'Verify bill payment integration',
    'Test session timeout behavior',
    'Validate amount field boundary values',
    'Test international transfer SWIFT flow',
    'Verify statement download PDF',
    'Test account freeze functionality',
    'Validate notification settings toggle',
    'Test biometric login Android',
    'Verify IBAN validation logic',
    'Test recurring payment schedule',
    'Validate 2FA backup codes',
    'Test merchant QR code scan',
    'Verify loan application submission',
    'Test credit limit increase request',
    'Validate transaction dispute flow',
    'Test beneficiary add & verify',
    'Verify profile update with photo',
    'Test FX rate display accuracy'
  ];
  const userIds = ['user-super','user-lead1','user-tester1','user-tester2'];

  for (let i = 0; i < 25; i++) {
    const daysAgo = Math.floor(Math.random() * 90);
    const created = new Date(Date.now() - daysAgo * 86400000);
    const updated = new Date(created.getTime() + Math.random() * 86400000 * 5);
    cases.push({
      id: `TC-${String(i+1).padStart(3,'0')}`,
      title: titles[i],
      module: MODULES[i % MODULES.length],
      priority: priorities[i % 4],
      status: statuses[i % 5],
      assignedTo: userIds[i % 4],
      description: `Test case to validate ${titles[i].toLowerCase()} in the Al Ahly Momkn application.`,
      preconditions: 'User must be logged in. Test environment must be UAT.',
      steps: [
        'Navigate to the relevant screen',
        'Enter required input data',
        'Submit the action',
        'Observe the system response',
        'Compare with expected result'
      ],
      expectedResult: 'System should behave as per business requirements.',
      actualResult: statuses[i % 5] !== 'Pending' ? 'System responded as expected.' : '',
      environment: 'UAT',
      version: '2.4.' + (i % 5),
      createdBy: 'user-super',
      createdAt: created.toISOString(),
      updatedAt: updated.toISOString(),
    });
  }
  return cases;
}

function seedBugs(testCases) {
  const severities = ['Critical', 'High', 'Medium', 'Low'];
  const statuses = ['Open', 'In Progress', 'Resolved', 'Closed', 'Reopened'];
  const bugs = [];
  const titles = [
    'App crashes on payment submission with 0 amount',
    'OTP not received after 3 retries',
    'KYC upload fails for >5MB files',
    'PIN change shows success but doesn\'t apply',
    'Session not expired after 15 minutes of inactivity',
    'Wallet balance not refreshed after top-up',
    'PDF statement contains wrong date range',
    'IBAN validator accepts invalid checksum',
    'Biometric login bypassed on Android 14',
    'FX rate displayed as 0.00 for USD/EGP'
  ];
  const failedTCs = testCases.filter(tc => tc.status === 'Failed');

  for (let i = 0; i < 10; i++) {
    const daysAgo = Math.floor(Math.random() * 60);
    const created = new Date(Date.now() - daysAgo * 86400000);
    bugs.push({
      id: `BUG-${String(i+1).padStart(3,'0')}`,
      title: titles[i],
      severity: severities[i % 4],
      status: statuses[i % 5],
      linkedTC: failedTCs[i % Math.max(failedTCs.length, 1)]?.id || '',
      description: `Bug found during UAT: ${titles[i]}`,
      stepsToReproduce: ['Open app', 'Navigate to feature', 'Perform action', 'Observe error'],
      expectedBehavior: 'System should handle the case gracefully.',
      actualBehavior: 'System shows an unexpected error or wrong behavior.',
      environment: 'UAT',
      reportedBy: 'user-super',
      assignedTo: 'user-tester1',
      createdAt: created.toISOString(),
      updatedAt: created.toISOString(),
      module: MODULES[i % MODULES.length],
      screenshot: '',
      fixNotes: statuses[i % 5] === 'Resolved' || statuses[i % 5] === 'Closed' ? 'Issue fixed in build 2.4.3' : ''
    });
  }
  return bugs;
}

function seedUsers() {
 return [
 {id:'user-super',name:'Mohamed Mousad',email:'mohamed.mousad@AM.com',password:'Admin@123',role:'role-super',department:'QA Engineering',status:'Active',avatar:'MM',createdAt:new Date().toISOString(),lastLogin:''},
 {id:'user-khairy',name:'Mohamed Khairy',email:'mohamed.khairy@AM.com',password:'123456',role:'role-pmo',department:'PMO',status:'Active',avatar:'MK',createdAt:new Date().toISOString(),lastLogin:''}
 ];
}

function seedAuditLog(users) {
  const logs = [];
  const actions = ['CREATE','UPDATE','DELETE','LOGIN','EXPORT'];
  const entities = ['Test Case','Bug','User','Role','Report'];
  for (let i = 0; i < 30; i++) {
    const daysAgo = Math.floor(Math.random() * 30);
    const ts = new Date(Date.now() - daysAgo * 86400000 - Math.random() * 86400000);
    const user = users[Math.floor(Math.random() * users.length)];
    const action = actions[i % actions.length];
    const entity = entities[i % entities.length];
    logs.push({
      id: i + 1,
      timestamp: ts.toISOString(),
      userId: user.id,
      userName: user.name,
      action,
      entity,
      details: `${action} action performed on ${entity} #${Math.floor(Math.random()*100)+1}`,
      ip: `10.0.${Math.floor(Math.random()*5)}.${Math.floor(Math.random()*200)+10}`
    });
  }
  return logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

// ---- DB ----
let DB = null;

function initDB() {
  const stored = localStorage.getItem(DB_KEY);
  if (stored) {
    try { 
      DB = JSON.parse(stored);
      if (!DB || typeof DB !== 'object') {
        DB = null;
      } else {
        if (!Array.isArray(DB.users) || !DB.users.length) {
          DB.users = seedUsers();
          saveDB();
        } else {
          // Guarantee super admin exists and is Active with default password
          DB.users.forEach(u => { if (u.email && /@AlAhlyMomkn\.com$/i.test(u.email)) u.email = u.email.replace(/@AlAhlyMomkn\.com$/i, '@AM.com'); });
          let superUser = DB.users.find(u => u.id === 'user-super' || u.email === 'mohamed.mousad@AM.com');
          if (!superUser) {
            DB.users.unshift(seedUsers()[0]);
            saveDB();
          } else if (superUser.status !== 'Active') {
            superUser.status = 'Active';
            saveDB();
          }
          if (DB.settings && DB.settings.systemName === 'Al Ahly Momkn UAT') {
            DB.settings.systemName = 'AM-UMS';
            saveDB();
          }
        }
      }
    } catch { 
      DB = null; 
    }
  }
  if (!DB) {
    const users = seedUsers();
    const tcs = seedTestCases();
    const bugs = seedBugs(tcs);
    const audit = seedAuditLog(users);
    DB = {
      users,
      roles: DEFAULT_ROLES,
      testCases: tcs,
      bugs,
      auditLog: audit,
      notifications: [
        { id: 1, title: 'New critical bug reported', time: '2 min ago', read: false, icon: 'fas fa-bug', iconBg: '#FEE2E2', iconColor: '#DC2626' },
        { id: 2, title: '5 test cases failed in Payments module', time: '1 hr ago', read: false, icon: 'fas fa-circle-xmark', iconBg: '#FEE2E2', iconColor: '#DC2626' },
        { id: 3, title: 'Monthly report ready for download', time: '3 hrs ago', read: true, icon: 'fas fa-chart-bar', iconBg: '#EBF0FF', iconColor: '#1A56DB' },
        { id: 4, title: 'New tester Ahmed Khaled added', time: '1 day ago', read: true, icon: 'fas fa-user-plus', iconBg: '#D1FAE5', iconColor: '#059669' }
      ],
      settings: {
        systemName: 'AM-UMS',
        modules: MODULES,
        theme: 'light',
        accentColor: '#1A56DB',
        autoAssign: 'user-tester1'
      }
    };
    saveDB();
  }
  return DB;
}

function saveDB() {
  localStorage.setItem(DB_KEY, JSON.stringify(DB));
}

function addAuditEntry(action, entity, details) {
  const session = JSON.parse(sessionStorage.getItem('aam_session') || '{}');
  const user = DB.users.find(u => u.id === session.userId) || { id: 'unknown', name: 'System' };
  DB.auditLog.unshift({
    id: DB.auditLog.length + 1,
    timestamp: new Date().toISOString(),
    userId: user.id,
    userName: user.name,
    action,
    entity,
    details,
    ip: '10.0.1.' + Math.floor(Math.random() * 200 + 10)
  });
  saveDB();
}

function generateId(prefix) {
  const nums = DB.testCases.concat(DB.bugs).map(x => parseInt(x.id.split('-')[1]) || 0);
  if (prefix === 'TC') {
    const tcNums = DB.testCases.map(x => parseInt(x.id.split('-')[1]) || 0);
    return `TC-${String(Math.max(...tcNums, 0) + 1).padStart(3,'0')}`;
  }
  if (prefix === 'BUG') {
    const bugNums = DB.bugs.map(x => parseInt(x.id.split('-')[1]) || 0);
    return `BUG-${String(Math.max(...bugNums, 0) + 1).padStart(3,'0')}`;
  }
  return `${prefix}-${Date.now()}`;
}

function applyUATAccountPolicy() {
 const existing=Array.isArray(DB.users)?DB.users:[];
 DB.users=seedUsers().map(u=>{const old=existing.find(x=>x.id===u.id);return old?{...old,...u,createdAt:old.createdAt||u.createdAt}:u;});
 DB.roles=Array.isArray(DB.roles)?DB.roles:[];
 const pmo=DEFAULT_ROLES.find(x=>x.id==='role-pmo');
 const index=DB.roles.findIndex(x=>x.id==='role-pmo');
 if(index<0)DB.roles.push({...pmo});else DB.roles[index]={...DB.roles[index],...pmo};
 saveDB();
}
