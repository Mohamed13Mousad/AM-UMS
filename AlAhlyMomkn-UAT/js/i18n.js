// =====================================================
// AL AHLY MOMKN UAT SYSTEM — COMPLETE BILINGUAL SYSTEM (i18n)
// 100% Comprehensive Arabic (العربية) & English (EN)
// =====================================================

const I18N_STORAGE_KEY = 'portal_language';

const translations = {
  en: {
    // Brand & Header
    'brand.name': 'AM-UMS',
    'brand.sub': 'UAT System',
    'lang.name': 'English',
    'lang.switch': 'العربية',
    'lang.current': 'English',

    // Nav Sections & Items
    'nav.releaseNotes': 'Release Notes',
    'nav.jira': 'Jira',
    'title.releaseNotes': 'Release Notes',
    'rn.heading': 'Release Notes',
    'rn.syncConfluence': 'Sync from Confluence',
    'rn.switchAccount': 'Switch Account',
    'rn.disconnect': 'Disconnect',
    'rn.notConnected': 'Not connected to Confluence',
    'rn.connectedAs': 'Connected as: {name}',
    'rn.searchPlaceholder': 'Search release notes…',
    'rn.noCached': 'No cached releases for your account yet. Click "Sync from Confluence" to authorize and fetch Release Notes.',
    'rn.selectHint': 'Select a release from the list to view its details.',
    'rn.bulkAi': '✨ Bulk AI Test Cases',
    'rn.colGroupId': 'Group ID',
    'notif.title': 'Notifications',
    'notif.markAllRead': 'Mark all read',
    'topbar.offlineMode': 'Offline (Local Mode)',
    'topbar.restApi': 'REST API',
    'topbar.pgConnected': 'PostgreSQL Connected',
    'topbar.backendConnected': 'Backend Connected',
    'audit.actionCreate': 'Create',
    'audit.actionUpdate': 'Update',
    'audit.actionDelete': 'Delete',
    'audit.actionLogin': 'Login',
    'audit.actionExport': 'Export',
    'gen.casesCount': 'cases',
    'nav.main': 'Main',
    'nav.dashboard': 'Dashboard',
    'nav.testCases': 'Test Cases',
    'nav.bugs': 'Bug Tracker',
    'nav.generator': 'AI Generator ✨',
    'nav.admin': 'Administration',
    'nav.users': 'Users',
    'nav.roles': 'Roles & Permissions',
    'nav.analytics': 'Analytics',
    'nav.reports': 'Reports',
    'nav.auditLog': 'Audit Log',
    'nav.system': 'System',
    'nav.settings': 'Settings',
    'nav.logout': 'Logout',

    // Topbar
    'topbar.search': 'Search test cases, bugs, IDs...',
    'topbar.notifications': 'Notifications',
    'topbar.markAllRead': 'Mark all read',
    'topbar.noNotifications': 'No notifications',

    // Page Titles
    'title.dashboard': 'Dashboard',
    'title.testCases': 'Test Cases',
    'title.bugs': 'Bug Tracker',
    'title.generator': 'AI Note to Test Case Generator ✨',
    'title.users': 'User Management',
    'title.roles': 'Roles & Permissions',
    'title.reports': 'Reports & Analytics',
    'title.auditLog': 'Audit Log',
    'title.settings': 'Settings',

    // Login Page
    'login.title': 'AM-UMS',
    'login.subtitle': 'User Acceptance Testing Platform',
    'login.usernameLabel': 'Username or Email Address',
    'login.usernamePlaceholder': 'super, admin, or super@.com',
    'login.passwordLabel': 'Password',
    'login.rememberMe': 'Remember me & save password',
    'login.forgotPassword': 'Forgot password?',
    'login.signInBtn': 'Sign In',
    'login.quickLogin': 'One-Click Quick Login',
    'login.superAdmin': 'Super Admin',
    'login.qaLead': 'QA Lead',
    'login.qaTester': 'QA Tester',
    'login.credentialsHint': 'Username: <b>super</b> or <b>super@.com</b> | Pass: <b>Admin@123</b>',

    // Dashboard Stats & Cards
    'dash.totalTestCases': 'Total Test Cases',
    'dash.passed': 'Passed',
    'dash.failed': 'Failed',
    'dash.openBugs': 'Open Bugs',
    'dash.teamMembers': 'Team Members',
    'dash.inProgress': 'In Progress',
    'dash.today': 'today',
    'dash.passRate': 'pass rate',
    'dash.failRate': 'fail rate',
    'dash.critical': 'critical',
    'dash.activeTesters': 'Active testers',
    'dash.runningNow': 'Running now',
    'dash.trendTitle': 'Test Execution Trend',
    'dash.statusTitle': 'Test Status Distribution',
    'dash.recentTestsTitle': 'Recent Test Cases',
    'dash.recentBugsTitle': 'Open Bugs',
    'dash.viewAll': 'View All →',
    'dash.noTestsYet': 'No test cases yet',
    'dash.noOpenBugs': 'No open bugs! 🎉',
    'dash.period7': 'Last 7 days',
    'dash.period30': 'Last 30 days',
    'dash.period90': 'Last 90 days',

    // Test Cases Page
    'tc.heading': 'Test Cases',
    'tc.searchPlaceholder': 'Search test cases…',
    'tc.allStatuses': 'All Statuses',
    'tc.allPriorities': 'All Priorities',
    'tc.allModules': 'All Projects',
    'tc.newBtn': '+ New Test Case',
    'tc.importBtn': 'Import',
    'tc.exportBtn': 'Export',
    'tc.colId': 'ID',
    'tc.colTitle': 'Title',
    'tc.colModule': 'Project',
    'tc.colPriority': 'Priority',
    'tc.colStatus': 'Status',
    'tc.colAssigned': 'Assigned To',
    'tc.colUpdated': 'Last Updated',
    'tc.colActions': 'Actions',
    'tc.noFound': 'No test cases found',
    'tc.showingRecords': 'Showing {start}–{end} of {total} records',
    'tc.viewModalTitle': 'Test Case Details',
    'tc.createModalTitle': 'Create Test Case',
    'tc.editModalTitle': 'Edit Test Case',
    'tc.runModalTitle': 'Execute Test Case',
    'tc.basicInfo': 'Basic Info',
    'tc.description': 'Description',
    'tc.preconditions': 'Preconditions',
    'tc.steps': 'Test Steps',
    'tc.expectedResult': 'Expected Result',
    'tc.actualResult': 'Actual Result',
    'tc.executionNotes': 'Execution Notes',
    'tc.environment': 'Environment',
    'tc.version': 'Version',
    'tc.created': 'Created',
    'tc.updated': 'Updated',

    // Bugs Page
    'bugs.heading': 'Bug Tracker',
    'bugs.searchPlaceholder': 'Search bugs…',
    'bugs.allStatuses': 'All Statuses',
    'bugs.allSeverities': 'All Severities',
    'bugs.newBtn': '+ Report Bug',
    'bugs.colId': 'ID',
    'bugs.colTitle': 'Title',
    'bugs.colLinkedTc': 'Linked TC',
    'bugs.colSeverity': 'Severity',
    'bugs.colStatus': 'Status',
    'bugs.colReportedBy': 'Reported By',
    'bugs.colAssignedTo': 'Assigned To',
    'bugs.colCreated': 'Created',
    'bugs.colActions': 'Actions',
    'bugs.noFound': 'No bugs found',
    'bugs.reportModalTitle': 'Report New Bug',
    'bugs.editModalTitle': 'Edit Bug',
    'bugs.viewModalTitle': 'Bug Details',
    'bugs.changeStatusTitle': 'Update Bug Status',
    'bugs.newStatus': 'New Status',
    'bugs.statusComment': 'Resolution Comment',

    // AI Generator Page
    'gen.title': 'Note to Test Case Generator',
    'gen.sub': 'Convert raw Arabic or English UAT notes, defect summaries, or observations into structured test cases using Google Gemini AI.',
    'gen.apiKeyBtn': 'Set Gemini API Key',
    'gen.apiKeyConfigured': 'API Key Configured',
    'gen.noteLabel': 'Notes',
    'gen.notePlaceholder': 'Notes...',
    'gen.noteHint': 'Accepts Arabic and English text',
    'gen.loadSample': 'Sample Test Case',
    'gen.charCount': '{count} chars (min 10)',
    'gen.modelLabel': 'Model:',
    'gen.modelLoading': 'Loading models...',
    'gen.modelRefresh': 'Refresh model list',
    'gen.submitBtn': 'Generate Test Cases ✨',
    'gen.generatingBtn': 'Generating Test Cases...',
    'gen.errorTitle': 'Generation Error',
    'gen.retryBtn': 'Retry Generation',
    'gen.resultsTitle': 'Generated Test Cases',
    'gen.copyJson': 'Copy JSON',
    'gen.exportCsv': 'Export to CSV',
    'gen.saveUat': 'Save to UAT List',
    'gen.testSteps': 'Test Steps:',
    'gen.expectedResult': 'Expected Result',

    // Users Page
    'users.heading': 'User Management',
    'users.searchPlaceholder': 'Search users…',
    'users.allRoles': 'All Roles',
    'users.allStatuses': 'All Statuses',
    'users.addBtn': '+ Add User',
    'users.active': 'Active',
    'users.inactive': 'Inactive',
    'users.noFound': 'No users found',
    'users.lastLogin': 'Last login',
    'users.edit': 'Edit',
    'users.activate': 'Activate',
    'users.deactivate': 'Deactivate',
    'users.delete': 'Delete',
    'users.modalAdd': 'Add New User',
    'users.modalEdit': 'Edit User',
    'users.fullName': 'Full Name',
    'users.email': 'Email',
    'users.department': 'Department',
    'users.role': 'Role',
    'users.status': 'Status',
    'users.password': 'Password',

    // Roles Page
    'roles.heading': 'Roles & Permissions',
    'roles.addBtn': '+ Create Role',
    'roles.usersAssigned': '{count} user{plural} assigned',
    'roles.permissions': 'Permissions',
    'roles.edit': 'Edit',
    'roles.delete': 'Delete',
    'roles.viewModalTitle': '{role} — Permissions',
    'roles.createModalTitle': 'Create New Role',
    'roles.editModalTitle': 'Edit Role',
    'roles.roleName': 'Role Name',
    'roles.description': 'Description',
    'roles.color': 'Badge Color',

    // Reports Page
    'reports.heading': 'Reports & Analytics',
    'reports.daily': 'Daily Report',
    'reports.monthly': 'Monthly Report',
    'reports.yearly': 'Yearly Report',
    'reports.custom': 'Custom Range',
    'reports.selectDate': 'Select Date:',
    'reports.selectMonth': 'Month:',
    'reports.selectYear': 'Year:',
    'reports.from': 'From:',
    'reports.to': 'To:',
    'reports.generateBtn': 'Generate Report',
    'reports.exportPdf': 'Export PDF',
    'reports.emptyText': 'Select a date range and click Generate Report',
    'reports.summary': 'Report Summary',
    'reports.totalRuns': 'Total Test Executions',
    'reports.passRate': 'Pass Rate',
    'reports.failRate': 'Fail Rate',
    'reports.defectsLogged': 'Defects Logged',

    // Audit Log Page
    'audit.heading': 'Audit Log',
    'audit.searchPlaceholder': 'Search audit log…',
    'audit.allActions': 'All Actions',
    'audit.exportBtn': 'Export Log',
    'audit.colNum': '#',
    'audit.colTime': 'Timestamp',
    'audit.colUser': 'User',
    'audit.colAction': 'Action',
    'audit.colEntity': 'Entity',
    'audit.colDetails': 'Details',
    'audit.colIp': 'IP',
    'audit.noFound': 'No audit logs found',

    // Settings Page
    'settings.heading': 'Settings',
    'settings.profileTitle': 'Profile Settings',
    'settings.fullName': 'Full Name',
    'settings.email': 'Email',
    'settings.department': 'Department',
    'settings.saveProfile': 'Save Profile',
    'settings.passwordTitle': 'Change Password',
    'settings.currentPassword': 'Current Password',
    'settings.newPassword': 'New Password',
    'settings.confirmPassword': 'Confirm Password',
    'settings.updatePassword': 'Update Password',
    'settings.systemTitle': 'System Settings',
    'settings.systemName': 'System Name',
    'settings.defaultModules': 'Default Projects (comma separated)',
    'settings.autoAssign': 'Auto-assign bugs to',
    'settings.saveSettings': 'Save Settings',
    'settings.appearanceTitle': 'Appearance & Language',
    'settings.theme': 'Theme',
    'settings.themeLight': 'Light',
    'settings.themeDark': 'Dark',
    'settings.accentColor': 'Accent Color',
    'settings.language': 'Portal Language',
    'settings.langEn': 'English (EN)',
    'settings.langAr': 'العربية (Arabic)',

    // Common Badges, Statuses & Actions
    'status.pending': 'Pending',
    'status.inProgress': 'In Progress',
    'status.passed': 'Passed',
    'status.failed': 'Failed',
    'status.blocked': 'Blocked',
    'status.open': 'Open',
    'status.resolved': 'Resolved',
    'status.closed': 'Closed',
    'status.reopened': 'Reopened',

    'priority.critical': 'Critical',
    'priority.high': 'High',
    'priority.medium': 'Medium',
    'priority.low': 'Low',

    // System Roles
    'role.role-super': 'Super Admin',
    'role.role-lead': 'QA Lead',
    'role.role-tester': 'QA Tester',
    'role.role-viewer': 'Viewer',
    'role.role-dev': 'Developer',

    // System Permissions
    'perm.create_tc': 'Create Test Cases',
    'perm.edit_tc': 'Edit Test Cases',
    'perm.delete_tc': 'Delete Test Cases',
    'perm.run_tc': 'Execute Test Cases',
    'perm.create_bug': 'Report Bugs',
    'perm.edit_bug': 'Edit Bugs',
    'perm.delete_bug': 'Delete Bugs',
    'perm.manage_users': 'Manage Users',
    'perm.manage_roles': 'Manage Roles',
    'perm.view_reports': 'View Reports',
    'perm.export_reports': 'Export Reports',
    'perm.view_audit': 'View Audit Log',
    'perm.manage_settings': 'System Settings',

    'common.total': 'Total',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.close': 'Close',
    'common.delete': 'Delete',
    'common.confirm': 'Confirm',
    'common.run': 'Run',
    'common.edit': 'Edit',
    'common.view': 'View',
    'common.actions': 'Actions'
  },

  ar: {
    // Brand & Header
    'brand.name': 'AM-UMS',
    'brand.sub': 'نظام اختبار قبول المستخدم (UAT)',
    'lang.name': 'العربية',
    'lang.switch': 'English',
    'lang.current': 'العربية',

    // Nav Sections & Items
    'nav.main': 'الرئيسية',
    'nav.dashboard': 'لوحة القيادة',
    'nav.testCases': 'حالات الاختبار',
    'nav.bugs': 'متتبع الأخطاء',
    'nav.generator': 'مولد الحالات بالذكاء الاصطناعي ✨',
    'nav.admin': 'الإدارة والصلاحيات',
    'nav.users': 'المستخدمين',
    'nav.roles': 'الأدوار والصلاحيات',
    'nav.analytics': 'التحليلات والتقارير',
    'nav.reports': 'التقارير',
    'nav.auditLog': 'سجل العمليات (Audit)',
    'nav.system': 'النظام',
    'nav.settings': 'الإعدادات',
    'nav.logout': 'تسجيل الخروج',

    // Topbar
    'topbar.search': 'بحث عن حالة اختبار، عطل، كود...',
    'topbar.notifications': 'الإشعارات',
    'topbar.markAllRead': 'تحديد الكل كمقروء',
    'topbar.noNotifications': 'لا توجد إشعارات حالياً',

    // Page Titles
    'title.dashboard': 'لوحة القيادة والمتابعة',
    'title.testCases': 'إدارة حالات الاختبار (Test Cases)',
    'title.bugs': 'متتبع الأخطاء والعيوب (Bug Tracker)',
    'title.generator': 'مولد حالات الاختبار بالذكاء الاصطناعي ✨',
    'title.users': 'إدارة المستخدمين',
    'title.roles': 'الأدوار ومصفوفة الصلاحيات',
    'title.reports': 'التقارير التحليلية والإحصاءات',
    'title.auditLog': 'سجل تدقيق العمليات (Audit Log)',
    'title.settings': 'إعدادات النظام والحساب',

    // Login Page
    'login.title': 'AM-UMS',
    'login.subtitle': 'منصة اختبار قبول المستخدم (UAT)',
    'login.usernameLabel': 'اسم المستخدم أو البريد الإلكتروني',
    'login.usernamePlaceholder': 'super أو admin أو super@.com',
    'login.passwordLabel': 'كلمة المرور',
    'login.rememberMe': 'تذكرني وحفظ كلمة المرور',
    'login.forgotPassword': 'نسيت كلمة المرور؟',
    'login.signInBtn': 'تسجيل الدخول',
    'login.quickLogin': 'دخول سريع بنقرة واحدة',
    'login.superAdmin': 'المسؤول العام (Super Admin)',
    'login.qaLead': 'قائد فريق الجودة (QA Lead)',
    'login.qaTester': 'مختبر جودة (QA Tester)',
    'login.credentialsHint': 'المستخدم: <b>super</b> أو <b>super@.com</b> | كلمة المرور: <b>Admin@123</b>',

    // Dashboard Stats & Cards
    'dash.totalTestCases': 'إجمالي حالات الاختبار',
    'dash.passed': 'ناجحة',
    'dash.failed': 'فاشلة',
    'dash.openBugs': 'الأخطاء المفتوحة',
    'dash.teamMembers': 'أعضاء الفريق',
    'dash.inProgress': 'قيد العمل',
    'dash.today': 'اليوم',
    'dash.passRate': 'نسبة النجاح',
    'dash.failRate': 'نسبة الفشل',
    'dash.critical': 'حرج',
    'dash.activeTesters': 'مختبرو الجودة النشطون',
    'dash.runningNow': 'قيد التنفيذ حالياً',
    'dash.trendTitle': 'مؤشر أداء تنفيذ الاختبارات',
    'dash.statusTitle': 'توزيع حالات الاختبار حسب النتيجة',
    'dash.recentTestsTitle': 'أحدث حالات الاختبار',
    'dash.recentBugsTitle': 'الأخطاء المفتوحة',
    'dash.viewAll': 'عرض الكل ←',
    'dash.noTestsYet': 'لا توجد حالات اختبار مسجلة حتى الآن',
    'dash.noOpenBugs': 'ممتاز! لا توجد أخطاء مفتوحة 🎉',
    'dash.period7': 'آخر 7 أيام',
    'dash.period30': 'آخر 30 يوماً',
    'dash.period90': 'آخر 90 يوماً',

    // Test Cases Page
    'tc.heading': 'حالات الاختبار (Test Cases)',
    'tc.searchPlaceholder': 'بحث في حالات الاختبار...',
    'tc.allStatuses': 'جميع الحالات',
    'tc.allPriorities': 'جميع الأولويات',
    'tc.allModules': 'جميع المشاريع',
    'tc.newBtn': '+ حالة اختبار جديدة',
    'tc.importBtn': 'استيراد',
    'tc.exportBtn': 'تصدير',
    'tc.colId': 'الكود',
    'tc.colTitle': 'العنوان',
    'tc.colModule': 'المشروع',
    'tc.colPriority': 'الأولوية',
    'tc.colStatus': 'الحالة',
    'tc.colAssigned': 'المسند إليه',
    'tc.colUpdated': 'آخر تحديث',
    'tc.colActions': 'الإجراءات',
    'tc.noFound': 'لم يتم العثور على حالات اختبار مطابقة للبحث',
    'tc.showingRecords': 'عرض {start}–{end} من إجمالي {total} سجل',
    'tc.viewModalTitle': 'تفاصيل حالة الاختبار',
    'tc.createModalTitle': 'إنشاء حالة اختبار جديدة',
    'tc.editModalTitle': 'تعديل حالة الاختبار',
    'tc.runModalTitle': 'تنفيذ وتشغيل الاختبار',
    'tc.basicInfo': 'المعلومات الأساسية',
    'tc.description': 'الوصف والهدف',
    'tc.preconditions': 'الشروط المسبقة',
    'tc.steps': 'خطوات الاختبار',
    'tc.expectedResult': 'النتيجة المتوقعة',
    'tc.actualResult': 'النتيجة الفعلية',
    'tc.executionNotes': 'ملاحظات التنفيذ',
    'tc.environment': 'بيئة الاختبار (Environment)',
    'tc.version': 'الإصدار (Version)',
    'tc.created': 'تاريخ الإنشاء',
    'tc.updated': 'تاريخ التحديث',

    // Bugs Page
    'bugs.heading': 'متتبع الأخطاء والعيوب (Bug Tracker)',
    'bugs.searchPlaceholder': 'بحث في الأخطاء والعيوب...',
    'bugs.allStatuses': 'جميع حالات الأعطال',
    'bugs.allSeverities': 'جميع درجات الخطورة',
    'bugs.newBtn': '+ تسجيل عطل جديد',
    'bugs.colId': 'كود العطل',
    'bugs.colTitle': 'العنوان',
    'bugs.colLinkedTc': 'الحالة المرتبطة',
    'bugs.colSeverity': 'درجة الخطورة',
    'bugs.colStatus': 'الحالة',
    'bugs.colReportedBy': 'مكتشف العطل',
    'bugs.colAssignedTo': 'المكلف بالحل',
    'bugs.colCreated': 'تاريخ البلاغ',
    'bugs.colActions': 'الإجراءات',
    'bugs.noFound': 'لم يتم العثور على أخطاء مطابقة للبحث',
    'bugs.reportModalTitle': 'تسجيل عطل/خطأ جديد',
    'bugs.editModalTitle': 'تعديل بيانات العطل',
    'bugs.viewModalTitle': 'تفاصيل العطل الفني',
    'bugs.changeStatusTitle': 'تحديث حالة العطل',
    'bugs.newStatus': 'الحالة الجديدة',
    'bugs.statusComment': 'ملاحظات وتفاصيل الحل',

    // AI Generator Page
    'gen.title': 'مولد حالات الاختبار بالذكاء الاصطناعي',
    'gen.sub': 'حول ملاحظات واكتشافات الـ UAT المكتوبة بالعربية أو الإنجليزية إلى حالات اختبار منظمة ومفصلة بواسطة نماذج Google Gemini.',
    'gen.apiKeyBtn': 'إعداد مفتاح Gemini API',
    'gen.apiKeyConfigured': 'مفتاح API مفعل ومضبوط',
    'gen.noteLabel': 'حالة الاختبار',
    'gen.notePlaceholder': 'Notes...',
    'gen.noteHint': 'يقبل النصوص باللغة العربية والإنجليزية',
    'gen.loadSample': 'نموذج حالة اختبار',
    'gen.charCount': '{count} حرف (الحد الأدنى 10)',
    'gen.modelLabel': 'النموذج الذكي:',
    'gen.modelLoading': 'جاري تحميل النماذج...',
    'gen.modelRefresh': 'تحديث قائمة النماذج',
    'gen.submitBtn': 'توليد حالات الاختبار ✨',
    'gen.generatingBtn': 'جاري التحليل والتوليد بالذكاء الاصطناعي...',
    'gen.errorTitle': 'خطأ في عملية التوليد',
    'gen.retryBtn': 'إعادة المحاولة',
    'gen.resultsTitle': 'حالات الاختبار المُولّدة',
    'gen.copyJson': 'نسخ كـ JSON',
    'gen.exportCsv': 'تصدير CSV',
    'gen.saveUat': 'حفظ إلى قائمة UAT',
    'gen.testSteps': 'خطوات الاختبار:',
    'gen.expectedResult': 'النتيجة المتوقعة',

    // Users Page
    'users.heading': 'إدارة أعضاء الفريق والمستخدمين',
    'users.searchPlaceholder': 'بحث بالاسم أو البريد...',
    'users.allRoles': 'جميع الأدوار',
    'users.allStatuses': 'جميع الحالات',
    'users.addBtn': '+ إضافة مستخدم',
    'users.active': 'نشط',
    'users.inactive': 'معطل',
    'users.noFound': 'لم يتم العثور على مستخدمين',
    'users.lastLogin': 'آخر دخول',
    'users.edit': 'تعديل',
    'users.activate': 'تنشيط',
    'users.deactivate': 'تعطيل',
    'users.delete': 'حذف',
    'users.modalAdd': 'إضافة مستخدم جديد',
    'users.modalEdit': 'تعديل بيانات المستخدم',
    'users.fullName': 'الاسم بالكامل',
    'users.email': 'البريد الإلكتروني',
    'users.department': 'الإدارة / القسم',
    'users.role': 'الدور الوظيفي',
    'users.status': 'الحالة',
    'users.password': 'كلمة المرور',

    // Roles Page
    'roles.heading': 'الأدوار ومصفوفة الصلاحيات',
    'roles.addBtn': '+ إنشاء دور وظيفي',
    'roles.usersAssigned': '{count} مستخدم مسند لهذا الدور',
    'roles.permissions': 'الصلاحيات',
    'roles.edit': 'تعديل',
    'roles.delete': 'حذف',
    'roles.viewModalTitle': 'صلاحيات الدور: {role}',
    'roles.createModalTitle': 'إنشاء دور وظيفي جديد',
    'roles.editModalTitle': 'تعديل الدور الوظيفي',
    'roles.roleName': 'اسم الدور',
    'roles.description': 'الوصف والمهام',
    'roles.color': 'لون الشارة',

    // Reports Page
    'reports.heading': 'التقارير التحليلية والإحصاءات',
    'reports.daily': 'تقرير يومي',
    'reports.monthly': 'تقرير شهري',
    'reports.yearly': 'تقرير سنوي',
    'reports.custom': 'فترة مخصصة',
    'reports.selectDate': 'تحديد التاريخ:',
    'reports.selectMonth': 'الشهر:',
    'reports.selectYear': 'السنة:',
    'reports.from': 'من:',
    'reports.to': 'إلى:',
    'reports.generateBtn': 'إنشاء التقرير',
    'reports.exportPdf': 'تصدير PDF',
    'reports.emptyText': 'اختر الفترة الزمنية واضغط على إنشاء التقرير',
    'reports.summary': 'ملخص التقرير',
    'reports.totalRuns': 'إجمالي عمليات التنفيذ',
    'reports.passRate': 'نسبة النجاح',
    'reports.failRate': 'نسبة الفشل',
    'reports.defectsLogged': 'العيوب المسجلة',

    // Audit Log Page
    'audit.heading': 'سجل تدقيق العمليات (Audit Log)',
    'audit.searchPlaceholder': 'بحث في سجل العمليات…',
    'audit.allActions': 'جميع العمليات',
    'audit.exportBtn': 'تصدير السجل',
    'audit.colNum': '#',
    'audit.colTime': 'التوقيت',
    'audit.colUser': 'المستخدم',
    'audit.colAction': 'الإجراء',
    'audit.colEntity': 'العنصر',
    'audit.colDetails': 'التفاصيل',
    'audit.colIp': 'عنوان IP',
    'audit.noFound': 'لا توجد سجلات مطابقة للبحث',

    // Settings Page
    'settings.heading': 'إعدادات النظام والحساب',
    'settings.profileTitle': 'إعدادات الملف الشخصي',
    'settings.fullName': 'الاسم بالكامل',
    'settings.email': 'البريد الإلكتروني',
    'settings.department': 'الإدارة / القسم',
    'settings.saveProfile': 'حفظ البيانات الشخصية',
    'settings.passwordTitle': 'تغيير كلمة المرور',
    'settings.currentPassword': 'كلمة المرور الحالية',
    'settings.newPassword': 'كلمة المرور الجديدة',
    'settings.confirmPassword': 'تأكيد كلمة المرور الجديدة',
    'settings.updatePassword': 'تحديث كلمة المرور',
    'settings.systemTitle': 'إعدادات النظام والخدمات',
    'settings.systemName': 'اسم النظام',
    'settings.defaultModules': 'المشاريع الافتراضية (مفصولة بفاصلة)',
    'settings.autoAssign': 'إسناد الأخطاء تلقائياً إلى',
    'settings.saveSettings': 'حفظ إعدادات النظام',
    'settings.appearanceTitle': 'المظهر ولغة النظام',
    'settings.theme': 'السمة (المظهر)',
    'settings.themeLight': 'فاتح (نهاري)',
    'settings.themeDark': 'داكن (ليلي)',
    'settings.accentColor': 'اللون المميز (Accent Color)',
    'settings.language': 'لغة واجهة البورتال',
    'settings.langEn': 'English (الإنجليزية)',
    'settings.langAr': 'العربية (Arabic)',

    // Common Badges, Statuses & Actions
    'status.pending': 'قيد الانتظار',
    'status.inProgress': 'قيد العمل',
    'status.passed': 'ناجح',
    'status.failed': 'فاشل',
    'status.blocked': 'محظور / معلق',
    'status.open': 'مفتوح',
    'status.resolved': 'تم الحل',
    'status.closed': 'مغلق',
    'status.reopened': 'أعيد فتحه',

    'priority.critical': 'حرج للغاية',
    'priority.high': 'عالي',
    'priority.medium': 'متوسط',
    'priority.low': 'منخفض',

    // System Roles
    'role.role-super': 'المسؤول العام (Super Admin)',
    'role.role-lead': 'قائد فريق الجودة (QA Lead)',
    'role.role-tester': 'مختبر جودة (QA Tester)',
    'role.role-viewer': 'مشاهد فقط',
    'role.role-dev': 'مطور برمجيات',

    // System Permissions
    'perm.create_tc': 'إنشاء حالات اختبار',
    'perm.edit_tc': 'تعديل حالات اختبار',
    'perm.delete_tc': 'حذف حالات اختبار',
    'perm.run_tc': 'تشغيل وتنفيذ الاختبارات',
    'perm.create_bug': 'تسجيل وإبلاغ عن عيوب',
    'perm.edit_bug': 'تعديل بيانات العيوب',
    'perm.delete_bug': 'حذف العيوب',
    'perm.manage_users': 'إدارة المستخدمين وحساباتهم',
    'perm.manage_roles': 'إدارة الأدوار ومصفوفة الصلاحيات',
    'perm.view_reports': 'عرض التقارير والتحليلات',
    'perm.export_reports': 'تصدير التقارير (PDF / CSV)',
    'perm.view_audit': 'الاطلاع على سجل العمليات (Audit Log)',
    'perm.manage_settings': 'تعديل إعدادات النظام العامة',

    'nav.releaseNotes': 'ملاحظات الإصدار',
    'nav.jira': 'Jira',
    'title.releaseNotes': 'ملاحظات الإصدار (Release Notes)',
    'rn.heading': 'ملاحظات الإصدار (Release Notes)',
    'rn.syncConfluence': 'مزامنة من Confluence',
    'rn.switchAccount': 'تغيير الحساب',
    'rn.disconnect': 'فصل الحساب',
    'rn.notConnected': 'غير مربوط بـ Confluence',
    'rn.connectedAs': 'متصل بحساب: {name}',
    'rn.searchPlaceholder': 'ابحث في ملاحظات الإصدار...',
    'rn.noCached': 'لا توجد ملاحظات إصدار محفوظة لحسابك بعد. اضغط "مزامنة من Confluence" للموافقة وربط حسابك الشخصي.',
    'rn.selectHint': 'اختر إصداراً من القائمة لعرض التفاصيل.',
    'rn.bulkAi': '✨ توليد حالات اختبار بالذكاء الاصطناعي',
    'common.total': 'الإجمالي',
    'common.save': 'حفظ',
    'common.cancel': 'إلغاء',
    'common.close': 'إغلاق',
    'common.delete': 'حذف',
    'common.confirm': 'تأكيد',
    'common.run': 'تشغيل',
    'common.edit': 'تعديل',
    'common.view': 'عرض',
    'common.actions': 'الإجراءات'
  }
};

// Current language state
let currentLanguage = localStorage.getItem(I18N_STORAGE_KEY) || 'en';

// Helper to get translation
function t(key, params = {}) {
  const dict = translations[currentLanguage] || translations.en;
  let text = dict[key] !== undefined ? dict[key] : (translations.en[key] !== undefined ? translations.en[key] : key);
  for (const [k, v] of Object.entries(params)) {
    text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
  }
  return text;
}

// Get current language
function getCurrentLanguage() {
  return currentLanguage;
}

// Set language and update DOM
function setLanguage(lang) {
  if (lang !== 'ar' && lang !== 'en') lang = 'en';
  currentLanguage = lang;
  localStorage.setItem(I18N_STORAGE_KEY, lang);

  // Update HTML tag attributes
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';

  // Toggle RTL class on body
  if (lang === 'ar') {
    document.body.classList.add('rtl-layout');
  } else {
    document.body.classList.remove('rtl-layout');
  }

  // Translate all DOM elements
  applyTranslations();

  // Update language switcher buttons text
  updateLanguageToggleButtons();

  // Re-populate filters and options
  if (typeof populateModuleFilter === 'function') populateModuleFilter();
  if (typeof populateUserRoleFilter === 'function') populateUserRoleFilter();

  // Re-translate user role badge in sidebar if logged in
  const curU = typeof currentUser === 'function' ? currentUser() : null;
  if (curU) {
    const roleEl = document.getElementById('sidebarRole');
    if (roleEl) roleEl.textContent = typeof getRoleName === 'function' ? getRoleName(curU.role) : curU.role;
  }

  // Re-render active page to refresh dynamic tables/charts with localized labels
  refreshActivePage();

  // Dispatch custom event
  window.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang } }));
}

// Toggle between English and Arabic
function toggleLanguage() {
  setLanguage(currentLanguage === 'en' ? 'ar' : 'en');
}

// Apply translations to all DOM elements marked with data-i18n, data-i18n-placeholder, and data-i18n-title
function applyTranslations() {
  // Elements with data-i18n
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const translation = t(key);
    if (translation && translation !== key) {
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
        el.value = translation;
      } else {
        el.innerHTML = translation;
      }
    }
  });

  // Elements with data-i18n-placeholder
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    const translation = t(key);
    if (translation && translation !== key) {
      el.placeholder = translation;
    }
  });

  // Elements with data-i18n-title
  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    const translation = t(key);
    if (translation && translation !== key) {
      el.title = translation;
    }
  });
}

// Update the language toggle buttons in Topbar, Login screen, and Settings
function updateLanguageToggleButtons() {
  const isAr = currentLanguage === 'ar';

  // Topbar button
  const topbarBtn = document.getElementById('langToggleBtn');
  if (topbarBtn) {
    topbarBtn.innerHTML = isAr 
      ? '<i class="fas fa-globe"></i> <span>English</span>' 
      : '<i class="fas fa-globe"></i> <span>العربية</span>';
    topbarBtn.title = isAr ? 'Switch to English' : 'التحويل إلى اللغة العربية';
  }

  // Login page button
  const loginLangBtn = document.getElementById('loginLangToggleBtn');
  if (loginLangBtn) {
    loginLangBtn.innerHTML = isAr 
      ? '<i class="fas fa-globe"></i> <span>English</span>' 
      : '<i class="fas fa-globe"></i> <span>العربية</span>';
  }

  // Settings page buttons
  document.querySelectorAll('.lang-choice-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === currentLanguage);
  });
}

// Refresh the active page content after language toggle
function refreshActivePage() {
  const activePageEl = document.querySelector('.page.active');
  const pageId = activePageEl ? activePageEl.id.replace('page-', '') : 'dashboard';

  const titles = {
    dashboard: t('title.dashboard'),
    releaseNotes: t('title.releaseNotes'),
    testCases: t('title.testCases'),
    bugs: t('title.bugs'),
    generator: t('title.generator'),
    users: t('title.users'),
    roles: t('title.roles'),
    reports: t('title.reports'),
    auditLog: t('title.auditLog'),
    settings: t('title.settings')
  };

  const titleEl = document.getElementById('pageTitle');
  if (titleEl) {
    titleEl.textContent = titles[pageId] || pageId;
  }

  // Always refresh dashboard stats/charts and active page
  try {
    if (typeof renderDashboard === 'function') renderDashboard();
    if (typeof renderTestCases === 'function') renderTestCases();
    if (typeof renderBugs === 'function') renderBugs();
    if (typeof renderUsers === 'function') renderUsers();
    if (typeof renderRoles === 'function') renderRoles();
    if (typeof renderAuditLog === 'function') renderAuditLog();
    if (typeof renderSettings === 'function') renderSettings();
    if (typeof updateApiKeyButtonState === 'function') updateApiKeyButtonState();
    if (typeof syncGeneratedCasesLanguage === 'function') syncGeneratedCasesLanguage();
    if (typeof API !== 'undefined' && API._lastBackendState) API.updateBackendIndicator(API._lastBackendState.online, API._lastBackendState.serverName, API._lastBackendState.dbLabel);
    if (typeof renderReleaseNotes === 'function') renderReleaseNotes();
  } catch (err) {
    console.warn('Page refresh error on language switch:', err);
  }
}

// Initialize i18n system on startup
function initI18n() {
  const savedLang = localStorage.getItem(I18N_STORAGE_KEY) || 'en';
  setLanguage(savedLang);

  // Bind Topbar Language button
  document.getElementById('langToggleBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    toggleLanguage();
    if (typeof showToast === 'function') {
      showToast(currentLanguage === 'ar' ? 'تم تحويل لغة النظام إلى العربية بالكامل' : 'Portal switched to English', 'info');
    }
  });

  // Bind Login Page Language button
  document.getElementById('loginLangToggleBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    toggleLanguage();
  });

  // Bind Settings page language choice buttons
  document.querySelectorAll('.lang-choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const selected = btn.dataset.lang;
      if (selected && selected !== currentLanguage) {
        setLanguage(selected);
        if (typeof showToast === 'function') {
          showToast(selected === 'ar' ? 'تم تفعيل اللغة العربية' : 'English language enabled', 'success');
        }
      }
    });
  });
}
