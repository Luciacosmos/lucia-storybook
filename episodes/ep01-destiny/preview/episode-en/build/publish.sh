#!/bin/bash
# 整集播放器：拷到占星沙盒站的 static 下。各幕自己的文件不在这里拷（各幕有各自的 publish.sh，都已经发布在旁边的目录里）。
set -e
SRC="$(cd "$(dirname "$0")/.." && pwd)"
DST="$HOME/luciacosmos/static/storybook/ep01-destiny/episode-en"
mkdir -p "$DST/js" "$DST/css" "$DST/audio"
cp -f "$SRC/index.html" "$SRC/watch.html" "$SRC/frame.html" "$DST/"
cp -f "$SRC"/js/*.js "$DST/js/"; cp -f "$SRC"/css/*.css "$DST/css/"; cp -f "$SRC"/audio/*.mp3 "$DST/audio/"
for a in $(grep -o '"dir": "[^"]*"' "$SRC/js/acts.js" | cut -d'"' -f4); do [ -f "$DST/../$a/index.html" ] || echo "注意：$a 还没发布到 static"; done
echo "https://sandbox.luciacosmos.com/static/storybook/ep01-destiny/episode-en/index.html"
