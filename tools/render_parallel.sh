#!/bin/bash
# usage: tools/render_parallel.sh <CompositionId> <totalFrames> <out.mp4> [parts=4] [audio=engine/public/mix.wav]
# Why: with --gl=swangle every tab of ONE remotion render shares a single software-GPU process, so --concurrency=4 still
# runs on ~1 core (load ~1.0; ~12 frames/min on orbit-ai). N separate processes on frame ranges each get their own GPU
# process: orbit-ai rendered 1594 frames in ~11 min (~140 frames/min) with 4 parts. Then: lossless concat + mux voice/SFX.
set -e
ID=$1; N=$2; OUT=$3; P=${4:-4}; AUD=${5:-engine/public/mix.wav}
ROOT=$(cd "$(dirname "$0")/.." && pwd); cd "$ROOT/engine"; GL=$(cat ../.gl-flag); mkdir -p out
step=$(( (N + P - 1) / P )); : > out/parts.txt; pids=()
for ((i=0; i<P; i++)); do a=$((i*step)); b=$(( (i+1)*step - 1 )); (( b >= N )) && b=$((N-1)); (( a > b )) && break
  npx remotion render "$ID" "out/${ID}_part$i.mp4" --gl="$GL" --concurrency=1 --muted --frames=$a-$b > "out/${ID}_part$i.log" 2>&1 & pids+=($!)
  echo "file '${ID}_part$i.mp4'" >> out/parts.txt; done
for p in "${pids[@]}"; do wait "$p"; done
ffmpeg -y -v error -f concat -safe 0 -i out/parts.txt -c copy "out/${ID}_video.mp4"
cd "$ROOT"; ffmpeg -y -v error -i "engine/out/${ID}_video.mp4" -i "$AUD" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest "$OUT"
ffprobe -v error -count_frames -show_entries stream=codec_name,width,height,r_frame_rate,nb_read_frames -show_entries format=duration -of compact "$OUT"
