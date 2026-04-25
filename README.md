# GreenCI

GreenCI is a carbon-aware CI/CD routing system that intercepts GitHub pull requests, checks current carbon intensity by cloud region, and routes builds toward the lowest-carbon option. It logs every decision to MongoDB Atlas and displays cumulative CO₂ savings in an Auth0-secured dashboard.

## Live demo

- Dashboard: `https://greenci-dashboard.vercel.app` (placeholder)
- MCP server: `https://greenci-mcp.railway.app` (placeholder)

## How it works

```text
GitHub PR
   |
   v
GitHub webhook ───────> GreenCI MCP server (Express)
                              |
                              +--> Octokit reads PR diff and estimates build minutes
                              |
                              +--> Snowflake query ranks cloud regions by carbon
                              |       ^
                              |       |
                              |   Electricity Maps API / mock worker
                              |
                              +--> PR comment + workflow annotation
                              |
                              +--> MongoDB Atlas BuildEvent + OrgStats
                                      |
                                      v
                             Next.js dashboard + Auth0
```

## Monorepo

```text
greenci/
├── apps/
│   ├── mcp-server/          # Node.js webhook + routing server
│   └── dashboard/           # Next.js dashboard
├── packages/
│   ├── snowflake/           # Snowflake client + queries
│   ├── mongodb/             # MongoDB client + schemas
│   └── types/               # Shared TypeScript types
├── scripts/
│   ├── seed.ts
│   ├── demo-setup.sh
│   └── demo-trigger.sh
├── docker-compose.yml
├── package.json
└── pnpm-workspace.yaml
```

## Sponsor integrations

- **Cognition**: HTTP MCP endpoint at `POST /mcp` exposes `get_carbon_rankings`, `route_build`, and `get_org_stats` tools for agents.
- **Snowflake**: stores `CARBON_INTENSITY` and `REGION_ZONE_MAP`, then serves region ranking and carbon-savings calculations. The route scoring is designed so it can be expanded with Snowflake Cortex LLM reasoning.
- **MongoDB Atlas**: persists every routing decision and org-level rollups for auditability and dashboard metrics.
- **Auth0**: protects `/dashboard`, `/dashboard/builds`, and `/dashboard/settings`; custom role claims separate org admins from members.
- **Electricity Maps**: provides real-time carbon intensity where an API key is available; robust mock data keeps the hackathon demo live if the API is unavailable.

## Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Start local MongoDB

```bash
docker compose up -d mongo
```

### 3. Configure environment

Copy `.env.example` to `.env` and fill in credentials:

```bash
cp .env.example .env
```

### 4. Snowflake setup

Create a Snowflake user/warehouse, then set:

```bash
SNOWFLAKE_ACCOUNT=
SNOWFLAKE_USERNAME=
SNOWFLAKE_PASSWORD=
SNOWFLAKE_DATABASE=GREENCI
SNOWFLAKE_SCHEMA=PUBLIC
SNOWFLAKE_WAREHOUSE=COMPUTE_WH
```

Run the schema setup:

```bash
pnpm --filter @greenci/snowflake run setup
```

The setup creates:

- `GREENCI.PUBLIC.CARBON_INTENSITY`
- `GREENCI.PUBLIC.REGION_ZONE_MAP`

If Snowflake credentials are absent, the app automatically uses mock carbon rankings so the demo can continue.

### 5. Electricity Maps

Create an API key at `https://portal.electricitymaps.com/` and set:

```bash
ELECTRICITY_MAPS_API_KEY=
```

This is optional. Without it, GreenCI uses realistic mock data with ±15% random variation.

### 6. GitHub webhook

Create a GitHub personal access token with repo/webhook permissions and set:

```bash
GITHUB_TOKEN=
GITHUB_WEBHOOK_SECRET=
```

For a deployed MCP server, register a webhook:

```bash
./scripts/demo-setup.sh myorg/greenci-demo https://greenci-mcp.railway.app
```

### 7. MongoDB Atlas

Create a MongoDB Atlas cluster and set:

```bash
MONGODB_URI=mongodb+srv://...
```

For local development, the default is:

```bash
MONGODB_URI=mongodb://localhost:27017/greenci
```

Seed 90 days of demo data:

```bash
pnpm seed
```

### 8. Auth0

Create an Auth0 Regular Web Application and set:

```bash
AUTH0_SECRET=
AUTH0_BASE_URL=http://localhost:3000
AUTH0_ISSUER_BASE_URL=https://YOUR_DOMAIN.auth0.com
AUTH0_CLIENT_ID=
AUTH0_CLIENT_SECRET=
```

Configure callbacks:

- Allowed Callback URLs: `http://localhost:3000/api/auth/callback`
- Allowed Logout URLs: `http://localhost:3000`
- Allowed Web Origins: `http://localhost:3000`

Add custom claims for roles:

- `https://greenci.dev/roles`: `["org:admin"]` or `["org:member"]`
- `https://greenci.dev/org_id`: `org_demo`

## Running locally

```bash
pnpm install
docker compose up -d mongo
pnpm seed
pnpm dev
```

Services:

- Dashboard: `http://localhost:3000`
- MCP server: `http://localhost:3001`
- Health check: `http://localhost:3001/health`

## Environment variables

| Variable | App | Required | Description |
|---|---|---:|---|
| `PORT` | MCP server | No | Defaults to `3001` |
| `APP_BASE_URL` | Both | No | Dashboard base URL |
| `MCP_SERVER_URL` | Dashboard | Yes in production | URL of the MCP server for live region proxying |
| `GITHUB_WEBHOOK_SECRET` | MCP server | Recommended | HMAC secret for GitHub webhook verification |
| `GITHUB_TOKEN` | MCP server/scripts | Yes for webhook demo | Token for PR files, comments, workflow annotation, webhook creation |
| `ELECTRICITY_MAPS_API_KEY` | MCP server | No | Real carbon intensity API key; mock fallback if absent |
| `SNOWFLAKE_ACCOUNT` | Snowflake/MCP | No for mock demo | Snowflake account identifier |
| `SNOWFLAKE_USERNAME` | Snowflake/MCP | No for mock demo | Snowflake username |
| `SNOWFLAKE_PASSWORD` | Snowflake/MCP | No for mock demo | Snowflake password |
| `SNOWFLAKE_DATABASE` | Snowflake/MCP | No | Defaults to `GREENCI` |
| `SNOWFLAKE_SCHEMA` | Snowflake/MCP | No | Defaults to `PUBLIC` |
| `SNOWFLAKE_WAREHOUSE` | Snowflake/MCP | No | Defaults to `COMPUTE_WH` |
| `SNOWFLAKE_ROLE` | Snowflake/MCP | No | Optional role |
| `MONGODB_URI` | Both | Yes | MongoDB Atlas or local MongoDB URI |
| `AUTH0_SECRET` | Dashboard | Yes | 32-byte Auth0 session secret |
| `AUTH0_BASE_URL` | Dashboard | Yes | Dashboard public URL |
| `AUTH0_ISSUER_BASE_URL` | Dashboard | Yes | Auth0 tenant URL |
| `AUTH0_CLIENT_ID` | Dashboard | Yes | Auth0 app client ID |
| `AUTH0_CLIENT_SECRET` | Dashboard | Yes | Auth0 app client secret |
| `DISABLE_CARBON_WORKER` | MCP server | No | Set `true` to disable the 5-minute ingestion loop |

## API

### MCP server

- `POST /webhook/github` — handles GitHub pull request webhooks
- `GET /health` — health check
- `GET /api/regions?provider=aws` — current carbon rankings
- `POST /api/estimate` — estimates carbon savings
- `POST /mcp` — JSON-RPC MCP tools

### Dashboard

- `GET /api/stats`
- `GET /api/builds?page=1&limit=20`
- `GET /api/regions/live`
- `GET /api/public/total-saved`

## Demo loop

1. Deploy `apps/mcp-server` to Railway and set environment variables.
2. Deploy `apps/dashboard` to Vercel and set environment variables.
3. Register the webhook:

   ```bash
   ./scripts/demo-setup.sh myorg/greenci-demo https://greenci-mcp.railway.app
   ```

4. Trigger a fake PR:

   ```bash
   ./scripts/demo-trigger.sh myorg/greenci-demo
   ```

5. Within a few seconds, the PR receives a GreenCI routing comment and MongoDB records the build event.
6. Refresh `/dashboard` to see the live feed and CO₂ counter update.

## Deployment

### Railway backend

Root directory: `apps/mcp-server`

Build command:

```bash
pnpm install --frozen-lockfile && pnpm --filter @greenci/mcp-server build
```

Start command:

```bash
pnpm --filter @greenci/mcp-server start
```

### Vercel frontend

Root directory: `apps/dashboard`

Build command:

```bash
pnpm install --frozen-lockfile && pnpm --filter @greenci/dashboard build
```

## Validation

```bash
pnpm lint
pnpm typecheck
pnpm build
pnpm seed
```

Acceptance checks:

- Pushing a PR to a connected GitHub repo triggers the webhook.
- A carbon routing comment appears on the PR.
- The comment includes chosen/default region comparison with mock or real data.
- MongoDB logs the routing decision.
- `/dashboard` shows the new build in the live feed.
- Cumulative savings increments.
- Auth0 login/logout protects dashboard pages.
- `pnpm seed` creates realistic historical data.
- `scripts/demo-trigger.sh` works end-to-end.
