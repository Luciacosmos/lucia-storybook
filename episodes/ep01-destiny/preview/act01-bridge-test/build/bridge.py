#!/usr/bin/env python3
"""桥上相遇原画（images/02-bridge-meeting.png）的局部动画素材。

出：img/bridge.png（流苏末梢和发尾补过底色的底图）、img/bridge-f*.png / bridge-h*.png（抠出来的末梢）、
js/bridge-data.js（水面亮纹的位置、天上细弧、各块末梢的位置和支点）。
要装：pillow numpy opencv-python-headless
"""
import json
from pathlib import Path
import numpy as np, cv2
from PIL import Image

OUT = Path(__file__).resolve().parent.parent
SRC = OUT.parent.parent / 'images/02-bridge-meeting.png'
im = np.asarray(Image.open(SRC).convert('RGB')).astype(np.int32)
H, W = im.shape[:2]
r, g, b = im[..., 0], im[..., 1], im[..., 2]
yy, xx = np.mgrid[0:H, 0:W]
data = {'w': W, 'h': H}

# ---- 水面：金色倒影上的狭长亮纹 ----
warm = (r > 150) & (g > 105) & (b < 125)
bands = []
for y0 in range(714, 900, 5):
    cols = np.where(warm[y0:y0 + 5, :].any(axis=0))[0]
    cols = cols[(cols > 348) & (cols < 1302)]
    if not len(cols): continue
    runs, s, p = [], cols[0], cols[0]
    for c in cols[1:]:
        if c - p > 8: runs.append((s, p)); s = c
        p = c
    runs.append((s, p))
    for a, e in runs:
        if e - a >= 6: bands.append([int(a - 7), int(y0), int(e - a + 14), 5])
data['water'] = bands

# ---- 天上的细弧 ----
gold = (r - b > 22) & (r > 90) & (g > 70)
xs, ys = [], []
for x in range(250, 1150):
    guess = 15 + (x - 880) ** 2 * 0.0003
    col = np.where(gold[:, x])[0]
    col = col[(col > guess - 30) & (col < guess + 30)]
    if len(col) and col.max() - col.min() < 5: xs.append(x); ys.append(col.mean())
co = np.polyfit(xs, ys, 3)
data['arc'] = [[x, round(float(np.polyval(co, x)), 1)] for x in range(300, 1101, 50)]
print('arc points', len(xs), 'fit err', round(float(np.abs(np.polyval(co, xs) - np.array(ys)).max()), 1))

# ---- 流苏末梢和发尾：抠出来，底图补色 ----
base = im.astype(np.uint8).copy()
inpaint = np.zeros((H, W), np.uint8)
pieces = []

def cut(name, k, poly, pivot, shift):
    """poly: 手工圈出来的末梢区域（只圈落在夜空上的那几绺，根部贴着披肩 / 头发的边）。
    区域里的底图整块换成同一高度、左边 shift 像素处的干净夜空；
    抠出来的块按「和夜空差多少」定透明度，所以墨线也一起带走，不留残影。"""
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(poly, np.int32)], 1)
    sky = np.roll(im, shift, axis=1)
    ref = cv2.GaussianBlur(sky.astype(np.float32), (0, 0), 3)
    diff = np.abs(im - ref).max(axis=2)
    a = np.clip((diff - 13) / 20, 0, 1).astype(np.float32)
    a = np.maximum(a, cv2.GaussianBlur(cv2.dilate(a, np.ones((3, 3), np.uint8)), (0, 0), 0.6)) * m
    ys_, xs_ = np.where(m > 0)
    x0, x1, y0, y1 = xs_.min(), xs_.max() + 1, ys_.min(), ys_.max() + 1
    rgba = np.dstack([im[y0:y1, x0:x1].astype(np.uint8), (a[y0:y1, x0:x1] * 255).astype(np.uint8)])
    fn = f'bridge-{name}{k}.png'
    Image.fromarray(rgba, 'RGBA').save(OUT / 'img' / fn)
    pieces.append({'kind': name, 'src': 'img/' + fn, 'x': int(x0), 'y': int(y0), 'w': int(x1 - x0), 'h': int(y1 - y0), 'px': pivot[0], 'py': pivot[1], 'k': k})
    fixed[m > 0] = sky[m > 0]; inpaint[m > 0] = 255

fixed = im.copy()
# 流苏：左边落在夜空上的两组（右边贴着裙子的那几绺不动）
cut('f', 0, [(551, 340), (597, 343), (604, 357), (596, 372), (588, 390), (570, 392), (551, 378)], (598, 350), 74)
cut('f', 1, [(604, 357), (632, 372), (630, 384), (618, 402), (592, 400), (588, 390), (596, 372)], (618, 364), 74)
# 发尾：脑后被风吹起的几绺
cut('h', 0, [(636, 170), (664, 168), (660, 186), (656, 200), (660, 214), (650, 216), (636, 206)], (662, 192), 42)
m3 = (inpaint > 0)[..., None]
out = np.clip(im * (1 - m3) + fixed * m3, 0, 255).astype(np.uint8)
Image.fromarray(out).save(OUT / 'img/bridge.png', optimize=True)
data['pieces'] = pieces
(OUT / 'js/bridge-data.js').write_text('window.BRIDGE = ' + json.dumps(data) + ';\n')
print('water bands', len(bands), 'pieces', [(p['src'][-6:], p['w'], p['h']) for p in pieces])
# 自查图：补过底色的局部 + 把末梢原样贴回去
chk = Image.fromarray(out).crop((540, 150, 700, 430)).resize((640, 1120), Image.LANCZOS)
chk.save('/tmp/claude-1003/s/297834722946/scratchpad/inpaint.png')
Image.fromarray(np.where(inpaint[..., None] > 0, np.array([255, 0, 255]), im).astype(np.uint8)).crop((540, 150, 700, 430)).resize((640, 1120), Image.NEAREST).save('/tmp/claude-1003/s/297834722946/scratchpad/inmask.png')
