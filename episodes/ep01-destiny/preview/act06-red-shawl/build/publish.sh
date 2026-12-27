#!/bin/bash
# 把预览拷到占星沙盒站的 static 下（改完跑一次，不用重启）
set -e
SRC="$(cd "$(dirname "$0")/.." && pwd)"
DST="$HOME/luciacosmos/static/storybook/ep01-destiny/act06-red-shawl"
mkdir -p "$DST"
for d in css js font audio img img/bend; do mkdir -p "$DST/$d"; find "$SRC/$d" -maxdepth 1 \( -type f -o -type l \) -exec cp -fL {} "$DST/$d/" \; ; done
cp -f "$SRC/index.html" "$DST/"
echo "https://sandbox.luciacosmos.com/static/storybook/ep01-destiny/act06-red-shawl/index.html"
