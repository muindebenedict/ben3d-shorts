#!/bin/bash
# late-checks.sh for the acts of "Forbidden to be late" with this branch and with the code before look v2. usage (from engine/, needs the full git history): bash scripts/look2-late-same.sh <ref> <act> [act ...]
# Passes when every check passes, or when the shot check finds exactly what it found before (acts 4 and 5 hold a few deliberate close-ups without a face).
ref=$1; shift; bad=0; B=$(mktemp -d); git worktree add -q "$B/base" "$ref" && ln -s "$PWD/node_modules" "$B/base/engine/node_modules"
for a in "$@"; do
  echo "== act $a, this branch"; bash scripts/late-checks.sh "$a" | tee "$B/new.txt"; echo "== act $a, before ($ref)"; (cd "$B/base/engine" && bash scripts/late-checks.sh "$a") | tee "$B/old.txt"
  grep -E '^\[[1-9]' "$B/new.txt" | grep -vE '\] shots:' && bad=1
  cmp "../out/forbidden-late/act$a/checks/shots.txt" "$B/base/out/forbidden-late/act$a/checks/shots.txt" && echo "act $a: the shot check says the same as before" || bad=1
done
git worktree remove --force "$B/base"; exit $bad
