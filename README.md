# dashboard

Web dashboard for Nexo, built with Bun, Next.js 16 (App Router), React 19,
Tailwind CSS 4 and shadcn/ui with Base UI. UI copy is in Spanish.

The dashboard runs as a Next.js server in its own container and proxies
`/api/*` to the API service (`NEXO_API_URL`, default `http://api:8080` in
Docker and `http://localhost:8080` locally). Requests stay same-origin for
cookies and CSRF checks.

## Development

```bash
bun install
bun run dev
bun run lint
bun run typecheck
bun run build
```

## Container image

Published to GHCR as `ghcr.io/nexo-tunnel/dashboard` (linux/amd64 and
linux/arm64). Example stack (`docker-compose.example.yml`): dashboard on
`http://localhost:8080`, API internal on the Compose network, SQLite in a
volume. Create the first admin after starting the stack:

```bash
docker compose exec api nexo-api create-admin admin
```

For binary/non-container API deployments, the API can still serve the static
build if `NEXO_WEB_DIR` points to it; the container deployment uses this
dashboard server instead.
