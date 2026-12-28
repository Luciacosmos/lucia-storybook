#!/usr/bin/env python3
"""第一幕第二版（红披肩女子绘本版）：整幕试片的素材。

用法：  python build/build.py          （在 act01-v2/ 里跑）

配音、字幕和时间表完全沿用原版：audio/、js/timeline.js 是指向 ../act01 的链接，这里不重做。
出：img/*.jpg（原画）、img/v1–v3.jpg（书页上悬着的三幅小画，从原画里裁）、js/paper-data.js（画面 11 画笔页的画稿）、font/kai-subset.woff2。
要装：pillow fonttools brotli。
"""
import json, math, re, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
OUT = HERE.parent
EP = OUT.parent.parent
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
import dice_art as A

# 书页上悬着的三幅小画：从哪张原画裁哪一块（左、上、右、下）
VIG = {'v1': ('act01-red-shawl/01.png', (535, 318, 795, 682)),      # 提灯走来的人
       'v2': ('act01-red-shawl/01.png', (1085, 296, 1445, 524)),    # 亮着窗的工作室
       'v3': ('02-bridge-meeting.png', (585, 110, 1065, 505))}       # 桥上的两个人

def els(lst):
    out = []
    for s in lst:
        if isinstance(s, dict): out.append(s); continue
        g = lambda k, d=None: (re.search(k + r'="([^"]*)"', s) or [None, d])[1]
        out.append({'d': g(' d'), 'f': g('fill', 'none'), 's': g('stroke', A.INK), 'w': float(g('stroke-width', 6)), 'dash': 2 if 'data-ghost' in s else (1 if 'dasharray' in s else 0)})
    return out
def T(x, y, s, z=60): return {'t': s, 'x': x, 'y': y, 'z': z}
def circ(cx, cy, r, n=14): return A.blob((cx, cy), (1, 0), (0, 1), r, n=n)
def gear(cx, cy, r0, r1, n, ph=0.0):
    """齿轮的外沿：一条连着的线，n 个齿"""
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n + ph; st = 2 * math.pi / n
        for da, r in ((0.0, r0), (0.22, r0), (0.3, r1), (0.7, r1), (0.78, r0)):
            pts.append((cx + r * math.cos(a + da * st), cy + r * math.sin(a + da * st)))
    return A.poly(pts, close=True, w=0.8)

LABELS = '规律未来'
def scene_g():
    """画面 11：星图圆环 → 长出齿、咬着小齿轮（规律）→ 一串间隔相等的实心点（已经发生的）→ 同样间隔的空心圈（还没发生的，未来）"""
    cx, cy, R = 450, 300, 146
    ring = [A.P(circ(cx, cy, R), sw=6), A.P(circ(cx, cy, 42, n=9), sw=4),
            A.P(A.poly([(cx - R, cy), (cx - 42, cy)], close=False), sw=5), A.P(A.poly([(cx + 42, cy), (cx + R, cy)], close=False), sw=5),
            A.P(A.poly([(cx + 16, cy - R + 4), (cx + 7, cy - 42)], close=False), sw=4), A.P(A.poly([(cx - 7, cy + 42), (cx - 16, cy + R - 4)], close=False), sw=4)]
    for a, c in ((35, A.GOLD), (160, A.INK), (250, A.RED), (305, A.INK)):
        p = (cx + 96 * math.cos(math.radians(a)), cy - 96 * math.sin(math.radians(a)))
        ring.append(A.P(circ(p[0], p[1], 11, n=7), fill=c, stroke=c, sw=3))
    teeth = [A.P(gear(cx, cy, R + 12, R + 40, 18), sw=6)]
    a2 = math.radians(38); d2 = R + 40 + 58; gx, gy = cx + d2 * math.cos(a2), cy + d2 * math.sin(a2)
    g2 = [A.P(gear(gx, gy, 54, 80, 8, ph=0.25), fill=A.WASH, sw=6), A.P(circ(gx, gy, 13, n=7), fill=A.INK, sw=3),
          A.P(A.poly([(gx + 6, gy + 70), (gx + 22, 628), (300, 672)], close=False, w=2.5), sw=4)]
    by = 700
    base = [A.P(A.poly([(250, by), (980, by + 2), (1700, by)], close=False), sw=5)]
    dots = [A.P(circ(300 + 90 * i, by, 17, n=8), fill=A.RED, stroke=A.RED, sw=4) for i in range(8)]
    now = [A.P(f"M1010 {by - 70}L1011 {by + 60}", sw=4, extra='stroke-dasharray="8 10"')]
    hol = [A.P(circ(1100 + 90 * i, by, 19, n=8), sw=3.5, extra='data-ghost="1"') for i in range(7)]
    return [('ring', ring), ('teeth', teeth), ('g2', g2), ('t1', [T(cx - 40, 590, '规律')]), ('base', base), ('dots', dots), ('now', now), ('hol', hol), ('t2', [T(1370, 606, '未来')])]

def main():
    A.R.seed(11)
    data = {'g': {'steps': [[n, els(v)] for n, v in scene_g()]}}
    (OUT / 'js/paper-data.js').write_text('/* build/build.py 生成，别手改 */\nwindow.PAPER = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')

    from PIL import Image
    im = EP / 'images'
    src = {'op': im / '01-starry-book.png'}
    src.update({f'n0{k}': im / f'act01-red-shawl/0{k}.png' for k in range(1, 6)})
    for nm, p in src.items():
        pic = Image.open(p).convert('RGB'); assert pic.size == (1672, 941), (nm, pic.size)
        pic.save(OUT / f'img/{nm}.jpg', quality=90, optimize=True, progressive=True, subsampling=0)
    for nm, (p, box) in VIG.items():
        Image.open(im / p).convert('RGB').crop(box).save(OUT / f'img/{nm}.jpg', quality=90, optimize=True, subsampling=0)

    from fontTools import subset
    tl = (OUT / 'js/timeline.js').read_text(encoding='utf-8')
    page = re.sub(r'<[^>]+>', '', (OUT / 'index.html').read_text(encoding='utf-8'))
    chars = ''.join(sorted(set(tl + page + LABELS + '占星世界观 · 第一集命运真的可以被计算和预测吗？十年后二十年后示意' + '播放暂停重播横屏退出进度 ,.?!，。？、：；“”/0123456789:°≈→·\'')))
    (OUT / 'font').mkdir(exist_ok=True)
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']
    f = subset.load_font(str(FONT), opt)
    ss = subset.Subsetter(opt); ss.populate(text=chars); ss.subset(f)
    subset.save_font(f, str(OUT / 'font/kai-subset.woff2'), opt)
    print('ok')

if __name__ == '__main__':
    main()
