#!/usr/bin/env bash
# Ships the tested main branch to the server, then updates the builder's copy. Run it from a clone of the main repository.
#   ./deploy/deploy.sh              deploy the latest main
#   ./deploy/deploy.sh rollback     put the version before this one back
#   ./deploy/deploy.sh status       what is running
# FORCE=1 deploys even while people are riding. SKIP_CI=1 deploys without GitHub's tests, for when GitHub itself is the problem.
# Settings: COPY_REPO, SERVER, DIR, PORT.
set -euo pipefail
SERVER="${SERVER:-playa-vps}"; DIR="${DIR:-apps/popping-over}"; PORT="${PORT:-9140}"; FORCE="${FORCE:-}"
COPY_REPO="${COPY_REPO:-aaazzi/just-popping-over}"
cd "$(dirname "$0")/.."; CMD="${1:-deploy}"
remote(){ ssh -o BatchMode=yes "$SERVER" "cd $DIR && PORT=$PORT FORCE=$FORCE bash remote.sh $*"; }
# Each repository is reached with its own owner's GitHub login, whichever account happens to be active.
as(){ local t; t="$(gh auth token --user "$1" 2>/dev/null)" || { echo "Sign in to GitHub as $1 first: gh auth login" >&2; return 1; }; shift; GH_TOKEN="$t" "$@"; }
hub=(git -c credential.helper= -c 'credential.helper=!gh auth git-credential')
case "$CMD" in
  status|rollback) remote "$CMD";;
  deploy)
    command -v gh >/dev/null || { echo "This needs the GitHub command line tool, gh."; exit 1; }
    REPO="$(git config --get remote.origin.url | sed -E 's#(git@|https://)([^/@]*@)?github.com[:/]##; s#\.git$##')"; OWNER="${REPO%%/*}"
    as "$OWNER" "${hub[@]}" fetch -q "https://github.com/$REPO.git" main; SHA="$(git rev-parse FETCH_HEAD)"; SHORT="${SHA:0:12}"
    STATE="$(as "$OWNER" gh api "repos/$REPO/commits/$SHA/check-runs?per_page=100" --jq '[.check_runs[]|.conclusion//"running"]|if length==0 then "none" elif all(.=="success") then "passed" else join(",") end' || echo unknown)"
    if [ "$STATE" != passed ]; then echo "GitHub's tests for $SHORT: $STATE."; [ -n "${SKIP_CI:-}" ] || { echo "Not deploying."; exit 1; }; echo "SKIP_CI is set, carrying on without them."; fi
    echo "Deploying $SHORT from $REPO to $SERVER"
    # The commit itself is sent, never your working folder.
    git archive "$SHA" | ssh -o BatchMode=yes "$SERVER" "set -e; mkdir -p $DIR/src-$SHORT; tar -xf - -C $DIR/src-$SHORT; cp $DIR/src-$SHORT/deploy/remote.sh $DIR/src-$SHORT/deploy/add-to-caddy.sh $DIR/src-$SHORT/compose.yml $DIR/"
    remote deploy "$SHORT"
    # No force: if the copy holds something the main repository doesn't, say so instead of erasing it.
    if [ "$REPO" != "$COPY_REPO" ]; then as "${COPY_REPO%%/*}" "${hub[@]}" push -q "https://github.com/$COPY_REPO.git" "$SHA:refs/heads/main" && echo "Copied to $COPY_REPO" || echo "The game is live, but $COPY_REPO was not updated. See the lines above."; fi;;
  *) sed -n '2,7p' "$0"; exit 1;;
esac
