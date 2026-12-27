"""第七幕画笔段落（分镜 03、07、08）的画稿：靛蓝墨线 + 有限淡彩，坐标 1920×1080。
画法沿用前两幕的 dice_art.py、seed_art.py。苹果籽照 Lucia 定的：深褐色、斜躺、两边不对称。
出 js/paper-data.js：每个场景若干「步」，每步是一串 path（d / 填色 / 线色 / 线宽 / 是否虚线）或一个字的标签（t / x / y / z 字号），
播放器按时间一笔笔画出来；标签是淡入的。标签用的都是旁白里的原词。"""
import json, math, re
import dice_art as A
import seed_art as S

def els(lst):
    out = []
    for s in lst:
        if isinstance(s, dict): out.append(s); continue
        g = lambda k, d=None: (re.search(k + r'="([^"]*)"', s) or [None, d])[1]
        out.append({'d': g(' d'), 'f': g('fill', 'none'), 's': g('stroke', A.INK), 'w': float(g('stroke-width', 6)), 'dash': 1 if 'dasharray' in s else 0})
    return out
def T(x, y, s, z=58): return {'t': s, 'x': x, 'y': y, 'z': z}
def line(p, q, sw=5, **k): return A.P(A.poly([p, q], close=False, w=1), sw=sw, **k)
def head(q, a, L=30, sw=6, **k):                # 箭头的两撇：q 尖端，a 来的方向（弧度）
    return [A.P(f"M{A.f(q[0])} {A.f(q[1])}L{A.f(q[0]+L*math.cos(a+da))} {A.f(q[1]+L*math.sin(a+da))}", sw=sw, **k) for da in (2.6, -2.6)]
def orbit(cx, cy, rx, ry, ticks=14, pr=20, at=-.7, tilt=-8):
    """一条带刻痕的椭圆轨道和一颗小行星"""
    pt = lambda a, k=1.0: A.rot((cx + rx*k*math.cos(a), cy + ry*k*math.sin(a)), (cx, cy), tilt)
    n = 28; pts = [pt(2*math.pi*i/n - 2.2) for i in range(n + 1)]
    o = [A.P(A.smooth(pts), sw=5)]
    for i in range(ticks):
        a = 2*math.pi*i/ticks + .2; p, q = pt(a, .93), pt(a, 1.07)
        o.append(A.P(f"M{A.f(p[0])} {A.f(p[1])}L{A.f(q[0])} {A.f(q[1])}", sw=3))
    c = pt(at)
    o.append(A.P(A.blob(c, (1, 0), (0, 1), pr, n=9), fill=A.GOLD, sw=5))
    return o

def scene_r():                                   # 03 我们发现的三件事
    # 左：一颗骰子，下面一排高矮不同的短竖条（掷很多次以后显出来的形状）
    a = A.die(380, 300, 96, deg=-10, faces=(5, 2, 4), sw=6)
    base = 640; hs = (46, 92, 150, 164, 104, 52)
    a.append(line((205, base), (555, base), sw=6))
    for i, h in enumerate(hs):
        x = 240 + i*56
        a.append(A.P(A.poly([(x - 19, base), (x - 19 + A.j(1.5), base - h), (x + 19 + A.j(1.5), base - h + A.j(2)), (x + 19, base)], close=False), fill=A.WASH, sw=5))
    # 中：从同一个点出发的两条线，开头并在一起，越走越分开
    p0 = (745, 470)
    b = [A.P(A.blob(p0, (1, 0), (0, 1), 11, n=8), fill=A.INK, sw=3)]
    b.append(A.P(A.smooth([p0, (850, 466), (940, 452), (1030, 404), (1110, 330), (1175, 250)]), sw=7))
    b.append(A.P(A.smooth([p0, (850, 468), (940, 462), (1030, 500), (1105, 580), (1170, 672)]), stroke=A.RED, sw=7))
    # 右：土里一颗苹果籽，上面一株嫩芽；再往上是一棵树的虚线轮廓，只画了一半
    gx, gy = 1540, 590
    c = [S.ground(1400, 1690, gy)] + S.seed(gx, gy + 44, 24, deg=40, shadow=False) + S.sprout(gx, gy, 96)
    D = 'stroke-dasharray="12 12"'
    half = [A.P(A.smooth([(gx + 4, gy - 110), (gx - 4, gy - 190), (gx + 2, gy - 270)]), sw=4, extra=D),
            A.P(A.smooth([(gx + 2, gy - 270), (gx - 60, gy - 290), (gx - 120, gy - 330), (gx - 138, gy - 400), (gx - 96, gy - 462), (gx - 30, gy - 486), (gx + 30, gy - 480)]), sw=4, extra=D),
            A.P(A.smooth([(gx + 2, gy - 262), (gx - 36, gy - 318), (gx - 70, gy - 356)]), sw=4, extra=D)]
    return [('die', a), ('t1', [T(380, 752, '不确定性')]), ('split', b), ('t2', [T(960, 752, '难以预测')]),
            ('life', c), ('half', half), ('t3', [T(1540, 752, '生命的发展')])]

def scene_w():                                   # 07 前一种（左半）+ 08 后一种（右半）
    ly = 500
    orb = orbit(500, 240, 250, 92)
    ln = [line((230, ly), (770, ly), sw=7)] + head((770, ly), 0, sw=7)
    calc = [A.P(A.poly([(410, 668), (590, 668), (590, 768), (410, 768)]), sw=5), line((500, 660), (500, 528), sw=6)] + head((500, 528), -math.pi/2, L=26)
    ticks = [A.P(f"M{x} {ly - 20}L{x + A.j(1.5):.1f} {ly + 20}", sw=4) for x in range(268, 750, 43)]
    gx, gy = 1330, 320
    spr = [S.ground(1215, 1445, gy)] + S.seed(gx, gy + 42, 24, deg=40, shadow=False) + S.sprout(gx, gy, 100)
    world = S.sun(1690, 170, 46) + S.sky(1700, 330, 170) + S.arrow((1420, 215), (1590, 190), bend=-36) + S.arrow((1590, 300), (1420, 300), bend=30)
    tx, ty = 1400, 772
    grow = S.arrow((1330, 400), (1345, 470), bend=0)
    grow += [S.ground(1210, 1650, ty)] + S.tree(tx, ty, 300, lean=58, shift=34, w=26,
                                               lobes=[(-.14, -.08, .2, .14), (.24, -.14, .21, .15), (.08, -.3, .22, .17), (.5, -.26, .15, .1)])
    return [('orb', orb), ('line', ln), ('tp', [T(246, 596, '过去')]), ('tf', [T(752, 596, '未来')]), ('calc', calc), ('tc', [T(500, 738, '计算', 54)]), ('ticks', ticks),
            ('spr', spr), ('world', world), ('grow', grow), ('tm', [T(1716, 690, '自己的', 54), T(1716, 756, '模样', 54)])]

LABELS = '不确定性难以预测生命的发展过去未来计算自己的模样'

def build(out):
    A.R.seed(17)
    data = {k: {'steps': [[n, els(v)] for n, v in fn()]} for k, fn in (('r', scene_r), ('w', scene_w))}
    out.write_text('/* build/paper.py 生成，别手改 */\nwindow.PAPER = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
