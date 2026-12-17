#!/usr/bin/env bash
# Stitch Remotion chunk-*.mp4 files into one MP4.
#   Video: stream-copied (zero re-encode).
#   Audio: each chunk's AAC carries ~88 ms of seamless-concat padding; a plain `-c copy` concat stacks it
#          (~1.3 s drift over 15 chunks). So each chunk's audio is decoded, trimmed sample-exactly to its own
#          video length, joined as PCM, and encoded to AAC once.
# Usage: stitch-chunks.sh <chunks_dir> <output.mp4> [fps]
set -euo pipefail
DIR="$1"; OUT="$2"; FPS="${3:-30}"
WORK="$(mktemp -d)"; trap 'rm -rf "$WORK"' EXIT
: > "$WORK/v.txt"; : > "$WORK/a.txt"
for c in $(ls "$DIR"/chunk-*.mp4 | sort); do
  b="$(basename "$c" .mp4)"
  n="$(ffprobe -v error -select_streams v:0 -count_packets -show_entries stream=nb_read_packets -of default=nw=1:nk=1 "$c" | head -n1 | tr -dc 0-9)"
  dur="$(awk -v n="$n" -v f="$FPS" 'BEGIN{printf "%.6f", n/f}')"
  ffmpeg -v error -y -i "$c" -map 0:v:0 -c copy "$WORK/$b.v.mp4"
  ffmpeg -v error -y -i "$c" -map 0:a:0 -t "$dur" -af "apad" -ar 48000 -ac 2 -c:a pcm_s16le "$WORK/$b.a.wav"
  echo "file '$WORK/$b.v.mp4'" >> "$WORK/v.txt"
  echo "file '$WORK/$b.a.wav'" >> "$WORK/a.txt"
  echo "  $b: $n frames (${dur}s)"
done
cat "$WORK/v.txt"
mkdir -p "$(dirname "$OUT")"
ffmpeg -v error -y -f concat -safe 0 -i "$WORK/v.txt" -f concat -safe 0 -i "$WORK/a.txt" \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
ls -lh "$OUT"
