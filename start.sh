#!/bin/bash
export PORT=8600
export DATABASE_URL="postgres://paperclip:paperclip2026@127.0.0.1:5433/paperclip"
export SERVE_UI=true
export BETTER_AUTH_SECRET="paperclip-beboss-auth-secret-2026-x8k9m2p"
export HOST="0.0.0.0"
export PAPERCLIP_HOME="/opt/welovehq/paperclip/data"
export PAPERCLIP_MIGRATION_AUTO_APPLY=true
export PAPERCLIP_MIGRATION_PROMPT=never
export PAPERCLIP_DEPLOYMENT_MODE=authenticated
export PAPERCLIP_DEPLOYMENT_EXPOSURE=private
export PAPERCLIP_PUBLIC_URL="https://paperclip.bboss.ai"
export PAPERCLIP_BRANDING_NAME="BeBoss AI"
export PAPERCLIP_BRANDING_COLOR="#0071E3"
export PAPERCLIP_BRANDING_TEXT_COLOR="#FFFFFF"
export PAPERCLIP_IN_WORKTREE=true
export PAPERCLIP_WORKTREE_NAME="BeBoss AI"
export PAPERCLIP_WORKTREE_COLOR="#0071E3"

cd /opt/welovehq/paperclip
exec /opt/welovehq/paperclip/server/node_modules/.bin/tsx server/src/index.ts
