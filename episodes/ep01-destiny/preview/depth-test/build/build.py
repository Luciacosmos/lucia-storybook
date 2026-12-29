#!/usr/bin/env python3
"""立体镜头样片的素材：一张不分层原画 → 深度图（免费小模型 Depth Anything V2 Small，CPU 约 2 秒）+ 几张效果蒙版。

出：img/art.jpg（原画）、img/maps.png（R = 远近，G = 水面，B = 流苏和发尾）。
用法：~/.venvs/storybook/bin/python build/build.py
模型：~/.local/opt/depth-anything/model.onnx（huggingface onnx-community/depth-anything-v2-small，约 99 MB，不进仓库）
"""
from pathlib import Path
import numpy as np, cv2, onnxruntime as ort

OUT = Path(__file__).resolve().parent.parent
SRC = OUT.parent.parent / 'images/02-bridge-meeting.png'
MODEL = Path.home() / '.local/opt/depth-anything/model.onnx'


def depth(im):
    H, W = im.shape[:2]
    h = 518; w = int(round(W / H * h / 14)) * 14
    x = cv2.cvtColor(cv2.resize(im, (w, h), interpolation=cv2.INTER_CUBIC), cv2.COLOR_BGR2RGB).astype(np.float32) / 255
    x = ((x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]).transpose(2, 0, 1)[None].astype(np.float32)
    so = ort.SessionOptions(); so.intra_op_num_threads = 2
    s = ort.InferenceSession(str(MODEL), so, providers=['CPUExecutionProvider'])
    d = s.run(None, {s.get_inputs()[0].name: x})[0].squeeze()
    d = (d - d.min()) / (d.max() - d.min())
    return np.clip(cv2.resize(d, (W, H), interpolation=cv2.INTER_CUBIC), 0, 1)


im = cv2.imread(str(SRC)); H, W = im.shape[:2]
d = depth(im)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

# 远近：近处的边缘往外扩一点（拉伸落在平滑的背景上），再轻轻柔一下
dd = cv2.dilate(d, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
dd = cv2.GaussianBlur(dd, (0, 0), 1.2) ** 0.6   # 拉开远处几层的差别（人和桥约 0.38，山约 0.15，天 0）

# 水面：水线以下、不是近处芒草、不是桥墩石头
water = (yy > 712) & (d < 0.42)
water &= ~((xx < 340) & (yy < 775)) & ~((xx > 1308) & (yy < 775))
water &= cv2.dilate((d > 0.3).astype(np.uint8), np.ones((25, 25), np.uint8)) == 0   # 离芒草远一点，别把草茎带着晃
water = cv2.GaussianBlur(water.astype(np.float32), (0, 0), 5)

# 流苏和发尾：以末梢为中心的柔边团，越靠末梢越大
def blob(cx, cy, rx, ry):
    return np.exp(-(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2))
flut = np.clip(blob(586, 372, 34, 30) + 0.8 * blob(648, 190, 16, 22), 0, 1)

maps = np.dstack([flut, water, dd])  # cv2 是 BGR：B = 流苏，G = 水面，R = 远近
cv2.imwrite(str(OUT / 'img/maps.png'), (np.clip(maps, 0, 1) * 255).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 9])
cv2.imwrite(str(OUT / 'img/art.jpg'), im, [cv2.IMWRITE_JPEG_QUALITY, 93])
print('ok', W, H, 'depth: figure', round(float(d[300, 690]), 2), 'bridge', round(float(d[560, 800]), 2), 'grass', round(float(d[880, 100]), 2), 'sky', round(float(d[100, 300]), 2))
