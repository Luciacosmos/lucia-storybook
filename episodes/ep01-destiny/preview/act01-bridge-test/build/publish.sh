#!/bin/bash
# 把预览拷到占星沙盒站的 static 下（改完跑一次，不用重启）
set -e
SRC="$(cd "$(dirname "$0")/.." && pwd)"
DST="$HOME/luciacosmos/static/storybook/ep01-destiny/act01-bridge-test"
mkdir -p "$DST"
for d in css js img font audio; do mkdir -p "$DST/$d"; cp -f "$SRC/$d/"* "$DST/$d/" 2>/dev/null || true; done
mkdir -p "$DST/img/apple"; cp -f "$SRC/img/apple/"* "$DST/img/apple/"
cp -f "$SRC/index.html" "$DST/"
echo "https://sandbox.luciacosmos.com/static/storybook/ep01-destiny/act01-bridge-test/index.html"
