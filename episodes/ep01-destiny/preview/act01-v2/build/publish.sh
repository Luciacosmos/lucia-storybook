#!/bin/bash
# 把预览拷到占星沙盒站的 static 下（改完跑一次，不用重启）。链接（原版的配音、时间表、苹果树图层、桥景图）拷成真文件。
set -e
SRC="$(cd "$(dirname "$0")/.." && pwd)"
DST="$HOME/luciacosmos/static/storybook/ep01-destiny/act01-v2"
mkdir -p "$DST"
for d in css js font audio img img/apple; do mkdir -p "$DST/$d"; find -L "$SRC/$d" -maxdepth 1 -type f -exec cp -fL {} "$DST/$d/" \; ; done
cp -f "$SRC/index.html" "$DST/"
echo "https://sandbox.luciacosmos.com/static/storybook/ep01-destiny/act01-v2/index.html"
