"""画第六幕「一颗苹果种子的命运」八页的 SVG：python draw_seed.py 输出文件夹 → s1.svg … s8.svg"""
import math, sys
from pathlib import Path
from dice_art import P, poly, blob, smooth, svg, rot, j, f, INK, GOLD, RED, WASH, CREAM
UMBER, LEAF = "#A67C52", "#AFBF94"
DASH = 'stroke-dasharray="14 12"'
def closed(pts): return smooth(pts + [pts[0]]) + "Z"
def tr(pts, cx, cy, s=1, deg=0): return [rot((cx + x*s, cy + y*s), (cx, cy), deg) for x, y in pts]
SEEDC, GREEN = "#7A4A2B", "#BCC6AE"
def seed(cx, cy, s, deg=None, fill=SEEDC, sw=6, shadow=True):
    """苹果籽：深褐色、一头尖一头圆、两边不对称、略扁，斜躺着，中间一道棱。"""
    brown = fill == SEEDC
    if deg is None: deg = 34 if brown else 0
    u = [(0, -1), (.26, -.6), (.6, -.05), (.66, .44), (.4, .86), (.03, 1), (-.34, .87), (-.54, .47), (-.47, -.05), (-.18, -.6)]
    o = []
    if brown and shadow: o.append(P(blob((cx + s*.1, cy + s*.82), (s*.95, 0), (0, s*.13), 1, n=9), fill=GREEN, stroke=GREEN, sw=2))
    o.append(P(closed(tr(u, cx, cy, s, deg)), fill=fill, sw=sw))
    if brown:
        o.append(P(smooth(tr([(.3, -.2), (.42, .2), (.36, .6)], cx, cy, s, deg)), sw=max(3, s*.03)))
        o.append(P(smooth(tr([(-.24, -.2), (-.34, .14), (-.28, .46)], cx, cy, s, deg)), stroke=CREAM, sw=max(3, s*.045)))
    return o
def cloud(cx, cy, rx, ry, n=9, fill=LEAF, sw=5, extra="", ph=0.3):
    pts = [(cx + rx*math.cos(ph + 2*math.pi*k/n) + j(3), cy + ry*math.sin(ph + 2*math.pi*k/n) + j(3)) for k in range(n)]
    d = f"M{f(pts[0][0])} {f(pts[0][1])}"
    for k in range(n):
        a, b = pts[k], pts[(k+1) % n]; mx, my = (a[0]+b[0])/2, (a[1]+b[1])/2
        d += f"Q{f(cx + (mx-cx)*1.42)} {f(cy + (my-cy)*1.42)} {f(b[0])} {f(b[1])}"
    return P(d + "Z", fill=fill, sw=sw, extra=extra)
def trunk(x, gy, h, w, lean=0, fill=UMBER, extra="", sw=6):
    tx, ty = x + lean, gy - h; tw = w*.5
    d = (f"M{f(x-w*.75)} {f(gy)}Q{f(x-w*.3+lean*.25)} {f(gy-h*.45)} {f(tx-tw/2)} {f(ty)}L{f(tx+tw/2)} {f(ty)}"
         f"Q{f(x+w*.3+lean*.25)} {f(gy-h*.45)} {f(x+w*.75)} {f(gy)}Z")
    return P(d, fill=fill, sw=sw, extra=extra)
def apple(cx, cy, r, dash=False):
    o = [P(blob((cx, cy), (1, 0), (0, 1), r, n=8), fill="none" if dash else RED, sw=4, extra=DASH.replace("14 12", "8 8") if dash else "")]
    o.append(P(f"M{f(cx)} {f(cy-r*.8)}Q{f(cx+r*.1)} {f(cy-r*1.3)} {f(cx+r*.35)} {f(cy-r*1.5)}", sw=3, extra='stroke-dasharray="8 8"' if dash else ""))
    return o
def blossom(cx, cy, r):
    o = [P(blob((cx + .62*r*math.cos(a), cy + .62*r*math.sin(a)), (1, 0), (0, 1), r*.46, n=7), fill=CREAM, sw=3) for a in [2*math.pi*k/5 - 1.57 for k in range(5)]]
    o.append(P(blob((cx, cy), (1, 0), (0, 1), r*.24, n=6), fill=GOLD, stroke=GOLD, sw=2))
    return o
def leaf(cx, cy, L, deg, fill=LEAF, dash=False, wide=.34, sw=4):
    u = [(0, 0), (.28, -wide), (.68, -wide*.85), (1, 0), (.68, wide*.85), (.28, wide)]
    ex = 'stroke-dasharray="10 9"' if dash else ""
    return [P(closed(tr(u, cx, cy, L, deg)), fill="none" if dash else fill, sw=sw, extra=ex),
            P(poly(tr([(.05, 0), (.85, 0)], cx, cy, L, deg), close=False, w=1), sw=3, extra=ex)]
LOBES = [(-.2, -.1, .19, .15), (.2, -.1, .19, .15), (0, -.29, .23, .19), (0, -.08, .2, .14)]
def tree(x, gy, H, lean=0, lobes=LOBES, apples=(), blossoms=(), w=None, shift=0):
    th = .48*H; w = w or H*.085; tx, ty = x + lean, gy - th; o = [trunk(x, gy, th + H*.06, w, lean)]
    for dx, dy, rx, ry in lobes: o.append(cloud(tx + shift + dx*H, ty + dy*H, rx*H, ry*H))
    for dx, dy in blossoms: o += blossom(tx + shift + dx*H, ty + dy*H, H*.045)
    for dx, dy in apples: o += apple(tx + shift + dx*H, ty + dy*H, H*.04)
    return o
def ground(x0, x1, y, sw=6):
    n = max(2, int((x1-x0)/160)); return P(poly([(x0 + (x1-x0)*k/n, y + (j(3) if 0 < k < n else 0)) for k in range(n+1)], close=False, w=2), sw=sw)
def sun(cx, cy, r):
    o = [P(blob((cx, cy), (1, 0), (0, 1), r, n=10), fill=GOLD, sw=4)]
    for k in range(10):
        a = 2*math.pi*k/10 + .2
        o.append(P(f"M{f(cx+1.3*r*math.cos(a))} {f(cy+1.3*r*math.sin(a))}L{f(cx+1.75*r*math.cos(a))} {f(cy+1.75*r*math.sin(a))}", stroke=GOLD, sw=5))
    return o
def sky(cx, cy, w, kind="rain"):
    o = [cloud(cx, cy, w*.5, w*.2, n=8, fill=WASH)]
    for k in range(6):
        x = cx - w*.38 + w*.15*k; y = cy + w*.34 + (k % 2)*w*.14
        if kind == "rain": o.append(P(f"M{f(x+10)} {f(y)}L{f(x-6)} {f(y+w*.16)}", sw=4))
        else:
            for a in (0, 60, 120):
                c, s = math.cos(math.radians(a))*w*.05, math.sin(math.radians(a))*w*.05
                o.append(P(f"M{f(x-c)} {f(y+18-s)}L{f(x+c)} {f(y+18+s)}", sw=3))
    return o
def wind(x, y, L, sw=4):
    return P(f"M{f(x)} {f(y)}C{f(x+L*.3)} {f(y-L*.12)} {f(x+L*.6)} {f(y+L*.1)} {f(x+L*.85)} {f(y-L*.02)}"
             f"C{f(x+L)} {f(y-L*.1)} {f(x+L*.98)} {f(y-L*.2)} {f(x+L*.88)} {f(y-L*.16)}", sw=sw)
def arrow(p, q, bend=-40):
    mx, my = (p[0]+q[0])/2, (p[1]+q[1])/2 + bend; a = math.atan2(q[1]-my, q[0]-mx); o = [P(f"M{f(p[0])} {f(p[1])}Q{f(mx)} {f(my)} {f(q[0])} {f(q[1])}", stroke=GOLD, sw=8)]
    for da in (2.6, -2.6): o.append(P(f"M{f(q[0])} {f(q[1])}L{f(q[0]+34*math.cos(a+da))} {f(q[1]+34*math.sin(a+da))}", stroke=GOLD, sw=8))
    return o
def sprout(x, gy, h, L=None):
    L = L or h*.6; top = (x + 6, gy - h)
    return [P(smooth([(x, gy), (x-5, gy-h*.5), top]), sw=6)] + leaf(*top, L, -152) + leaf(*top, L, -28)

def s1():
    a = seed(300, 480, 120)
    b = seed(700, 480, 120, fill=CREAM)
    b += [P(smooth([(700, 565), (696, 520), (700, 480)]), stroke=GOLD, sw=6), P(smooth([(699, 510), (680, 492), (668, 470)]), stroke=GOLD, sw=4),
          P(smooth([(700, 500), (720, 484), (730, 462)]), stroke=GOLD, sw=4)]
    for cx, cy, r in ((700, 440, 26), (672, 458, 17), (729, 452, 17)): b.append(P(blob((cx, cy), (1, 0), (0, 1), r, n=7), stroke=GOLD, sw=4))
    c = [ground(950, 1150, 700)] + sprout(1050, 700, 135)
    d = [ground(1290, 1690, 760)] + tree(1480, 760, 600, blossoms=[(-.24, -.2), (.06, -.42), (.27, -.02), (-.05, -.16)],
                                         apples=[(-.3, -.03), (.17, -.25), (-.1, -.33), (.3, -.17), (.02, 0)])
    return svg([("a", a), ("b", b), ("c", c), ("d", d)])
def pine(x, gy, h):
    w = h*.42; pts = [(x, gy-h)]
    for k, (yy, ww) in enumerate(((.38, .55), (.62, .8), (.86, 1))): pts += [(x + w*ww, gy - h + h*yy), (x + w*ww*.45, gy - h + h*yy)]
    pts += [(x + w*.12, gy - h*.14), (x + w*.12, gy), (x - w*.12, gy), (x - w*.12, gy - h*.14)]
    for yy, ww in ((.86, 1), (.62, .8), (.38, .55)): pts += [(x - w*ww*.45, gy - h + h*yy), (x - w*ww, gy - h + h*yy)]
    return [P(poly(pts), sw=5)]
def rose(x, gy, h):
    bx, by = x + 8, gy - h + h*.2; r = h*.2
    o = [P(smooth([(x, gy), (x - 10, gy - h*.4), (bx, by + r)]), sw=5)] + leaf(x - 6, gy - h*.3, h*.26, -150, fill="none") + leaf(x - 4, gy - h*.45, h*.26, -25, fill="none")
    o.append(P(blob((bx, by), (1, 0), (0, 1), r, n=9), sw=5))
    sp = [(bx + r*.75*(1 - k/14)*math.cos(k*.9), by + r*.75*(1 - k/14)*math.sin(k*.9)) for k in range(13)]
    o.append(P(smooth(sp), sw=3))
    o.append(P(smooth([(bx - r*.9, by + r*.5), (bx, by + r*1.25), (bx + r*.9, by + r*.5)]), sw=4))
    return o
def s2():
    a = seed(260, 470, 90)
    b = pine(1570, 400, 270) + rose(1570, 810, 270)
    b += [P(poly([(1290, 330), (1420, 300)], close=False, w=1), sw=4, extra=DASH), P(poly([(1290, 600), (1420, 640)], close=False, w=1), sw=4, extra=DASH)]
    c = arrow((390, 470), (640, 470)) + [ground(730, 1070, 700)] + tree(900, 700, 500, apples=[(-.25, -.05), (.2, -.2), (-.05, -.32), (.1, -.02)])
    return svg([("a", a), ("b", b), ("c", c)])
def ghost(x, gy, H, lean):
    th = .5*H; return [trunk(x, gy, th, H*.08, lean, fill="none", extra=DASH, sw=4), cloud(x + lean*1.2, gy - th - H*.2, H*.24, H*.22, n=8, fill="none", sw=4, extra=DASH)]
def s3():
    a = seed(230, 500, 85)
    b = [P(poly([(420, 765), (420, 190)], close=False, w=1), sw=5)] + [P(f"M420 {y}L{446 if k % 2 else 438} {y}", sw=4) for k, y in enumerate(range(240, 765, 58))]
    b += [ground(400, 1090, 765)] + ghost(560, 765, 330, -22) + ghost(770, 765, 590, 26) + ghost(975, 765, 440, 0)
    c = [P(smooth([(1215, 420), (1290, 372), (1345, 345)]), sw=6)] + leaf(1262, 392, 62, -110) + blossom(1352, 322, 46)
    for k, x in enumerate((1210, 1300, 1390, 1480)): c += apple(x, 620, 34, dash=k > 1)
    d = [ground(1580, 1770, 765), P(smooth([(1665, 765), (1672, 690), (1690, 620), (1716, 560)]), sw=6),
         P(smooth([(1676, 672), (1650, 640), (1640, 612)]), sw=4), P(smooth([(1688, 628), (1720, 618), (1742, 600)]), sw=4)] + leaf(1716, 560, 52, -70)
    return svg([("a", a), ("b", b), ("c", c), ("d", d)])
def s4():
    soil = [(200, 650), (360, 644), (520, 650), (700, 645), (860, 650), (850, 760), (700, 812), (520, 822), (340, 812), (212, 760)]
    a = [P(closed(soil), fill=UMBER, sw=6)] + seed(520, 728, 44, deg=18, fill=CREAM, sw=5) + sprout(522, 650, 84)
    a += [P(f"M{x} {y}l16 -5", sw=3) for x, y in ((300, 720), (390, 770), (650, 760), (740, 705), (640, 700), (420, 700))]
    b = [P(poly([(1060, 812), (1250, 742), (1420, 690), (1600, 612), (1750, 566)], close=False, w=4), sw=6)]
    for cx, cy, r in ((1175, 748, 30), (1560, 600, 36), (1300, 706, 20), (1688, 566, 22)): b.append(P(blob((cx, cy), (1.3, -.2), (.1, .8), r, n=7), fill=WASH, sw=4))
    b += seed(1440, 636, 42, deg=62, shadow=False) + [P(f"M{x} {y}l22 -9", sw=3) for x, y in ((1210, 800), (1360, 748), (1500, 700), (1640, 640))]
    c = sun(330, 250, 62) + sky(650, 220, 280)
    d = [ground(1090, 1400, 300)] + [P(poly([(x, 302), (x - 12, 330), (x + 9, 352), (x - 4, 384)], close=False, w=1), sw=4) for x in (1150, 1235, 1320)] + sky(1620, 220, 260, "snow")
    return svg([("a", a), ("b", b), ("c", c), ("d", d)])
def can(cx, cy, s):
    o = [P(poly([(cx - s*.42, cy - s*.45), (cx + s*.42, cy - s*.45), (cx + s*.5, cy + s*.5), (cx - s*.5, cy + s*.5)]), fill=WASH, sw=6)]
    o.append(P(poly([(cx - s*.46, cy + s*.1), (cx - s*1.25, cy - s*.5), (cx - s*1.33, cy - s*.36), (cx - s*.47, cy + s*.38)]), fill=WASH, sw=5))
    o.append(P(f"M{f(cx+s*.44)} {f(cy-s*.3)}C{f(cx+s*1.05)} {f(cy-s*.4)} {f(cx+s*1.05)} {f(cy+s*.45)} {f(cx+s*.5)} {f(cy+s*.36)}", sw=6))
    o.append(P(f"M{f(cx-s*.3)} {f(cy-s*.45)}C{f(cx-s*.2)} {f(cy-s*.95)} {f(cx+s*.25)} {f(cy-s*.95)} {f(cx+s*.3)} {f(cy-s*.45)}", sw=5))
    for k in range(5):
        x = cx - s*1.36 - k*s*.07; y = cy - s*.3 + k*s*.05
        o.append(P(f"M{f(x)} {f(y)}Q{f(x-s*.12)} {f(y+s*.3)} {f(x-s*.16-k*3)} {f(y+s*(.62+.1*k))}", sw=3, extra='stroke-dasharray="12 12"'))
    return o
def s5():
    a = [ground(250, 830, 765)] + tree(520, 765, 540, lean=-55, shift=-30, apples=[(-.2, -.1), (.1, -.3)])
    a += [P(poly([(500, 580), (575, 535), (640, 518), (652, 540), (676, 590), (690, 650)], close=False, w=2), sw=7), cloud(694, 676, 46, 34, n=7),
          P("M640 518l16 -20M648 512l26 -6", sw=4)]
    a += [wind(600, 200, 330), wind(660, 290, 300), wind(700, 400, 260), wind(160, 330, 170), wind(170, 430, 150)]
    b = [ground(1180, 1760, 765)] + [P(poly([(1298, 765), (1300, 452), (1316, 452), (1318, 765)]), fill=CREAM, sw=5)]
    b += tree(1372, 765, 390, w=24) + [P("M1308 672C1330 662 1350 662 1372 674M1308 684C1330 694 1352 692 1372 682", sw=4)]
    b += can(1672, 700, 100) + [P(blob((1470, 772), (1, 0), (0, 1), 1, n=8).replace("1.0", "1.0"), sw=1)][:0]
    b.append(P(blob((1490, 778), (70, 0), (0, 9), 1, n=8), fill=WASH, sw=3))
    return svg([("a", a), ("b", b)])
def s6():
    gy = 470
    a = [ground(300, 1620, gy)] + tree(880, gy, 380, lean=70, shift=45, lobes=[(-.18, -.1, .19, .15), (.24, -.16, .2, .15), (.06, -.31, .23, .18), (.05, -.08, .2, .14), (.42, -.3, .13, .1)])
    a += sun(1480, 200, 66) + [P(poly([(1170, 225), (1350, 205)], close=False, w=1), stroke=GOLD, sw=5, extra=DASH)]
    b = []
    for pts, sw in (([(872, 476), (800, 560), (700, 640), (590, 720), (500, 762)], 8), ([(884, 476), (900, 570), (960, 660), (1010, 760)], 7),
                    ([(894, 476), (990, 540), (1100, 580), (1210, 640)], 6), ([(866, 476), (790, 520), (690, 540), (610, 590)], 5),
                    ([(700, 640), (690, 720), (650, 800)], 4), ([(590, 720), (540, 700), (470, 708)], 4), ([(960, 660), (1040, 680), (1090, 730)], 4),
                    ([(800, 560), (760, 620), (770, 700)], 4), ([(1100, 580), (1150, 560), (1200, 570)], 3)):
        b.append(P(smooth([(x + j(4), y + j(4)) for x, y in pts]), sw=sw))
    b.append(P(blob((360, 790), (190, 0), (0, 42), 1, n=10), fill=WASH, sw=5))
    b += [P(f"M{x} {y}q22 -12 44 0t44 0", sw=3) for x, y in ((250, 780), (340, 802), (400, 772))]
    return svg([("a", a), ("b", b)])
def s7():
    a = seed(225, 480, 68) + seed(370, 480, 68)
    b = [ground(600, 1050, 785)] + tree(820, 785, 620, apples=[(-.3, -.03), (.17, -.25), (-.1, -.33), (.3, -.15), (.02, 0), (-.2, -.2)])
    c = [ground(1290, 1780, 785)] + tree(1430, 785, 400, lean=95, shift=55, w=40, lobes=[(-.12, -.06, .2, .13), (.26, -.1, .22, .14), (.12, -.24, .2, .13), (.45, -.02, .15, .1)], apples=[(.3, -.02), (-.05, -.1)])
    d = sun(1170, 160, 34) + sky(1270, 280, 130) + [wind(1110, 430, 190, sw=4), wind(1130, 480, 150, sw=3)]
    return svg([("a", a), ("b", b), ("c", c), ("d", d)])
def s8():
    a = seed(380, 470, 175, deg=14) + [P(blob((384, 500), (1, 0), (0, 1), 15, n=8), fill=GOLD, stroke=GOLD, sw=2)]
    a += [P(f"M{f(384+30*math.cos(t))} {f(500+30*math.sin(t))}L{f(384+52*math.cos(t))} {f(500+52*math.sin(t))}", stroke=GOLD, sw=5) for t in [2*math.pi*k/8 for k in range(8)]]
    br = [(760, 650), (960, 575), (1180, 505), (1420, 440), (1740, 395)]
    b = [P(smooth(br), sw=8)]
    spec = [(.06, -62, 120, .34, 0), (.17, 58, 132, .3, 0), (.29, -55, 140, .38, 0), (.41, 62, 120, .28, 0),
            (.53, -60, 126, .42, 1), (.64, 55, 112, .26, 1), (.75, -50, 136, .32, 1), (.86, 60, 100, .44, 1), (.985, -18, 120, .3, 1)]
    for t, ang, L, wide, dash in spec:
        k = min(3, int(t*4)); u = t*4 - k; x = br[k][0] + (br[k+1][0]-br[k][0])*u; y = br[k][1] + (br[k+1][1]-br[k][1])*u - 6
        b += leaf(x, y, L, ang - 17, dash=bool(dash), wide=wide)
    return svg([("a", a), ("b", b)])
if __name__ == "__main__":
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    for k, fn in enumerate((s1, s2, s3, s4, s5, s6, s7, s8), 1): (out / f"s{k}.svg").write_text(fn(), encoding="utf-8")
    print("ok")
