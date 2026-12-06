#!/usr/bin/env bash
# usage: bash tools/render_chunks.sh <CompId> <durationInFrames> <out.mp4> [chunks=4] [engine_dir=engine]
# Renders a composition in frame chunks (one mp4 each, retried once, 300 s asset timeout), then joins them with
# ffmpeg concat (stream copy, no re-encode). A failure costs one chunk; finished chunks are kept and skipped on a rerun.
# The result is video-only (--muted): mux the mix afterwards (MASTER-PROMPT §6).
set -u
C="$1"; N="$2"; OUT="$(realpath -m "$3")"; K="${4:-4}"; ENG="${5:-engine}"
cd "$ENG" || exit 1
GL=$(cat ../.gl-flag); D="out/chunks-$C"; mkdir -p "$D"; : > "$D/list.txt"
step=$(( (N + K - 1) / K ))
for ((a = 0; a < N; a += step)); do
  b=$(( a + step - 1 )); [ "$b" -ge "$N" ] && b=$(( N - 1 ))
  F="$D/c_${a}-${b}.mp4"; echo "file 'c_${a}-${b}.mp4'" >> "$D/list.txt"
  [ -s "$F" ] && { echo "chunk $a-$b exists, skipped"; continue; }
  for try in 1 2; do
    echo "chunk $a-$b try $try"
    npx remotion render "$C" "$F" --frames="$a-$b" --gl="$GL" --concurrency=4 --muted --timeout=300000 && break
    rm -f "$F"
  done
  [ -s "$F" ] || { echo "chunk $a-$b FAILED"; exit 1; }
done
ffmpeg -y -v error -f concat -safe 0 -i "$D/list.txt" -c copy "$OUT" && echo "joined -> $OUT"
