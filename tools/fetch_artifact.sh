#!/usr/bin/env bash
# Fast, resumable download of one GitHub Actions artifact (`gh run download` uses a single connection, which can crawl).
# usage: tools/fetch_artifact.sh <run id> <artifact name> <output folder>      (needs gh, curl, unzip)
# KEEP=<folder> keeps the finished parts there, so running the same command again after a dropped connection continues
set -euo pipefail
RUN=$1; NAME=$2; OUT=$3; mkdir -p "$OUT"; if [ -n "${KEEP:-}" ]; then W=$KEEP; mkdir -p "$W"; else W=$(mktemp -d); trap 'rm -rf "$W"' EXIT; fi; export W P=1048576
read -r ID N < <(gh api --paginate "repos/{owner}/{repo}/actions/runs/$RUN/artifacts" --jq ".artifacts[]|select(.name==\"$NAME\")|\"\(.id) \(.size_in_bytes)\"")
export N API="https://api.github.com/repos/$(gh repo view --json nameWithOwner --jq .nameWithOwner)/actions/artifacts/$ID/zip"
part() { local a=$(($1 * P)) b f s u w; b=$((a + P - 1)); [ $b -ge "$N" ] && b=$((N - 1)); w=$((b - a + 1)); f=$W/$(printf %05d "$1")
  for _ in $(seq 15); do s=$(stat -c %s "$f" 2>/dev/null || echo 0); [ "$s" -ge $w ] && return 0
    u=$(curl -s -m 20 -o /dev/null -w '%{redirect_url}' -H "Authorization: Bearer $(gh auth token)" "$API") || true
    [ -n "$u" ] && curl -sf --connect-timeout 15 --speed-limit 4000 --speed-time 15 -r $((a + s))-$b "$u" >> "$f" || true; done; echo "part $1 incomplete" >&2; return 1; }
export -f part
seq 0 $(((N - 1) / P)) | xargs -P 16 -I{} bash -c 'part {}'
cat "$W"/[0-9]* > "$W/all.zip"; [ "$(stat -c %s "$W/all.zip")" = "$N" ]; unzip -oq "$W/all.zip" -d "$OUT"; ls -l "$OUT"
