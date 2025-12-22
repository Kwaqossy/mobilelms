# API Guidelines (LMS Mobile API)

## Read These First (Docs)
- `docs/API.md` (endpoint contracts, auth)
- `docs/CODING_STANDARDS.md` (backend rules, use managers)
- `docs/ACL.md` (permissions and checks)
- `docs/WORKFLOWS.md` (API design workflow)
- `docs/TROUBLESHOOTING.md` (api_log, logs)
- `docs/DEPLOYMENT.md` (routing `/api` -> `index.php`)

## Local API Cheat Sheet
- Entry point: `lms/api/index.php`, base path `/api`, JSON only.
- JWT required except `/login`. Keep legacy `token` support in query/body.
- Always call `api_check_permission()` at handler start.
- Writes: prefer LMS managers; reads: raw SQL only if needed.
- Use `send_error()` + `api_log()`; avoid any output before headers.
- If you add endpoints, update `docs/API.md` + `api_documentation.yaml`.
- Quirk: `EventAdd` does not save `note`; update `events.note` manually when needed.
