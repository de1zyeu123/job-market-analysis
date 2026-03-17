#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
#  deploy.sh  —  Upload site/ to de1zyeu.tech/ai_empowered_jobs
# ─────────────────────────────────────────────────────────────
# USAGE
#   With a private key:
#     SSH_KEY=~/.ssh/your_key.pem bash deploy.sh
#
#   With password (you will be prompted):
#     bash deploy.sh
#
# Optionally override any variable:
#   SSH_USER=ubuntu SSH_HOST=de1zyeu.tech bash deploy.sh
# ─────────────────────────────────────────────────────────────

set -euo pipefail

# ── Config (edit these) ───────────────────────────────────────
SSH_USER="${SSH_USER:-root}"
SSH_HOST="${SSH_HOST:-de1zyeu.tech}"
SSH_PORT="${SSH_PORT:-22}"
SSH_KEY="${SSH_KEY:-}"                        # leave empty to use password auth

# Remote web root for this project.
# Adjust this to match your server's document root.
# Common paths:
#   Nginx/Apache default : /var/www/html/ai_empowered_jobs
#   Nginx custom sites   : /var/www/de1zyeu.tech/ai_empowered_jobs
#   cPanel               : /home/<user>/public_html/ai_empowered_jobs
REMOTE_DIR="${REMOTE_DIR:-/var/www/html/ai_empowered_jobs}"

# Local source directory (relative to this script)
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
LOCAL_SITE="$SCRIPT_DIR/site"

# ── Files to deploy ───────────────────────────────────────────
FILES=(
  "index.html"
  "empowerment.html"
  "data.json"
  "empowerment_data.json"
  "translations_zh.json"
)

# ── Build scp options ─────────────────────────────────────────
SCP_OPTS=(-P "$SSH_PORT" -q)
SSH_OPTS=(-p "$SSH_PORT")
if [[ -n "$SSH_KEY" ]]; then
  SCP_OPTS+=(-i "$SSH_KEY")
  SSH_OPTS+=(-i "$SSH_KEY")
fi

REMOTE="${SSH_USER}@${SSH_HOST}"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo " Deploying to: https://${SSH_HOST}/ai_empowered_jobs"
echo " Remote path : ${REMOTE}:${REMOTE_DIR}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# 1. Create remote directory if it doesn't exist
echo "→ Creating remote directory..."
ssh "${SSH_OPTS[@]}" "$REMOTE" "mkdir -p '$REMOTE_DIR'"

# 2. Upload each file
for f in "${FILES[@]}"; do
  local_path="$LOCAL_SITE/$f"
  if [[ ! -f "$local_path" ]]; then
    echo "⚠  Skipping $f (not found locally)"
    continue
  fi
  size=$(du -sh "$local_path" | cut -f1)
  echo "→ Uploading $f  ($size)..."
  scp "${SCP_OPTS[@]}" "$local_path" "${REMOTE}:${REMOTE_DIR}/${f}"
done

echo ""
echo "✓ Done! Visit: https://${SSH_HOST}/ai_empowered_jobs/"
echo ""
echo "  Main map      → https://${SSH_HOST}/ai_empowered_jobs/"
echo "  Empowerment   → https://${SSH_HOST}/ai_empowered_jobs/empowerment.html"
