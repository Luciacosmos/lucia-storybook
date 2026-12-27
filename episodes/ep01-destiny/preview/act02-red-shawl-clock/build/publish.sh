#!/bin/bash
# 把对照版拷到占星沙盒站的 static 下（改完跑一次，不用重启）。和 act02-red-shawl 共用的部分是链接，拷的时候跟着链接取真文件。
set -e
SRC="$(cd "$(dirname "$0")/.." && pwd)"
DST="$HOME/luciacosmos/static/storybook/ep01-destiny/act02-red-shawl-clock"
mkdir -p "$DST"
for d in css js font audio img clock; do rm -rf "$DST/$d"; cp -rL "$SRC/$d" "$DST/$d"; done
cp -f "$SRC/index.html" "$DST/"
echo "https://sandbox.luciacosmos.com/static/storybook/ep01-destiny/act02-red-shawl-clock/index.html"
