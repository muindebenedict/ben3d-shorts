#!/usr/bin/env bash
# Verify a rendered MP4: exact WxH, exact fps, exact video frame count, duration == frames / fps.
# Prints a table to $GITHUB_STEP_SUMMARY when set. Usage: verify-mp4.sh <file> <W> <H> <fps> <total_frames> [duration_tolerance_s=0.05]
# (A single un-stitched Remotion chunk carries ~0.09 s of AAC padding: pass 0.15 for that case.)
set -euo pipefail
F="$1"; W="$2"; H="$3"; FPS="$4"; N="$5"; TOL="${6:-0.05}"
q() { ffprobe -v error -select_streams "$1" -show_entries "$2" -of default=nw=1:nk=1 "$F" | head -n1; }
w=$(q v:0 stream=width); h=$(q v:0 stream=height); r=$(q v:0 stream=r_frame_rate)
n=$(ffprobe -v error -select_streams v:0 -count_packets -show_entries stream=nb_read_packets -of default=nw=1:nk=1 "$F" | head -n1 | tr -dc 0-9)
d=$(ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$F")
a=$(ffprobe -v error -select_streams a -show_entries stream=codec_name -of default=nw=1:nk=1 "$F" | head -n1)
want=$(awk -v n="$N" -v f="$FPS" 'BEGIN{printf "%.3f", n/f}')
mb=$(awk -v b="$(stat -c %s "$F")" 'BEGIN{printf "%.1f", b/1048576}')
ok=1; err() { echo "::error::$1"; ok=0; }
[ "${w}x${h}" = "${W}x${H}" ] || err "resolution ${w}x${h}, expected ${W}x${H}"
[ "$r" = "$FPS/1" ] || err "frame rate $r, expected $FPS/1"
[ "$n" = "$N" ] || err "video frames $n, expected $N"
awk -v d="$d" -v t="$want" -v e="$TOL" 'BEGIN{exit !(d - t < e && t - d < e)}' || err "duration ${d}s, expected ${want}s (±${TOL})"
[ -n "$a" ] || err "no audio stream"
table="| check | got | expected |
|---|---|---|
| resolution | ${w}x${h} | ${W}x${H} |
| frame rate | $r | $FPS/1 |
| video frames | $n | $N |
| duration (s) | $d | $want |
| audio | ${a:-none} | aac |
| size | ${mb} MB | < 2048 MB |"
echo "$table"
[ -n "${GITHUB_STEP_SUMMARY:-}" ] && { echo "### $(basename "$F")"; echo; echo "$table"; } >> "$GITHUB_STEP_SUMMARY"
[ "$ok" = 1 ] && echo "VERIFIED" || exit 1
