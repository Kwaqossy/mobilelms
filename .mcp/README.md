# MCP for LMS

This folder reuses MCP server binaries from `/var/www/html/splitdev/.mcp`.

## Start
- `pm2 start /var/www/html/lms/.mcp/ecosystem.config.cjs`

## Stop
- `pm2 stop lms-mcp-mysql-server lms-mcp-filesystem-server lms-mcp-git-server lms-mcp-memory-server lms-mcp-sequential-server lms-mcp-puppeteer-server`

## Notes
- Adjust paths if `/var/www/html/splitdev/.mcp` changes.
- Logs are written under `/var/log/` with the `lms-mcp-*` prefix.

## Puppeteer (root)
If running as root, you must start the browser with `--no-sandbox` once per session:
```
puppeteer_navigate(
  url="about:blank",
  allowDangerous=true,
  launchOptions={ headless: true, args: ["--no-sandbox","--single-process","--no-zygote"] }
)
```
