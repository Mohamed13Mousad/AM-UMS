# AlAhlyMomkn-UAT | Cloudflare GitHub deployment

**This is a safe deployment baseline, NOT the complete UAT application.**
It serves a maintenance page and `/api/health`. All other `/api/*` routes return 503.

## Cloudflare settings
- Existing Worker name: `alahlymomkn-ums`
- GitHub branch: `main`
- Root directory: `/`
- Build command: `npm install`
- Deploy command: `npx wrangler deploy`

Do not upload a ZIP as the repository's only file. Upload the *contents* of this directory to the repository root, keeping `src/`, `public/`, `wrangler.toml`, and `package.json` at the top level.

**Warning:** When Cloudflare auto deploys this commit, the current Worker content is replaced with this maintenance baseline. This does not deploy the complete portal.

## D1
The existing `alahlymomkn-uat-db` database is not modified by this package. To configure the Worker binding, obtain its actual database UUID from Cloudflare, then update `wrangler.toml`. Do not invent the UUID or recreate the database.

## Security gates before full portal
- Remove plaintext passwords/default accounts and confidential test data from public assets and repository history.
- Implement server-side authentication and PMO Reports-only authorization in the Worker.
- Prepare and test non-destructive D1 migrations for users, roles, test cases, bugs, Group ID, release notes, settings and audit.
- Keep Confluence, Jira, Gemini and Microsoft credentials as Cloudflare secrets.
- Test offline synchronization and conflict handling.
- Run staging UAT before deploying the full portal to production.

No deployment or live D1 tests were performed while generating this package.
