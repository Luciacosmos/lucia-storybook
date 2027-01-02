#!/bin/bash
# 朋友观看入口（封面页 + 二维码图）：拷到占星沙盒站。二维码指向这一页，网址不要改。
set -e
SRC="$(cd "$(dirname "$0")/.." && pwd)"
DST="$HOME/luciacosmos/static/storybook/ep01-destiny/watch"
mkdir -p "$DST/img"
cp -f "$SRC/index.html" "$SRC/watch.css" "$DST/"; cp -f "$SRC"/img/* "$DST/img/"
echo "https://sandbox.luciacosmos.com/static/storybook/ep01-destiny/watch/index.html"
