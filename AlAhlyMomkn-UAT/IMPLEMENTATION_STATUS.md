# UAT working build: implementation and limitations

Implemented in the source: local role-based page navigation (PMO Management -> Reports only); two user seeds; Release Notes page with Confluence read-only sync and offline cache; three summary report tables with CSV exports; Project wording in main HTML; bulk AI UI with Gemini and Copilot provider choices, batch Group IDs and localStorage persistence.

**Not production ready:** Backend authorization remains incomplete. LocalStorage data can be inspected or modified using developer tools. The legacy backend endpoints are not protected by PMO RBAC. Do not deploy publicly until authenticated backend authorization is implemented.

**Provider limitation:** Gemini needs GEMINI_API_KEY and internet. Copilot is shown as a selectable provider but returns an explicit configuration error until an approved Microsoft Copilot Studio/Azure integration is supplied. It is not falsely routed to Gemini.

**Jira limitation:** Jira automatic issue creation/sync is not implemented. Report Bug retains the original local form.

**Confluence:** Requires CONFLUENCE_API_TOKEN in local .env; live access not tested. Never place token in frontend or source archive. Local server must remain private.

**Offline-first:** Existing window.DB/localStorage kept; new bulk-generated cases are stored locally. No sync queue has been implemented. Existing stored local data should be backed up before upgrading; the new two-user policy replaces the visible user list.

**Testing:** Python and JavaScript syntax checks performed. Browser end-to-end and external integrations not executed.
