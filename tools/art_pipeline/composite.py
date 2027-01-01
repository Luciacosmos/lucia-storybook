"""局部修改：定区域 → 从母图取一块 → 送接口重画 → 按原坐标贴回，只在允许的区域里做软边。

接口带蒙版并不保证蒙版外不变（它会把整块重新生成），所以「区域外逐像素不变」由这里的程序合成保证，
并且每次都实测一遍：区域外有任何一个像素不同就判不通过。
区域的写法（可以写一个，也可以写成列表取并集）：
  {rect: [x0, y0, x1, y1]}        左上含、右下不含
  {polygon: [[x, y], ...]}
  {mask: 相对路径}                 和母图同尺寸的灰度图，白 = 可以改
"""
import math
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

MIN_PIXELS, MAX_EDGE = 655_360, 3840        # 接口对自定义尺寸的要求（2027-01-01 核对官方文档）：边长 16 的倍数、≤3840、总像素 ≥655,360、长宽比 1:3–3:1


def region_mask(size, region, root=None):
    m = Image.new('L', size, 0)
    d = ImageDraw.Draw(m)
    for r in (region if isinstance(region, list) else [region]):
        if 'rect' in r:
            x0, y0, x1, y1 = r['rect']; d.rectangle([x0, y0, x1 - 1, y1 - 1], fill=255)
        elif 'polygon' in r:
            d.polygon([tuple(p) for p in r['polygon']], fill=255)
        elif 'mask' in r:
            p = Path(r['mask']) if root is None else Path(root) / r['mask']
            mm = Image.open(p).convert('L')
            if mm.size != size:
                raise ValueError(f'蒙版 {p.name} 尺寸 {mm.size} 和母图 {size} 不一样')
            m = ImageChops.lighter(m, mm.point(lambda v: 255 if v >= 128 else 0))
            d = ImageDraw.Draw(m)
        else:
            raise ValueError(f'看不懂的区域写法：{r}')
    if m.getbbox() is None:
        raise ValueError('允许修改的区域是空的')
    return m


def _up16(v):
    return int(math.ceil(v / 16) * 16)


def plan_crop(size, mask, pad=96, work_long=1024):
    """定出要送接口的那一块：蒙版包围盒四周留 pad 像素的上下文，边长凑成 16 的倍数；太小就整数倍放大。
    取块可以略超出母图（超出的部分补边，贴回时丢掉）。返回 dict(box=[x0,y0,w,h], k, api_size)。"""
    W, H = size
    x0, y0, x1, y1 = mask.getbbox()
    cw, ch = _up16(x1 - x0 + 2 * pad), _up16(y1 - y0 + 2 * pad)
    cw, ch = max(cw, _up16(ch / 3)), max(ch, _up16(cw / 3))          # 长宽比不超过 3:1
    k = 1
    while k < 4 and (cw * ch * k * k < MIN_PIXELS or max(cw, ch) * k < work_long):
        k += 1
    while cw * ch * k * k < MIN_PIXELS:                               # 放大 4 倍还不够就把块取大
        cw, ch = cw + 16, ch + 16
    while max(cw, ch) * k > MAX_EDGE:
        k -= 1
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    bx, by = round(cx - cw / 2), round(cy - ch / 2)
    if cw <= W: bx = min(max(bx, 0), W - cw)
    if ch <= H: by = min(max(by, 0), H - ch)
    return {'box': [bx, by, cw, ch], 'k': k, 'api_size': [cw * k, ch * k], 'bbox': [x0, y0, x1, y1]}


def extract(base, mask, plan):
    """取出那一块（超出母图处用边缘像素补），按 k 放大；蒙版做成接口要的格式：透明 = 可以改。"""
    bx, by, cw, ch = plan['box']
    a = np.asarray(base.convert('RGB'))
    H, W = a.shape[:2]
    ys = np.clip(np.arange(by, by + ch), 0, H - 1); xs = np.clip(np.arange(bx, bx + cw), 0, W - 1)
    crop = Image.fromarray(a[np.ix_(ys, xs)])
    mm = np.zeros((ch, cw), np.uint8)
    sx0, sy0, sx1, sy1 = max(bx, 0), max(by, 0), min(bx + cw, W), min(by + ch, H)
    mm[sy0 - by:sy1 - by, sx0 - bx:sx1 - bx] = np.asarray(mask)[sy0:sy1, sx0:sx1]
    m = Image.fromarray(mm)
    api = tuple(plan['api_size'])
    if api != (cw, ch):
        crop = crop.resize(api, Image.LANCZOS); m = m.resize(api, Image.NEAREST)
    rgba = crop.convert('RGBA'); rgba.putalpha(m.point(lambda v: 0 if v else 255))
    return crop, rgba


def soft_alpha(mask, feather):
    """软边只往区域里面收：先把区域缩进 feather，再模糊，最后和硬边取较小值。区域外恒为 0。"""
    if feather <= 0:
        return mask.copy()
    inner = mask.filter(ImageFilter.MinFilter(2 * int(feather) + 1))
    return ImageChops.darker(inner.filter(ImageFilter.GaussianBlur(feather)), mask)


def composite(base, result, mask, plan, feather=6):
    """把接口返回的那一块贴回母图原坐标。返回 (合成图, 实测数字)。区域外的像素直接取母图。"""
    bx, by, cw, ch = plan['box']
    base = base.convert('RGB'); result = result.convert('RGB')
    if result.size != (cw, ch):
        result = result.resize((cw, ch), Image.LANCZOS)
    b = np.asarray(base).astype(np.float32)
    H, W = b.shape[:2]
    new = b.copy()
    sx0, sy0, sx1, sy1 = max(bx, 0), max(by, 0), min(bx + cw, W), min(by + ch, H)
    new[sy0:sy1, sx0:sx1] = np.asarray(result).astype(np.float32)[sy0 - by:sy1 - by, sx0 - bx:sx1 - bx]
    hard = np.asarray(mask) > 0
    a = (np.asarray(soft_alpha(mask, feather)).astype(np.float32) / 255.0)[..., None]
    out = np.rint(b * (1 - a) + new * a).astype(np.uint8)
    out[~hard] = np.asarray(base)[~hard]                 # 保险：区域外强制等于母图
    out_im = Image.fromarray(out)
    return out_im, measure(base, out_im, mask)


def measure(before, after, mask):
    """实测：区域外不同的像素数（必须为 0）、实际变化的包围盒和像素数。"""
    a, b = np.asarray(before.convert('RGB')).astype(np.int16), np.asarray(after.convert('RGB')).astype(np.int16)
    if a.shape != b.shape:
        return {'ok': False, 'problems': [f'两幅尺寸不同 {before.size} / {after.size}'], 'outside_diff_pixels': None}
    d = np.abs(a - b).max(axis=2)
    hard = np.asarray(mask) > 0
    outside = int(((d > 0) & ~hard).sum())
    ys, xs = np.nonzero(d > 0)
    box = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1] if len(xs) else None
    r = {'outside_diff_pixels': outside, 'changed_pixels': int((d > 0).sum()), 'changed_bbox': box,
         'region_pixels': int(hard.sum()), 'region_bbox': list(mask.getbbox()), 'max_diff': int(d.max()),
         'problems': []}
    if outside:
        r['problems'].append(f'允许修改的区域之外有 {outside} 个像素变了（应为 0）')
    if not len(xs):
        r['problems'].append('区域里什么都没变')
    r['ok'] = not r['problems']
    return r


def acceptance(before, after, mask, outdir, stem, zoom_pad=40):
    """验收材料：蒙版、像素差异图（放大 8 倍亮度）、修改区域前后放大对照。返回文件名表。"""
    outdir = Path(outdir); outdir.mkdir(parents=True, exist_ok=True)
    before, after = before.convert('RGB'), after.convert('RGB')
    d = ImageChops.difference(before, after).convert('L').point(lambda v: min(255, v * 8))
    edge = mask.filter(ImageFilter.FIND_EDGES).point(lambda v: 255 if v else 0)
    diff = Image.merge('RGB', (ImageChops.lighter(d, edge), d, d))      # 红线 = 允许修改的边界
    x0, y0, x1, y1 = mask.getbbox()
    box = (max(0, x0 - zoom_pad), max(0, y0 - zoom_pad), min(before.width, x1 + zoom_pad), min(before.height, y1 + zoom_pad))
    ca, cb = before.crop(box), after.crop(box)
    z = max(1, min(3, 1400 // max(1, ca.width * 2)))
    if z > 1:
        ca, cb = [c.resize((c.width * z, c.height * z), Image.LANCZOS) for c in (ca, cb)]
    pair = Image.new('RGB', (ca.width * 2 + 12, ca.height), 'white'); pair.paste(ca, (0, 0)); pair.paste(cb, (ca.width + 12, 0))
    files = {'mask': f'{stem}.mask.png', 'diff': f'{stem}.diff.png', 'zoom': f'{stem}.zoom.jpg'}
    mask.save(outdir / files['mask']); diff.save(outdir / files['diff']); pair.save(outdir / files['zoom'], quality=90)
    return files
