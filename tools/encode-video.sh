#!/bin/sh
# Encode frames from tools/video.cjs into an H.264 MP4 for the CrazyGames store page.
# usage: tools/encode-video.sh <framesDir> <out.mp4> <width> <height>
# 30 fps, yuv420p, faststart, no audio track (store preview videos play muted).
# Optional CROP=w:h:x:y crops the frames (in frame pixels) before scaling, e.g. CROP=1080:1620:0:0
# keeps the top 1620 rows of 1080x1920 frames.
set -e
[ $# -eq 4 ] || { echo "usage: $0 <framesDir> <out.mp4> <width> <height>"; exit 1; }
ffmpeg -hide_banner -loglevel error -y -framerate 30 -i "$1/f%04d.jpg" \
  -vf "${CROP:+crop=$CROP,}scale=$3:$4:flags=lanczos,setsar=1,format=yuv420p" \
  -c:v libx264 -profile:v high -preset slow -crf 19 -maxrate 9M -bufsize 18M -g 60 \
  -movflags +faststart -an "$2"
ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate,pix_fmt -show_entries format=duration,size -of default=noprint_wrappers=1 "$2"
