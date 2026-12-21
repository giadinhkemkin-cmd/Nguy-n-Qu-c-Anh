#!/usr/bin/env bash
# Deploy dist/ to Cloudflare Pages (project ballon-dlove-2026).
# The whole site is packed into one _worker.js, so the deploy is a single API call
# authenticated with the Cloudflare API token (no asset-upload JWT needed).
# Needs: a Cloudflare API token with Account > Cloudflare Pages > Edit, either in
# CLOUDFLARE_API_TOKEN or injected by the network proxy for api.cloudflare.com.
set -euo pipefail
cd "$(dirname "$0")/.."
PROJECT="${CF_PAGES_PROJECT:-ballon-dlove-2026}"
API=https://api.cloudflare.com/client/v4
AUTH="Authorization: Bearer ${CLOUDFLARE_API_TOKEN:-proxy-injected}"

npm run build
TMP=$(mktemp -d)
node scripts/cf-worker-gen.mjs dist "$TMP/_worker.js"

ACCOUNT="${CLOUDFLARE_ACCOUNT_ID:-$(curl -fsS "$API/accounts" -H "$AUTH" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).result[0].id))')}"

# Create the project on first deploy (ignore "already exists").
curl -sS -X POST "$API/accounts/$ACCOUNT/pages/projects" -H "$AUTH" -H 'Content-Type: application/json' \
  --data "{\"name\":\"$PROJECT\",\"production_branch\":\"main\"}" >/dev/null || true

curl -fsS -X POST "$API/accounts/$ACCOUNT/pages/projects/$PROJECT/deployments" -H "$AUTH" \
  -F 'manifest={}' -F branch=main \
  -F "commit_hash=$(git rev-parse HEAD)" -F "commit_message=$(git log -1 --format=%s | cut -c1-200)" \
  -F "_worker.js=@$TMP/_worker.js;type=application/javascript" \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const d=JSON.parse(s);if(!d.success){console.error(d.errors);process.exit(1)}console.log("Deployed:",d.result.url,"→ https://'"$PROJECT"'.pages.dev")})'
rm -rf "$TMP"
