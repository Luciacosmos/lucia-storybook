#!/bin/bash
# 把样片拷到占星沙盒站的 static 下（改完跑一次，不用重启）
set -e
SRC="$(cd "$(dirname "$0")/.." && pwd)"
DST="$HOME/luciacosmos/static/storybook/ep01-destiny/depth-test"
mkdir -p "$DST"
for d in css js img; do mkdir -p "$DST/$d"; cp -f "$SRC/$d/"* "$DST/$d/"; done
cp -f "$SRC/index.html" "$DST/"
echo "https://sandbox.luciacosmos.com/static/storybook/ep01-destiny/depth-test/index.html"
