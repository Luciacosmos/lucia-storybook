#!/bin/bash
set -eo pipefail
cd "$(dirname "$0")"
node render.cjs "$1" "$2" | ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgba -s 1280x720 -r 15 -i - -vcodec libx264 -threads 5 -preset veryfast -crf 17 -pix_fmt yuv420p -movflags +faststart "${3:-act4.mp4}"
