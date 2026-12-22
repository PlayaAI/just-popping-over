#!/usr/bin/env bash
# Ships one commit from GitHub to the server. Run it from a clone of this repository.
#   ./deploy/deploy.sh              deploy the latest main
#   ./deploy/deploy.sh rollback     go back to the version before this one
#   ./deploy/deploy.sh status       what is running
# FORCE=1 deploys even while people are riding. Settings: SERVER, DIR, PORT.
set -euo pipefail
SERVER="${SERVER:-playa-vps}"; DIR="${DIR:-apps/popping-over}"; PORT="${PORT:-9140}"; FORCE="${FORCE:-}"
cd "$(dirname "$0")/.."; CMD="${1:-deploy}"
REPO="$(git remote get-url origin 2>/dev/null | sed -E 's#(git@|https://)([^/@]*@)?github.com[:/]##; s#\.git$##')"
# Several GitHub accounts on one computer: use the one that owns the repository, if it is signed in.
if command -v gh >/dev/null && T="$(gh auth token --user "${REPO%%/*}" 2>/dev/null)" && [ -n "$T" ]; then export GH_TOKEN="$T"; fi
remote(){ ssh -o BatchMode=yes "$SERVER" "cd $DIR && PORT=$PORT FORCE=$FORCE bash remote.sh $*"; }
case "$CMD" in
  status|rollback) remote "$CMD";;
  deploy)
    git -c credential.helper= -c 'credential.helper=!gh auth git-credential' fetch -q origin main || git fetch -q origin main; SHA="$(git rev-parse origin/main)"; SHORT="${SHA:0:12}"
    if command -v gh >/dev/null; then
      STATE="$(gh api "repos/$REPO/commits/$SHA/check-runs" --jq '[.check_runs[]|.conclusion//"running"]|if length==0 then "none" elif all(.=="success") then "ok" else join(",") end' 2>/dev/null || echo unknown)"
      if [ "$STATE" != ok ]; then echo "GitHub's tests for $SHORT: $STATE. Not deploying. SKIP_CI=1 overrides."; [ -n "${SKIP_CI:-}" ] || exit 1; fi
    else echo "gh isn't installed, so I can't check that the tests passed on GitHub."; [ -n "${SKIP_CI:-}" ] || exit 1; fi
    echo "Deploying $SHORT to $SERVER"
    # The commit itself is sent, never your working folder.
    git archive "$SHA" | ssh -o BatchMode=yes "$SERVER" "set -e; mkdir -p $DIR/src-$SHORT; tar -xf - -C $DIR/src-$SHORT; cp $DIR/src-$SHORT/deploy/remote.sh $DIR/src-$SHORT/compose.yml $DIR/"
    remote deploy "$SHORT";;
  *) sed -n '2,6p' "$0"; exit 1;;
esac
