"""第五幕画笔段落（分镜 03–06）的画稿：靛蓝墨线 + 有限淡彩，坐标 1920×1080。
画法沿用骰子画笔试片的 dice_art.py（原 handdrawn-video/manuscripts/storybook-ep01/draw_dice.py）。
出 js/paper-data.js：每个场景若干「步」，每步是一串 path（d / 填色 / 线色 / 线宽 / 是否虚线），播放器按时间把它们一笔笔画出来。"""
import json, random, re
import dice_art as A

def els(lst):
    out = []
    for s in lst:
        g = lambda k, d=None: (re.search(k + r'="([^"]*)"', s) or [None, d])[1]
        out.append({'d': g(' d'), 'f': g('fill', 'none'), 's': g('stroke', A.INK), 'w': float(g('stroke-width', 6)), 'dash': 1 if 'dasharray' in s else 0})
    return out

def row(x0, pitch, base, face):
    o = [A.P(A.poly([(x0 - 70, base), (x0 + pitch * 5 + 70, base)], close=False, w=2.5), sw=6)]
    for i in range(6): o += A.flat(x0 + pitch * i, base + 22 + face / 2, face, i + 1)
    return o
def bar(x0, pitch, base, i, h, red=False, bw=64):
    cx = x0 + pitch * i
    return [A.P(A.poly([(cx - bw / 2, base), (cx - bw / 2 + A.j(1.5), base - h), (cx + bw / 2 + A.j(1.5), base - h + A.j(2)), (cx + bw / 2, base)], close=False),
                fill=A.RED if red else A.WASH, sw=5)]

def scene_a():                                   # 03 一颗普通的骰子
    x0, p, base = 1050, 135, 600
    st = [('die', A.die(560, 440, 230, faces=(3, 1, 2), shadow=True)), ('row', row(x0, p, base, 84))]
    st += [(f'bar{i}', bar(x0, p, base, i, 260)) for i in range(6)]
    st.append(('eq', [A.gline((x0 - 62, base - 276), (x0 + p * 5 + 62, base - 276), 6)]))
    return st
def scene_b():                                   # 04 悄悄灌了铅
    s, cx, cy = 240, 960, 420
    w, v = A.wire(cx, cy, s)
    lc = (cx + .2 * s, cy + .52 * s)
    lead = [A.P(A.blob((lc[0], lc[1]), (.25 * s, -.03 * s), (.02 * s, .17 * s), 1, n=9), fill=A.LEAD, sw=5)]
    for k in range(4):
        x = lc[0] + (-.12 + .07 * k) * s; y = lc[1] + .05 * s
        lead.append(A.P(f"M{A.f(x)} {A.f(y)}L{A.f(x+.06*s)} {A.f(y-.1*s)}", sw=3))
    c0 = (cx, cy - .05 * s); c1 = (cx + .11 * s, cy + .2 * s)
    cg = [A.P(A.blob(c0, (1, 0), (0, 1), 13), stroke=A.GOLD, sw=4), A.gline(c0, c1, 5), A.gdot(c1, 16)]
    return [('wire', w), ('lead', lead), ('cg', cg)], {'pivot': [cx, cy + .9 * s]}
def scene_c():                                   # 05 仍然在翻滚
    toss = A.arc((230, 720), (900, 720), 520)
    toss += A.die(400, 345, 84, deg=-24, faces=(4, 1, 5), sw=5) + A.die(730, 345, 84, deg=33, faces=(2, 6, 3), sw=5)
    toss += [A.swish(400, 345, 140, 150, 205), A.swish(400, 345, 160, 160, 198), A.swish(730, 345, 140, -30, 25), A.swish(730, 345, 160, -22, 16)]
    x0, p, base = 1140, 120, 640
    hs = [150, 132, 165, 140, 158, 300]
    toss2 = A.die(565, 205, 84, deg=8, faces=(6, 3, 5), sw=5) + [A.swish(565, 205, 140, 60, 115), A.swish(565, 205, 160, 68, 108)]
    st = [('toss', toss), ('toss2', toss2), ('row', row(x0, p, base, 76))]
    st += [(f'bar{i}', bar(x0, p, base, i, h, red=(i == 5), bw=58)) for i, h in enumerate(hs)]
    pts = [(x0 - 66, base - hs[0] - 30)] + [(x0 + p * i, base - h - 26) for i, h in enumerate(hs)] + [(x0 + p * 5 + 62, base - hs[5] - 40)]
    st.append(('contour', [A.P(A.smooth(pts), stroke=A.GOLD, sw=7)]))
    return st
def scene_d():                                   # 06 掷了很多次以后
    x0, p, base, cell = 560, 160, 610, 27
    R = random.Random(20261227)
    probs = [.11, .13, .15, .14, .16, .31]        # 设定的偏重，只是比喻的示意
    n = [0] * 6; throws = []
    for _ in range(150):
        u, i = R.random(), 0
        while u > probs[i] and i < 5: u -= probs[i]; i += 1
        k = n[i]; n[i] += 1
        throws.append([i, x0 + p * i + (k % 4 - 1.5) * cell, base - 12 - cell / 2 - cell * (k // 4)])
    tops = [base - 12 - cell * ((c + 3) // 4) for c in n]
    pts = [(x0 - 80, tops[0] - 10)] + [(x0 + p * i, t - 30) for i, t in enumerate(tops)] + [(x0 + p * 5 + 80, tops[5] - 44)]
    mag = [A.P(A.blob((0, 0), (1, 0), (0, 1), 78, n=14), fill='#F6EFDD', sw=7), A.P(A.blob((0, 0), (1, 0), (0, 1), 62, n=14), stroke=A.GOLD, sw=3),
           A.P(A.poly([(56, 56), (132, 132)], close=False, w=1), sw=13)]
    return [('row', row(x0, p, base, 84)), ('contour', [A.P(A.smooth(pts), stroke=A.GOLD, sw=7)]), ('mag', mag)], \
        {'throws': throws, 'counts': n, 'cell': cell, 'magTo': [x0 + p * 5, tops[5] + 70]}

def build(out):
    A.R.seed(7)
    b, bx = scene_b(); d, dx = scene_d()
    data = {'a': {'steps': [[k, els(v)] for k, v in scene_a()]}, 'b': dict(steps=[[k, els(v)] for k, v in b], **bx),
            'c': {'steps': [[k, els(v)] for k, v in scene_c()]}, 'd': dict(steps=[[k, els(v)] for k, v in d], **dx)}
    out.write_text('/* build/paper.py 生成，别手改 */\nwindow.PAPER = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    return dx['counts']
