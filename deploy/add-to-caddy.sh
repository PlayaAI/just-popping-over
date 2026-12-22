#!/usr/bin/env bash
# Run once on the server, with sudo. Sends one path of an existing Caddy site to the game and changes nothing else.
#   sudo bash add-to-caddy.sh deep.playa-ai.org /games/popping 9140
set -euo pipefail
SITE="${1:?site}"; P="${2:?path}"; PORT="${3:?port}"; F="${CADDYFILE:-/etc/caddy/Caddyfile}"
[[ "$SITE" =~ ^[a-z0-9.-]+$ && "$P" =~ ^(/[a-z0-9-]+)+$ && "$PORT" =~ ^[0-9]+$ ]] || { echo "Expected a site, a path like /games/popping and a port."; exit 1; }
[ -w "$F" ] || { echo "Can't write $F. Run this with sudo."; exit 1; }
if grep -qF "handle $P/*" "$F"; then echo "$P is already in $F. Nothing changed."; exit 0; fi
[ "$(grep -cxF "$SITE {" "$F")" = 1 ] || { echo "I expected exactly one line reading '$SITE {' in $F. Nothing changed."; exit 1; }
OLD="$F.before-popping"; cp -p "$F" "$OLD"; NEW="$(mktemp)"; trap 'rm -f "$NEW"' EXIT
awk -v site="$SITE {" -v p="$P" -v port="$PORT" '{print} $0==site { printf "\t# Just Popping Over to 9:00\n\thandle %s {\n\t\treverse_proxy 127.0.0.1:%s\n\t}\n\thandle %s/* {\n\t\treverse_proxy 127.0.0.1:%s\n\t}\n\n",p,port,p,port }' "$F" > "$NEW"
cat "$NEW" > "$F"; diff "$OLD" "$F" || true
# Reload checks the new file first and keeps the running one if anything is wrong. Other pages don't drop.
if systemctl reload caddy; then echo "Added $SITE$P. The old file is at $OLD"; else cat "$OLD" > "$F"; echo "Caddy refused it, so I put the old file back. Your sites are unchanged."; exit 1; fi
