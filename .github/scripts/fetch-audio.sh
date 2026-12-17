#!/usr/bin/env bash
# Download the episode voiceover from a GitHub Actions secret into engine/public/audio/episode.mp3.
# Empty AUDIO_URL -> skip (silent smoke test; --enforce-audio-track still gives every chunk an audio stream).
# Non-empty AUDIO_URL -> fail loudly on HTTP errors, empty files, or HTML/JSON error pages.
# The URL is never echoed (public repo => public logs).
set -euo pipefail
DEST="${1:-engine/public/audio/episode.mp3}"
if [ -z "${AUDIO_URL:-}" ]; then
  echo "No audio secret set: rendering silently (smoke test)."
  rm -f "$DEST"; exit 0
fi
mkdir -p "$(dirname "$DEST")"
code="$(curl -fSL --retry 4 --retry-delay 5 --connect-timeout 20 -o "$DEST" -w '%{http_code}' "$AUDIO_URL" 2>/dev/null)" || {
  echo "::error::Audio download failed (curl exit $?, HTTP ${code:-n/a}). Check the secret URL is valid and not expired."; rm -f "$DEST"; exit 1; }
size="$(stat -c %s "$DEST")"
[ "$size" -gt 1024 ] || { echo "::error::Downloaded audio is empty or tiny ($size bytes)."; exit 1; }
mime="$(file -b --mime-type "$DEST")"
head4="$(head -c 4 "$DEST" | od -An -tx1 | tr -d ' \n')"
case "$mime" in
  audio/*|application/octet-stream) ;;
  *) echo "::error::Downloaded file is '$mime', not audio (an HTML/JSON error page?)."; exit 1 ;;
esac
# MP3 = 'ID3' tag or an MPEG frame sync (0xFFEx/0xFFFx)
case "$head4" in
  494433*|fff*|ffe*) ;;
  *) echo "::error::File does not start with MP3 magic bytes (got $head4)."; exit 1 ;;
esac
dur="$(ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$DEST" 2>/dev/null || true)"
echo "Audio OK: $((size / 1024)) KiB, $mime, duration ${dur:-unknown}s"
