#!/bin/bash
# Every check of one act of "Forbidden to be late", three at a time (light on memory). No rendering. usage (from engine/): bash scripts/late-checks.sh <act> [same]
#   same = also compare all five acts of Episode 1 with origin/main, drawing by drawing. Results: out/forbidden-late/act<n>/checks/*.txt, one line each on screen
n=$1; O=../out/forbidden-late/act$n/checks; mkdir -p "$O"; E=src/episodes/late
run() { local f=$1; shift; "$@" > "$O/$f.txt" 2>&1; echo "[$?] $f: $(grep -v '^$' "$O/$f.txt" | tail -1 | cut -c1-230)"; }
run tsc npx tsc --noEmit --incremental --tsBuildInfoFile node_modules/.cache/tsc.tsbuildinfo & run shots node scripts/h25-shot-check.mjs $E/act$n.ts --export ACT$n --cast $E/cast.ts:LATE_CAST & wait
run smoke node scripts/h25-kit3-smoke.mjs & run seat node scripts/h25-seat-check.mjs & wait
run blanket node scripts/h25-blanket-check.mjs & run feet node scripts/h25-feet-check.mjs & run acting node scripts/h25-acting-check.mjs & wait
run fluid node scripts/h25-fluid-check.mjs & run layout node scripts/h25-layout-check.mjs & wait
if [ "$2" = same ]; then for p in "1 2 3" "4 5"; do for a in $p; do run ep1_$a node scripts/h25-ep1-same.mjs origin/main $a & done; wait; done; fi
