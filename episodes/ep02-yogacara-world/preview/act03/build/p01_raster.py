"""把 P01 书页（p01/p01-clean.svg，不带标线）出成两倍大的 img/p01.jpg：播放器里纸纹滤镜不用每帧重算，放大两倍也清楚。
要用有 playwright 的 python：  ~/luciacosmos-translation/venv/bin/python build/p01_raster.py"""
import os
from playwright.sync_api import sync_playwright
H = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(H, '..')
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1672, 'height': 1640}, device_scale_factor=2)
    pg.goto('file://' + os.path.abspath(os.path.join(O, 'p01/p01-clean.svg'))); pg.wait_for_timeout(800)
    pg.screenshot(path=os.path.join(O, 'img/p01.jpg'), type='jpeg', quality=90); b.close()
print('img/p01.jpg')
