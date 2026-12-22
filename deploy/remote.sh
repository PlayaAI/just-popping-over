#!/usr/bin/env bash
# Runs on the server, called by deploy.sh. Builds, switches over, checks, and puts the old version back if the new one is unwell.
set -euo pipefail
PORT="${PORT:-9140}"; export PORT
now(){ cat current 2>/dev/null || true; }
health(){ curl -fsS -m 3 "http://127.0.0.1:$PORT/api/health" 2>/dev/null || true; }
quiet(){ local n; n="$(health | sed -nE 's/.*"riding":([0-9]+).*/\1/p')"; if [ "${n:-0}" -gt 0 ] && [ -z "${FORCE:-}" ]; then echo "$n rider(s) out on the playa right now. A deploy would end their ride. Try later, or FORCE=1."; exit 3; fi; }
up(){ COMMIT="$1" docker compose -f compose.yml up -d --no-build --remove-orphans; for _ in $(seq 40); do case "$(health)" in *"\"commit\":\"$1\""*) return 0;; esac; sleep .5; done; return 1; }
case "${1:-}" in
  status) echo "Running: $(now)  Before that: $(cat previous 2>/dev/null || echo none)"; health; echo;;
  deploy)
    NEW="$2"; OLD="$(now)"
    docker build -q --build-arg COMMIT="$NEW" -t "popping-over:$NEW" "src-$NEW" >/dev/null; rm -rf "src-$NEW"
    [ "$NEW" = "$OLD" ] || quiet
    if up "$NEW"; then
      if [ "$NEW" != "$OLD" ]; then [ -z "$OLD" ] || echo "$OLD" > previous; echo "$NEW" > current; fi
      # keep the five newest images to roll back to
      docker images popping-over --format '{{.Tag}}' | tail -n +6 | grep -vx -e "$NEW" -e "$(cat previous 2>/dev/null || echo -)" | while read -r t; do docker rmi "popping-over:$t" >/dev/null 2>&1 || true; done || true
      echo "Live: $NEW"
    else
      echo "$NEW did not come up healthy. Its last lines:"; COMMIT="$NEW" docker compose -f compose.yml logs --tail 20 || true
      if [ -n "$OLD" ] && up "$OLD"; then echo "Put $OLD back. Nothing changed for players."; else COMMIT="$NEW" docker compose -f compose.yml down || true; echo "Nothing to go back to, so it is stopped."; fi
      exit 1
    fi;;
  rollback)
    BACK="$(cat previous 2>/dev/null || true)"; OLD="$(now)"; [ -n "$BACK" ] || { echo "No earlier version to go back to."; exit 1; }
    quiet; up "$BACK" || { echo "$BACK is unwell too. Putting $OLD back."; up "$OLD"; exit 1; }
    echo "$BACK" > current; echo "$OLD" > previous; echo "Live: $BACK";;
  *) echo "Use deploy.sh from your computer."; exit 1;;
esac
