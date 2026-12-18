# Al Ahly Momkn — UAT Management System

## ☁️ Cloudflare deployment

The application and Confluence API routes run as a Cloudflare Worker configured by `wrangler.jsonc`.

Required GitHub Actions secrets:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

The deploy workflow runs on every push to `main` and also supports manual dispatch. Before the first OAuth test, configure the Worker secrets:

```powershell
npx wrangler secret put ATLASSIAN_CLIENT_ID
npx wrangler secret put ATLASSIAN_CLIENT_SECRET
```

The deployed Worker must expose `https://<worker-subdomain>/api/health` successfully. In Atlassian OAuth, register:

```text
https://<your-workers-or-custom-domain>/api/confluence/oauth/callback
```

A complete, browser-based **User Acceptance Testing** platform for the Al Ahly Momkn fintech team.

## 🚀 Quick Start

1. Open `index.html` in any modern browser (Chrome, Edge, Firefox)
2. Login with:
   - **Email:** `super@alahly.com`
   - **Password:** `Admin@123`
3. You are logged in as **Super Admin** with full access

> All data is stored in browser `localStorage` — no backend or internet required after first load.

---

## 🧩 Features

### 🤖 AI Note to Test Case Generator ✨
- **Model**: `gemini-1.5-flash` via Google AI API
- **Input**: Arabic or English freeform notes / defect observations
- **Output**: 3-5 structured professional UAT test cases with:
  - ID, Title, Type (`Positive`, `Negative`, `Edge`), Priority (`High`, `Medium`, `Low`)
  - Sequential numbered test steps
  - Expected result highlighted in green box
- **Actions**:
  - 📋 **Copy JSON**: Instant clipboard copy
  - 📊 **Export to CSV**: Direct spreadsheet export
  - 💾 **Save to UAT List**: Adds directly to the active system database and updates metrics
- **UI & UX**: Skeleton loading animation, validation toast alerts, error handling with Retry button, dark/light mode
- **React Component**: Available at `src/components/NoteToTestCaseGenerator.tsx` with Tailwind CSS

### ✅ Test Cases
- Create, edit, delete test cases
- Run / Execute tests → mark Passed / Failed / Blocked
- Filter by status, priority, module
- Sort by any column
- Export to CSV / Import from JSON
- Full detail view with steps

### 🐛 Bug Tracker
- Report bugs linked to test cases
- Severity levels: Critical / High / Medium / Low
- Status workflow: Open → In Progress → Resolved → Closed → Reopened
- Fix notes and resolution tracking
- Filter by severity & status

### 👥 User Management *(Super Admin only)*
- Add, edit, deactivate users
- Assign roles per user
- User card grid with status indicators

### 🛡️ Roles & Permissions *(Super Admin only)*
- 5 built-in roles: Super Admin, QA Lead, QA Tester, Developer, Viewer
- Create custom roles with granular permissions
- 13 permission types

### 📊 Reports
| Report Type | Description |
|---|---|
| **Daily** | Test execution and bugs for a single day |
| **Monthly** | Month-wide coverage and tester performance |
| **Yearly** | Full-year statistics |
| **Custom Range** | Pick any date range |

Each report includes:
- KPI stats cards
- Pass rate visual bar
- Status distribution donut chart
- Bug severity bar chart
- Module coverage table
- Tester performance table
- Bug list for the period
- CSV export

### 🕵️ Audit Log
- Every action recorded (create/edit/delete/login/export)
- Filter by action type or search
- Export to CSV

### ⚙️ Settings
- Profile update (name, email, department)
- Password change
- System settings (name, modules, auto-assign)
- Light / Dark theme toggle
- 5 accent color options

---

## 🏗️ File Structure

```
AlAhlyMomkn-UAT/
├── index.html          ← Main entry point
├── css/
│   ├── style.css       ← Master stylesheet
│   └── charts.css      ← Chart canvas styles
├── js/
│   ├── data.js         ← Data layer + seed data + localStorage
│   ├── utils.js        ← Shared utilities (toast, modal, badges)
│   ├── auth.js         ← Login / logout / session
│   ├── testcases.js    ← Test cases CRUD
│   ├── bugs.js         ← Bug tracker CRUD
│   ├── users.js        ← User management
│   ├── roles.js        ← Roles & permissions
│   ├── reports.js      ← Report generation
│   ├── audit.js        ← Audit log
│   ├── charts.js       ← Dashboard charts
│   └── app.js          ← Main app bootstrap + navigation
└── assets/             ← Logo / images
```

---

## 👤 Default Users

| Name | Email | Password | Role |
|---|---|---|---|
| **Mohamed Medhat** | super@alahly.com | Admin@123 | Super Admin |
| Sarah Hassan | sarah.hassan@alahly.com | QALead@123 | QA Lead |
| Ahmed Khaled | ahmed.khaled@alahly.com | Tester@123 | QA Tester |
| Nour Eldin | nour.eldin@alahly.com | Tester@123 | QA Tester |
| Omar Fathy | omar.fathy@alahly.com | Dev@123 | Developer |
| Mona Samir | mona.samir@alahly.com | View@123 | Viewer |

---

## 🔐 Permissions Matrix

| Permission | Super Admin | QA Lead | QA Tester | Developer | Viewer |
|---|:---:|:---:|:---:|:---:|:---:|
| Create Test Cases | ✅ | ✅ | ✅ | ❌ | ❌ |
| Edit Test Cases | ✅ | ✅ | ✅ | ❌ | ❌ |
| Delete Test Cases | ✅ | ✅ | ❌ | ❌ | ❌ |
| Execute Tests | ✅ | ✅ | ✅ | ❌ | ❌ |
| Report Bugs | ✅ | ✅ | ✅ | ❌ | ❌ |
| Edit Bugs | ✅ | ✅ | ✅ | ✅ | ❌ |
| Delete Bugs | ✅ | ✅ | ❌ | ❌ | ❌ |
| Manage Users | ✅ | ❌ | ❌ | ❌ | ❌ |
| Manage Roles | ✅ | ❌ | ❌ | ❌ | ❌ |
| View Reports | ✅ | ✅ | ✅ | ✅ | ✅ |
| Export Reports | ✅ | ✅ | ✅ | ❌ | ❌ |
| View Audit Log | ✅ | ✅ | ❌ | ❌ | ❌ |
| System Settings | ✅ | ❌ | ❌ | ❌ | ❌ |

---

## 💡 Tips

- **Reset data**: Open browser DevTools → Application → Local Storage → delete the `aam_uat_db` key → refresh
- **Dark mode**: Settings → Appearance → Dark
- **Export any table**: Use the Export button on each page
- **Keyboard**: Press Escape to close any modal


## Atlassian one-click sign-in (OAuth 2.0 3LO)
The Sync button already calls `/api/confluence/oauth/start`. When OAuth is configured it redirects to Atlassian's real sign-in/consent screen. The old API-token form is no longer used as a fallback: an unconfigured environment displays an explicit setup message instead.

1. In Atlassian Developer Console, create an OAuth 2.0 (3LO) app and enable Confluence and Jira APIs with the read scopes used in `functions/_shared/confluence.js`.
2. Register the exact callback URL: `https://YOUR-DEPLOYED-HOST/api/confluence/oauth/callback`.
3. Set Cloudflare Worker secrets `ATLASSIAN_CLIENT_ID` and `ATLASSIAN_CLIENT_SECRET`; never put the secret in client-side JS or commit it.
4. Deploy and test the flow with an authorized account. Existing Jira browser login may streamline Atlassian login, but user consent can still be required.
5. Verify the Jira API read scope is granted. Additional work is required to enrich every Confluence release with live Jira statuses.

The flow cannot be tested against real Atlassian without the registered app, secrets and deployed callback.
