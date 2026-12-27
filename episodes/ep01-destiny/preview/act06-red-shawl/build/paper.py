"""第六幕画笔段落（分镜 03、04、10、11 前半）的画稿：靛蓝墨线 + 有限淡彩，坐标 1920×1080。
画法沿用种子画笔试片的 seed_art.py（原 handdrawn-video/manuscripts/storybook-ep01/draw_seed.py）。
苹果籽照 Lucia 定的：深褐色、斜躺、两边不对称，不画成水滴。
出 js/paper-data.js：每个场景若干「步」，每步是一串 path（d / 填色 / 线色 / 线宽 / 是否虚线），播放器按时间一笔笔画出来。"""
import json, re
import dice_art as A
import seed_art as S

def els(lst):
    out = []
    for s in lst:
        g = lambda k, d=None: (re.search(k + r'="([^"]*)"', s) or [None, d])[1]
        out.append({'d': g(' d'), 'f': g('fill', 'none'), 's': g('stroke', A.INK), 'w': float(g('stroke-width', 6)), 'dash': 1 if 'dasharray' in s else 0})
    return out
def dashed(lst): return [s if 'dasharray' in s else s.replace('/>', ' stroke-dasharray="10 9"/>') for s in lst]
def line(p, q, sw=4, **k): return A.P(A.poly([p, q], close=False, w=1), sw=sw, **k)

def scene_a():                                   # 03 它会长成苹果树 + 04 不是松树，也不是玫瑰
    gy = 720
    st = [('seed', S.seed(300, 600, 80, deg=70))]
    st.append(('young', [S.ground(470, 1830, gy)] + S.sprout(600, gy, 90) + S.tree(800, gy, 190, lobes=[(0, -.2, .22, .2)])))
    st.append(('leafy', S.tree(1030, gy, 300, lobes=[(-.17, -.1, .18, .15), (.17, -.1, .18, .15), (0, -.27, .2, .17)])))
    st.append(('bloom', S.tree(1300, gy, 370, blossoms=[(-.24, -.2), (.06, -.42), (.27, -.02), (-.05, -.16), (.2, -.28), (-.2, -.02)])))
    H = 420; tx, ty = 1610, gy - .48 * H
    st.append(('fruit', S.tree(tx, gy, H)))
    ap = []
    for dx, dy in ((-.3, -.03), (.17, -.25), (-.1, -.33), (.3, -.15)): ap += S.apple(tx + dx * H, ty + dy * H, H * .048, dash=True)
    ap += S.apple(tx + .02 * H, ty - .02 * H, H * .05)
    st.append(('apples', ap))
    st.append(('pine', dashed(S.pine(250, 455, 270)) + [line((284, 536), (262, 492), extra=S.DASH)]))
    st.append(('rose', dashed(S.rose(520, 455, 250)) + [line((346, 540), (432, 494), extra=S.DASH)]))
    st.append(('gold', [A.P(A.smooth([(392, 585), (500, 655), (600, 652), (800, 628), (1030, 590), (1300, 545), (1580, 500)]), stroke=A.GOLD, sw=8)]))
    return st

def scene_b():                                   # 10 向着光，向着水（剖面）
    gy = 500
    base = [S.ground(250, 1670, gy)] + S.tree(900, gy, 360, lobes=[(-.17, -.1, .17, .14), (.14, -.11, .17, .14), (0, -.26, .2, .16)])
    for pts, sw in (([(912, 506), (960, 540), (1010, 556)], 5), ([(900, 506), (904, 560), (922, 600)], 5), ([(888, 506), (850, 536), (812, 548)], 5)):
        base.append(A.P(A.smooth(pts), sw=sw))
    reach = [A.P(A.smooth([(915, 332), (1000, 288), (1072, 252)]), sw=6), S.cloud(1086, 234, 62, 46, n=7),
             A.P(A.smooth([(1076, 250), (1150, 216), (1214, 192)]), sw=5), S.cloud(1228, 178, 50, 36, n=7),
             A.P(A.smooth([(1216, 190), (1280, 166), (1330, 152)]), sw=4), S.cloud(1344, 142, 36, 26, n=6)]
    reach.append(A.P(A.poly([(1392, 152), (1462, 166)], close=False, w=1), stroke=A.GOLD, sw=5, extra=S.DASH))
    water = [A.P(A.blob((420, 778), (180, 0), (0, 40), 1, n=10), fill='#E8C98A', sw=5)]
    water += [A.P(f"M{x} {y}q22 -12 44 0t44 0", stroke=A.GOLD, sw=3) for x, y in ((300, 770), (390, 792), (450, 764))]
    roots = []
    for pts, sw in (([(812, 548), (740, 566), (660, 596), (590, 640)], 5), ([(892, 506), (846, 590), (750, 662), (640, 716), (540, 748)], 8),
                    ([(750, 662), (724, 736), (690, 800)], 4), ([(640, 716), (590, 700), (520, 712)], 4),
                    ([(540, 748), (490, 762), (436, 768)], 5), ([(846, 590), (808, 650), (812, 716)], 4)):
        roots.append(A.P(A.smooth([(x + A.j(3), y + A.j(3)) for x, y in pts]), sw=sw))
    return [('base', base), ('sun', S.sun(1540, 180, 62)), ('reach', reach), ('water', water), ('roots', roots)]

def scene_c():                                   # 11 前半：两颗种子（画在原点，播放器挪位置）
    return [('sA', S.seed(0, 0, 92, deg=70)), ('sB', S.seed(0, 0, 92, deg=66))]

def build(out):
    A.R.seed(11)
    data = {k: {'steps': [[n, els(v)] for n, v in fn()]} for k, fn in (('a', scene_a), ('b', scene_b), ('c', scene_c))}
    out.write_text('/* build/paper.py 生成，别手改 */\nwindow.PAPER = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
