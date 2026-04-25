#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 2 ]]; then
  echo "Usage: ./scripts/demo-setup.sh <github-repo> <mcp-server-url>"
  echo "Example: ./scripts/demo-setup.sh myorg/greenci-demo https://greenci-mcp.railway.app"
  exit 1
fi

REPO="$1"
MCP_URL="${2%/}"

if [[ -z "${GITHUB_TOKEN:-}" ]]; then
  echo "GITHUB_TOKEN is required to register the webhook."
  exit 1
fi

WEBHOOK_SECRET="${GITHUB_WEBHOOK_SECRET:-dev-secret}"

curl -fsSL \
  -X POST \
  -H "Authorization: Bearer ${GITHUB_TOKEN}" \
  -H "Accept: application/vnd.github+json" \
  "https://api.github.com/repos/${REPO}/hooks" \
  -d "{
    \"name\": \"web\",
    \"active\": true,
    \"events\": [\"pull_request\"],
    \"config\": {
      \"url\": \"${MCP_URL}/webhook/github\",
      \"content_type\": \"json\",
      \"secret\": \"${WEBHOOK_SECRET}\",
      \"insecure_ssl\": \"0\"
    }
  }"

pnpm seed

cat <<CHECKLIST

GreenCI demo checklist
----------------------
[ ] Railway MCP server health: ${MCP_URL}/health
[ ] GitHub webhook delivery is green for ${REPO}
[ ] MongoDB Atlas has org_demo BuildEvent and OrgStats documents
[ ] Vercel dashboard can reach MCP_SERVER_URL=${MCP_URL}
[ ] Auth0 callback URLs include the deployed dashboard URL
[ ] Run ./scripts/demo-trigger.sh ${REPO} to trigger the live PR route
CHECKLIST
