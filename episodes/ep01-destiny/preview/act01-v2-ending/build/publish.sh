#!/bin/bash
# 接铜版画和落果的对照版：拷到占星沙盒站的 static 下（链接拷成真文件）
set -e
SRC="$(cd "$(dirname "$0")/.." && pwd)"
DST="$HOME/luciacosmos/static/storybook/ep01-destiny/act01-v2-ending"
mkdir -p "$DST"
for d in css js font audio img img/apple; do mkdir -p "$DST/$d"; find -L "$SRC/$d" -maxdepth 1 -type f -exec cp -fL {} "$DST/$d/" \; ; done
cp -f "$SRC/index.html" "$DST/"
echo "https://sandbox.luciacosmos.com/static/storybook/ep01-destiny/act01-v2-ending/index.html"
