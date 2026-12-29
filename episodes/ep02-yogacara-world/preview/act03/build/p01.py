# -*- coding: utf-8 -*-
"""第三幕 P01：书中插画「苹果的测量与切割」。程序画，出 ../p01/p01.svg（带三组标线）和 p01-clean.svg（不带）。
  python3 build/p01.py
一页竖长的书页，1672 × 1640（原画像素的宽度，比一屏高）：
  上半（y 0–941，一屏）  同一颗苹果的正面、侧面，旁边一把曲脚卡钳；三组标线 #m-height / #m-width / #m-depth
  左下                  纵切的两半，籽室相对，中间一道纸白（#halves）
  右下                  其中半颗切成的小块，越往右下越小（#pieces）
分镜里的取景见 VIEWS（画面 03、04、05、13），做整幕时镜头就按这几个框走。
墨线 / 淡彩 / 标线各在自己的组里，做动画时可以一组一组地显出来。"""
import os, math, json
W, H = 1672, 1640
PAPER, INK, RED, GOLD, FLESH, SEED = '#EDE2C8', '#1E2A45', '#A8452F', '#B07A1E', '#F7F0DE', '#7A4A2B'
VIEWS = {'03': (0, 0, 1672, 941), '04': (0, 890, 1240, 697.5), '05': (432, 890, 1240, 697.5), '13': (180, 985, 760, 427.5)}

# ---- 苹果的轮廓（单位坐标：宽 -1…1，高约 -1…1，y 向下；蒂窝在 (0,-0.70)，萼洼在 (0,0.86)）----
R = [((0.16, -0.96), (0.60, -1.02), (0.85, -0.68)), ((1.07, -0.38), (1.03, 0.24), (0.78, 0.62)),
     ((0.60, 0.90), (0.30, 1.00), (0.13, 0.90)), ((0.08, 0.87), (0.03, 0.86), (0, 0.86))]
def outline(wl=1.0, wr=1.0):
    segs = [[(x * wr, y) for x, y in s] for s in R]
    pts = [(0, -0.70)] + [p for s in R for p in s]          # 右半所有点（含起点）
    left = [(-x * wl, y) for x, y in reversed(pts)]          # 左半：倒着走回蒂窝
    segs += [left[i:i + 3] for i in range(1, len(left), 3)]
    return (0, -0.70), segs
class T:
    """把单位坐标放到页面上：中心、半宽、半高、转角（度）。"""
    def __init__(s, cx, cy, sx, sy=None, rot=0): s.cx, s.cy, s.sx, s.sy, s.r = cx, cy, sx, sy or sx, math.radians(rot)
    def p(s, x, y):
        x, y = x * s.sx, y * s.sy; c, n = math.cos(s.r), math.sin(s.r)
        return f'{s.cx + x * c - y * n:.1f},{s.cy + x * n + y * c:.1f}'
    def d(s, start, segs, close=True):
        return 'M' + s.p(*start) + ''.join(' C' + ' '.join(s.p(*q) for q in g) for g in segs) + ('Z' if close else '')
    def path(s, spec):
        """spec：'M x,y C x,y x,y x,y … Z'（单位坐标）→ 页面坐标的 d"""
        out = []
        for tok in spec.split():
            out.append(s.p(*map(float, tok.split(','))) if ',' in tok else tok)
        return ' '.join(out)
ink, wash, marks = [], [], []
def I(d, w=3.2, o=1, fill='none'): ink.append(f'<path d="{d}" fill="{fill}" stroke="{INK}" stroke-width="{w}" stroke-opacity="{o}" stroke-linecap="round" stroke-linejoin="round"/>')
def Wsh(d, fill, o): wash.append(f'<path d="{d}" fill="{fill}" fill-opacity="{o}"/>')

def apple(t, wl=1.0, wr=1.0, blush='M -0.72,-0.5 C -0.2,-0.85 0.25,-0.55 0.2,0.1 C 0.15,0.6 -0.4,0.8 -0.7,0.5 C -0.95,0.2 -0.95,-0.25 -0.72,-0.5 Z', leaf=True, side=False):
    st, sg = outline(wl, wr); d = t.d(st, sg)
    Wsh(d, RED, 0.20); wash.append(f'<path d="{t.path(blush)}" fill="{RED}" fill-opacity=".30" filter="url(#wsoft)" clip-path="none"/>')
    I(d, 3.6)
    I(t.path('M -0.30,-0.74 C -0.14,-0.60 0.14,-0.60 0.30,-0.74'), 2.2, .8)            # 蒂窝的边
    I(t.path('M 0,-0.66 C 0.01,-0.86 0.05,-1.04 0.12,-1.20'), 5.5)                      # 果柄
    I(t.path('M -0.07,0.80 C -0.03,0.76 0.03,0.76 0.07,0.80'), 2, .7)                   # 萼洼
    for k, (a, b) in enumerate([(0.90, .55), (0.82, .45), (0.74, .35)]):                # 暗面的排线（木刻味道）
        g = [(x * a * wr, y * (0.86 if k else 0.9) + 0.03) for x, y in ((0.85, -0.68),) + R[1]]
        I('M' + t.p(*g[0]) + ' C' + ' '.join(t.p(*q) for q in g[1:]), 1.6, b)
    I(t.path('M -0.55,-0.30 C -0.62,-0.05 -0.60,0.20 -0.50,0.40'), 1.4, .35)            # 亮面一笔
    if leaf and not side:
        l = 'M 0.10,-1.02 C 0.30,-1.34 0.72,-1.38 0.98,-1.14 C 0.74,-0.92 0.34,-0.90 0.10,-1.02 Z'
        Wsh(t.path(l), '#AFBF94', .45); I(t.path(l), 2.6); I(t.path('M 0.10,-1.02 C 0.40,-1.12 0.70,-1.16 0.98,-1.14'), 1.4, .7)
    if leaf and side:   # 侧面看，叶子朝着我们，缩成窄窄一片
        l = 'M 0.09,-1.04 C 0.02,-1.22 0.10,-1.40 0.26,-1.46 C 0.34,-1.30 0.26,-1.12 0.09,-1.04 Z'
        Wsh(t.path(l), '#AFBF94', .45); I(t.path(l), 2.6); I(t.path('M 0.09,-1.04 C 0.14,-1.20 0.20,-1.34 0.26,-1.46'), 1.4, .7)

def half(t, seeds=2, mirror=1):
    """切开的半颗，切面朝着我们：浅色果肉、一圈果皮、果心线、籽室和籽。"""
    st, sg = outline(); d = t.d(st, sg)
    Wsh(d, FLESH, 1); I(d, 3.4)
    ins = T(t.cx, t.cy, t.sx * 0.93, t.sy * 0.94, math.degrees(t.r))
    ink.append(f'<path d="{ins.d(st, sg)}" fill="none" stroke="{RED}" stroke-width="7" stroke-opacity=".55"/>')   # 果皮
    I(t.path('M 0,-0.66 C 0.01,-0.86 0.04,-1.00 0.09,-1.12'), 5.2)
    I(t.path('M 0,-0.66 C -0.02,-0.50 0.02,-0.36 0,-0.26'), 1.5, .55); I(t.path('M 0,0.44 C 0.02,0.58 -0.02,0.72 0,0.84'), 1.5, .55)   # 果心线
    core = 'M 0,-0.28 C 0.36,-0.20 0.38,0.30 0,0.44 C -0.38,0.30 -0.36,-0.20 0,-0.28 Z'
    Wsh(t.path(core), GOLD, .16); I(t.path(core), 1.9, .8)
    for sx_, lobe in ((1, 'M 0.03,-0.14 C 0.24,-0.08 0.25,0.22 0.03,0.32 C 0.10,0.16 0.10,0.00 0.03,-0.14 Z'), (-1, 'M -0.03,-0.14 C -0.24,-0.08 -0.25,0.22 -0.03,0.32 C -0.10,0.16 -0.10,0.00 -0.03,-0.14 Z')):
        Wsh(t.path(lobe), PAPER, .9); I(t.path(lobe), 1.5, .75)                         # 籽室
    def seed(x, y, a):
        s = T(*map(float, t.p(x, y).split(',')), t.sx * 0.20, t.sy * 0.20, math.degrees(t.r) + a)
        dd = s.path('M 0.05,-0.56 C 0.40,-0.20 0.34,0.44 0.02,0.52 C -0.30,0.46 -0.26,-0.14 0.05,-0.56 Z')
        ink.append(f'<path d="{dd}" fill="{SEED}" stroke="{INK}" stroke-width="1.6"/>')
    seed(0.135 * mirror, 0.10, 12 * mirror)
    if seeds > 1: seed(-0.135 * mirror, 0.09, -14 * mirror)
    for a in (-0.5, 0.0, 0.5):                                                          # 果肉上几笔淡淡的纹
        I(t.path(f'M {0.55 + a * 0.1:.2f},{-0.3 + a * 0.5:.2f} C {0.62:.2f},{-0.1 + a * 0.5:.2f} {0.60:.2f},{0.1 + a * 0.5:.2f} {0.52:.2f},{0.25 + a * 0.5:.2f}'), 1.1, .22)

def shadow(t, x, y, rx, ry):
    cx, cy = map(float, t.p(x, y).split(','))
    wash.append(f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx * t.sx:.1f}" ry="{ry * t.sx:.1f}" fill="{INK}" fill-opacity=".17" filter="url(#soft)"/>')
def wedge(cx, cy, s, rot=0):
    """一瓣：上面是切面，外沿一道果皮，底下有投影。"""
    t = T(cx, cy, s, s, rot); flat = T(cx, cy, s, s, 0)
    shadow(flat, 0.10, 0.36, 1.0, 0.17)
    skin = 'M -1,0.05 C -0.78,-0.80 0.78,-0.80 1,0.05 C 0.74,-0.60 -0.74,-0.60 -1,0.05 Z'
    face = 'M -1,0.05 C -0.74,-0.60 0.74,-0.60 1,0.05 C 0.62,0.24 0.26,0.12 0,0.15 C -0.26,0.12 -0.62,0.24 -1,0.05 Z'
    Wsh(t.path(face), FLESH, 1); Wsh(t.path(skin), RED, .62)
    I(t.path(face), 2.8); I(t.path(skin), 2.4)
    I(t.path('M -0.30,0.10 C -0.14,-0.06 0.14,-0.06 0.30,0.10'), 1.5, .6)               # 挖掉果心留下的弧
    I(t.path('M -0.60,-0.12 C -0.30,-0.34 0.30,-0.34 0.60,-0.12'), 1.1, .25)
def chunk(cx, cy, s, rot=0, tri=False):
    """一小块：三个看得见的面（上面和前面是切面，侧面带果皮），底下有投影。"""
    t = T(cx, cy, s, s, rot); flat = T(cx, cy, s, s, 0)
    shadow(flat, 0.30, 0.66, 0.85, 0.16)
    if tri:
        a, b, c_ = 'M -0.55,0.50 L 0.05,-0.55 L 0.20,0.62 Z', 'M 0.05,-0.55 L 0.72,0.30 L 0.20,0.62 Z', None
    else:
        a = 'M -0.55,-0.22 L 0.18,-0.50 L 0.78,-0.16 L 0.05,0.14 Z'
        b = 'M 0.05,0.14 L 0.78,-0.16 L 0.78,0.34 L 0.05,0.64 Z'
        c_ = 'M -0.55,-0.22 L 0.05,0.14 L 0.05,0.64 L -0.55,0.28 Z'
    Wsh(t.path(a), FLESH, 1)
    if c_: Wsh(t.path(c_), FLESH, 1); Wsh(t.path(c_), GOLD, .12)
    Wsh(t.path(b), FLESH, 1); Wsh(t.path(b), RED, .58)
    for q in (a, b, c_):
        if q: I(t.path(q), 2.5)

def caliper(cx, cy, s, rot, gap):
    """曲脚卡钳：两条弯腿在顶上铆在一起，脚尖朝里收，示意用，张口没有照苹果的宽度画。"""
    t = T(cx, cy, s, s, rot); g = gap / s / 2
    for m in (1, -1):
        leg = f'M 0,0 C {m * (g + 0.42):.3f},0.25 {m * (g + 0.50):.3f},1.30 {m * g:.3f},1.80'
        d = t.path(leg)
        ink.append(f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="15" stroke-linecap="round"/>')
        ink.append(f'<path d="{d}" fill="none" stroke="#CFC6B4" stroke-width="9.5" stroke-linecap="round"/>')
        ink.append(f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="1.2" stroke-opacity=".35" stroke-dasharray="14 9"/>')
    x, y = map(float, t.p(0, 0).split(','))
    ink.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="15" fill="#CFC6B4" stroke="{INK}" stroke-width="3"/><circle cx="{x:.1f}" cy="{y:.1f}" r="4.5" fill="{INK}"/>')
    shadow(T(cx, cy, s, s, 0), -0.05, 1.92, 0.80, 0.07)

def mark(i, x1, y1, x2, y2, cap=16):
    """一组标线：一条线 + 两头的短横，不写数字。pathLength=1，做动画时可以从一头画到另一头。"""
    if x1 == x2: caps = f'M{x1 - cap},{y1} H{x1 + cap} M{x2 - cap},{y2} H{x2 + cap}'
    else: caps = f'M{x1},{y1 - cap} V{y1 + cap} M{x2},{y2 - cap} V{y2 + cap}'
    marks.append(f'<g id="{i}" fill="none" stroke="{GOLD}" stroke-width="4.5" stroke-linecap="round"><path pathLength="1" d="M{x1},{y1} L{x2},{y2}"/><path d="{caps}"/></g>')

# ---- 上半页：正面、侧面、卡钳 ----
FX, FY, FW, FH = 470, 420, 168, 172        # 正面：中心、半宽、半高
SX, SY, SW = 960, 420, 150                 # 侧面：窄一点（进深 ≠ 横宽）
apple(T(FX, FY, FW, FH))
apple(T(SX, SY, SW, FH), wl=0.96, wr=1.0, side=True, blush='M -0.80,-0.35 C -0.52,-0.58 -0.42,-0.10 -0.50,0.30 C -0.58,0.52 -0.76,0.48 -0.84,0.20 Z')
caliper(1390, 200, 200, 9, 200)
top, bot = FY - 0.74 * FH, FY + 0.90 * FH   # 果肩最高处到果底
mark('m-height', FX - FW * 1.04 - 62, round(FY - 0.985 * FH), FX - FW * 1.04 - 62, round(FY + 0.955 * FH))
mark('m-width', round(FX - FW * 1.04), FY + FH + 62, round(FX + FW * 1.04), FY + FH + 62)
mark('m-depth', round(SX - SW * 1.0), SY + FH + 62, round(SX + SW * 1.04), SY + FH + 62)
# ---- 左下：两半 ----
n0 = len(ink), len(wash)
half(T(378, 1205, 158, 162, -5), seeds=2, mirror=1); half(T(742, 1205, 158, 162, 5), seeds=1, mirror=-1)
for cx_ in (378, 742): shadow(T(cx_, 1205, 158, 158, 0), 0.06, 1.02, 0.80, 0.07)
# ---- 右下：小块，越往右下越小 ----
n1 = len(ink), len(wash)
wedge(1075, 1090, 118, -8); wedge(1335, 1150, 92, 10); wedge(1130, 1290, 80, 16)
chunk(1500, 1085, 62, -6); chunk(1340, 1320, 52, 8); chunk(1500, 1255, 44, 0, tri=True)
chunk(1455, 1385, 36, -10); chunk(1565, 1375, 27, 6, tri=True); chunk(1590, 1450, 19, 0)

def grp(items, a, b, i): return f'<g id="{i}">' + ''.join(items[a:b]) + '</g>'
def svg(with_marks):
    body = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">
<defs>
<filter id="fiber" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.42" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .42  0 0 0 0 .33  0 0 0 0 .20  0 0 0 .55 -.22"/></filter>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .28  0 0 0 0 .18  0 0 0 .5 -.2"/></filter>
<filter id="hand" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="11" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="wsoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="13"/></filter>
<filter id="soft" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="5"/></filter>
<radialGradient id="edge" cx="50%" cy="50%" r="75%"><stop offset=".6" stop-color="#6b5330" stop-opacity="0"/><stop offset="1" stop-color="#6b5330" stop-opacity=".22"/></radialGradient>
</defs>
<rect width="{W}" height="{H}" fill="{PAPER}"/><rect width="{W}" height="{H}" filter="url(#fiber)" opacity=".5"/><rect width="{W}" height="{H}" filter="url(#grain)" opacity=".55"/><rect width="{W}" height="{H}" fill="url(#edge)"/>
<g filter="url(#hand)">
<g id="wash">{grp(wash, 0, n0[1], 'wash-top')}{grp(wash, n0[1], n1[1], 'wash-halves')}{grp(wash, n1[1], None, 'wash-pieces')}</g>
<g id="ink">{grp(ink, 0, n0[0], 'top')}{grp(ink, n0[0], n1[0], 'halves')}{grp(ink, n1[0], None, 'pieces')}</g>
</g>
'''
    if with_marks: body += '<g id="marks">' + ''.join(marks) + '</g>\n'
    return body + '</svg>\n'
'''注：#wash 在 #ink 底下，所以每一样东西的淡彩都被自己的墨线压住；小块互相不重叠，不会串色。'''
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'p01')
open(os.path.join(OUT, 'p01.svg'), 'w', encoding='utf-8').write(svg(True))
open(os.path.join(OUT, 'p01-clean.svg'), 'w', encoding='utf-8').write(svg(False))
json.dump({'size': [W, H], 'views': VIEWS}, open(os.path.join(OUT, 'views.json'), 'w'), indent=1)
print('p01.svg', W, H, '墨线', len(ink), '淡彩', len(wash))
