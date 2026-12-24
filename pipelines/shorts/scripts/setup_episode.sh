#!/usr/bin/env bash
# Set up a new How Bout Wow shorts episode folder.
# Usage: setup_episode.sh <YYYYMMDD> <YOUTUBE_VIDEO_ID>
# Env:   SKIP_DL=1 skips the download and wav extraction (used for testing the setup only).
set -euo pipefail
PACK=$(cd "$(dirname "$0")/.." && pwd)
DATE=${1:?usage: setup_episode.sh YYYYMMDD VIDEO_ID}
ID=${2:?usage: setup_episode.sh YYYYMMDD VIDEO_ID}
case "$DATE" in out|build|dist) echo "bad name"; exit 1;; esac
D=/workspace/shorts_$DATE
mkdir -p "$D/final" "$D/work" "$D/brand"
cd "$D"
echo "episode $ID -> $D"
# scripts (never overwrite your edits)
for f in build.py cover_check.py qa.py dropouts.py gate4.py lips.py spk.py spkmap.py spktable.py layout.py tx.py txfull.py union.py roughs.py snap.py mkspec.py mkclips.py verify.py croptest.sh; do
  cp -n "$PACK/scripts/$f" . ; done
cp -n "$PACK/assets/models/face_landmarker.task" .
cp -n "$PACK/assets/bg.png" "$PACK/assets/logo_rgba.png" "$PACK/assets/tpl/avatar900.jpg" brand/
cp -n "$PACK/scripts/brand/assets.py" brand/
# patch hard coded paths to this episode folder
sed -i "s#/workspace/shorts_20261211#$D#g" build.py qa.py snap.py
sed -i "s#/workspace/shorts_20261202/tpl/avatar900.jpg#$D/brand/avatar900.jpg#" brand/assets.py
if [ -z "${SKIP_DL:-}" ]; then
  yt-dlp --skip-download -J "https://youtu.be/$ID" > info.json || true
  [ -f episode.mp4 ] || yt-dlp -f "bv*[height<=1080][ext=mp4]+ba[ext=m4a]/b" --merge-output-format mp4 -o episode.mp4 "https://youtu.be/$ID"
  ffmpeg -v error -y -i episode.mp4 -ac 1 -ar 16000 ep16k.wav
  ffmpeg -v error -y -i episode.mp4 -ac 1 -ar 48000 ep48k.wav
  ffprobe -v error -show_entries format=duration -of csv=p=0 episode.mp4
fi
echo "Next steps: see START_HERE.md section 3 and scripts/README.md (layout.py, lips.py, spk.py, tx.py, txfull.py, roughs.py, union.py)."
