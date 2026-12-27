#!/usr/bin/env python3
"""把 images/apple-tree/v2 的 13 层整理成预览用的小图。
母版不动；这里只按 layers.json 的 boundsInclusive 裁掉透明留白（留 3 像素边），像素原样不改，
偏移写进 js/layers-data.js。stars.png 按连通块拆成一颗一颗，好让每颗各自明暗。
要装 pillow numpy opencv-python-headless。"""
import json, shutil
from pathlib import Path
import numpy as np, cv2
from PIL import Image
HERE = Path(__file__).resolve().parent.parent
SRC = HERE.parent.parent / 'images/apple-tree/v2'
L = json.load(open(SRC / 'layers.json'))
out = {'w': L['width'], 'h': L['height'], 'layers': {}, 'stars': []}
for l in L['layers']:
    p = (SRC / l['file']).resolve(); name = p.stem
    if name == 'base':
        shutil.copy(p, HERE / 'img/base.png'); continue
    im = Image.open(p).convert('RGBA'); a = np.asarray(im)[..., 3]
    if name == 'stars':
        n, lab, st, _ = cv2.connectedComponentsWithStats((cv2.dilate((a > 0).astype(np.uint8), np.ones((9, 9), np.uint8))), 8)
        for k in range(1, n):
            x, y, w, h = [int(v) for v in st[k][:4]]
            im.crop((x, y, x + w, y + h)).save(HERE / f'img/star-{k}.png')
            out['stars'].append({'src': f'img/star-{k}.png', 'x': x, 'y': y, 'w': w, 'h': h})
        continue
    b = l['boundsInclusive']; x0, y0 = max(0, b[0] - 3), max(0, b[1] - 3); x1, y1 = min(L['width'], b[2] + 4), min(L['height'], b[3] + 4)
    ys, xs = np.where(a > 0); assert xs.min() >= x0 and xs.max() < x1 and ys.min() >= y0 and ys.max() < y1, name
    im.crop((x0, y0, x1, y1)).save(HERE / f'img/{name}.png')
    out['layers'][name] = {'src': f'img/{name}.png', 'x': x0, 'y': y0, 'w': x1 - x0, 'h': y1 - y0, 'pivot': l.get('pivot')}
(HERE / 'js/layers-data.js').write_text('window.APPLE = ' + json.dumps(out) + ';\n')
print(list(out['layers']), len(out['stars']), 'stars')
