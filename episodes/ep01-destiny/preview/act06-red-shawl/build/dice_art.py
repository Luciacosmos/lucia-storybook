"""画「灌铅的骰子」三幕的 SVG（靛蓝墨线 + 有限淡彩），输出到指定文件夹：scene1.svg scene2.svg scene3.svg"""
import math, random, sys
from pathlib import Path
INK, GOLD, RED, WASH, GREEN, LEAD, CREAM = "#1E2A45", "#C9973A", "#B5482F", "#B4BFD3", "#BCC6AE", "#6F7480", "#F6EFDD"
R = random.Random(7)
def j(a=1.6): return R.uniform(-a, a)
def f(v): return f"{v:.1f}"
def line(p, q, w=1.6):
    mx, my = (p[0]+q[0])/2 + j(w), (p[1]+q[1])/2 + j(w)
    return f"Q{f(mx)} {f(my)} {f(q[0])} {f(q[1])}"
def poly(pts, close=True, w=1.6):
    d = f"M{f(pts[0][0])} {f(pts[0][1])}" + "".join(line(pts[i], pts[i+1], w) for i in range(len(pts)-1))
    if close: d += line(pts[-1], pts[0], w) + "Z"
    return d
def P(d, fill="none", stroke=INK, sw=6, extra=""):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round" {extra}/>'
def blob(c, e1, e2, r, n=10):
    """圆在平行四边形面上的样子：c 圆心，e1/e2 面的两个单位方向（像素向量），r 相对半径"""
    pts = [(c[0] + r*(math.cos(t)*e1[0] + math.sin(t)*e2[0]), c[1] + r*(math.cos(t)*e1[1] + math.sin(t)*e2[1]))
           for t in [2*math.pi*k/n for k in range(n)]]
    d = f"M{f((pts[-1][0]+pts[0][0])/2)} {f((pts[-1][1]+pts[0][1])/2)}"
    for k in range(n):
        a, b = pts[k], pts[(k+1) % n]
        d += f"Q{f(a[0])} {f(a[1])} {f((a[0]+b[0])/2)} {f((a[1]+b[1])/2)}"
    return d + "Z"
def rot(p, c, deg):
    a = math.radians(deg); x, y = p[0]-c[0], p[1]-c[1]
    return (c[0] + x*math.cos(a) - y*math.sin(a), c[1] + x*math.sin(a) + y*math.cos(a))
PIPS = {1: [(.5, .5)], 2: [(.27, .27), (.73, .73)], 3: [(.25, .25), (.5, .5), (.75, .75)],
        4: [(.27, .27), (.73, .27), (.27, .73), (.73, .73)], 5: [(.25, .25), (.75, .25), (.5, .5), (.25, .75), (.75, .75)],
        6: [(.28, .22), (.72, .22), (.28, .5), (.72, .5), (.28, .78), (.72, .78)]}
def cube_pts(cx, cy, s, deg=0):
    v = dict(A=(cx, cy-s), B=(cx-.87*s, cy-.55*s), C=(cx+.87*s, cy-.55*s), D=(cx, cy-.1*s),
             E=(cx-.87*s, cy+.45*s), F=(cx+.87*s, cy+.45*s), G=(cx, cy+.9*s), H=(cx, cy))
    c = (cx, cy-.05*s)
    return {k: rot(p, c, deg) for k, p in v.items()}
def face_pips(o, u, w, n, r=.085, fill=INK):
    """o 面的一个角，u、w 两条边的向量"""
    out = []
    for a, b in PIPS[n]:
        c = (o[0] + a*u[0] + b*w[0], o[1] + a*u[1] + b*w[1])
        out.append(P(blob(c, u, w, r), fill=fill, stroke=fill, sw=3))
    return out
def die(cx, cy, s, deg=0, faces=(1, 2, 3), sw=6, shadow=False):
    v = cube_pts(cx, cy, s, deg); o = []
    if shadow:
        o.append(P(blob((cx+.1*s, cy+.98*s), (1.25*s, 0), (0, .16*s), 1), fill=GREEN, sw=3))
    o.append(P(poly([v["A"], v["B"], v["D"], v["C"]]), fill=CREAM, sw=sw))
    o.append(P(poly([v["B"], v["D"], v["G"], v["E"]]), fill=WASH, sw=sw))
    o.append(P(poly([v["D"], v["C"], v["F"], v["G"]]), fill=WASH, sw=sw))
    sub = lambda p, q: (q[0]-p[0], q[1]-p[1])
    o += face_pips(v["B"], sub(v["B"], v["A"]), sub(v["B"], v["D"]), faces[0])
    o += face_pips(v["B"], sub(v["B"], v["D"]), sub(v["B"], v["E"]), faces[1])
    o += face_pips(v["D"], sub(v["D"], v["C"]), sub(v["D"], v["G"]), faces[2])
    return o
def wire(cx, cy, s):
    v = cube_pts(cx, cy, s); o = []
    o.append(P(poly([v["A"], v["B"], v["E"], v["G"], v["F"], v["C"]]), sw=6))
    for a, b in ("BD", "DC", "DG"): o.append(P(poly([v[a], v[b]], close=False), sw=4))
    for a, b in ("AH", "EH", "FH"): o.append(P(poly([v[a], v[b]], close=False, w=.8), sw=3, extra='stroke-dasharray="4 14"'))
    return o, v
def flat(cx, cy, a, n, pip=INK, sw=4):
    h = a/2; q = a*.16
    d = (f"M{f(cx-h+q)} {f(cy-h+j(1))}Q{f(cx)} {f(cy-h+j(1.2))} {f(cx+h-q)} {f(cy-h+j(1))}Q{f(cx+h)} {f(cy-h)} {f(cx+h+j(1))} {f(cy-h+q)}"
         f"Q{f(cx+h+j(1.2))} {f(cy)} {f(cx+h+j(1))} {f(cy+h-q)}Q{f(cx+h)} {f(cy+h)} {f(cx+h-q)} {f(cy+h+j(1))}"
         f"Q{f(cx)} {f(cy+h+j(1.2))} {f(cx-h+q)} {f(cy+h+j(1))}Q{f(cx-h)} {f(cy+h)} {f(cx-h+j(1))} {f(cy+h-q)}"
         f"Q{f(cx-h+j(1.2))} {f(cy)} {f(cx-h+j(1))} {f(cy-h+q)}Q{f(cx-h)} {f(cy-h)} {f(cx-h+q)} {f(cy-h)}Z")
    o = [P(d, fill=CREAM, sw=sw)]
    o += face_pips((cx-h, cy-h), (a, 0), (0, a), n, r=.095, fill=pip)
    return o
def bars(x0, pitch, base, heights, red=None, bw=56, face=60):
    o = [P(poly([(x0-55, base), (x0+pitch*5+55, base)], close=False, w=2.5), sw=6)]
    for i, h in enumerate(heights):
        cx = x0 + pitch*i
        o.append(P(poly([(cx-bw/2, base), (cx-bw/2+j(1.5), base-h), (cx+bw/2+j(1.5), base-h+j(2)), (cx+bw/2, base)], close=False),
                   fill=RED if i == red else WASH, sw=5))
        o += flat(cx, base+22+face/2, face, i+1)
    return o
def arc(p0, p1, top, n=22):
    """虚线抛物线：一段一段的小短划"""
    o = []
    for k in range(n):
        if k % 2: continue
        seg = []
        for t in (k/n, (k+.55)/n):
            x = p0[0] + (p1[0]-p0[0])*t; base = p0[1] + (p1[1]-p0[1])*t
            seg.append((x, base - top*4*t*(1-t)))
        o.append(P(poly(seg, close=False, w=.6), sw=4))
    return o
def swish(cx, cy, r, a0, a1, sw=3):
    pts = [(cx + r*math.cos(math.radians(a)), cy + r*math.sin(math.radians(a))) for a in (a0, (a0+a1)/2, a1)]
    return P(f"M{f(pts[0][0])} {f(pts[0][1])}Q{f(2*pts[1][0]-(pts[0][0]+pts[2][0])/2)} {f(2*pts[1][1]-(pts[0][1]+pts[2][1])/2)} {f(pts[2][0])} {f(pts[2][1])}", sw=sw)
def smooth(pts):
    d = f"M{f(pts[0][0])} {f(pts[0][1])}"
    for i in range(len(pts)-1):
        p0 = pts[max(i-1, 0)]; p1 = pts[i]; p2 = pts[i+1]; p3 = pts[min(i+2, len(pts)-1)]
        c1 = (p1[0] + (p2[0]-p0[0])/6, p1[1] + (p2[1]-p0[1])/6); c2 = (p2[0] - (p3[0]-p1[0])/6, p2[1] - (p3[1]-p1[1])/6)
        d += f"C{f(c1[0])} {f(c1[1])} {f(c2[0])} {f(c2[1])} {f(p2[0])} {f(p2[1])}"
    return d
def svg(groups):
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">\n' +
            "\n".join(f'<g id="el-{k}">\n' + "\n".join(v) + "\n</g>" for k, v in groups) + "\n</svg>\n")
def gdot(c, r): return P(blob(c, (1, 0), (0, 1), r), fill=GOLD, stroke=GOLD, sw=2)
def gline(p, q, sw=4, extra=""): return P(poly([p, q], close=False, w=.8), stroke=GOLD, sw=sw, extra=extra)

def scene1():
    a = die(400, 470, 172, shadow=True)
    s = 150; b, v = wire(860, 470, s); cx, cy = 860, 470; c0 = (cx, cy-.05*s)
    for p, q in (((cx, cy-.55*s), (cx, cy+.45*s)), ((cx-.435*s, cy+.175*s), (cx+.435*s, cy-.275*s)), ((cx+.435*s, cy+.175*s), (cx-.435*s, cy-.275*s))):
        b.append(gline(p, q, 3))
    b.append(gdot(c0, 13))
    c = bars(1210, 100, 700, [300]*6)
    c.append(gline((1158, 388), (1762, 388), 6))
    return svg([("a", a), ("b", b), ("c", c)])
def scene2():
    s = 172; cx, cy = 400, 480; a, v = wire(cx, cy, s)
    lc = (cx+.2*s, cy+.52*s)
    a.insert(0, P(blob((lc[0]+j(2), lc[1]), (.25*s, -.03*s), (.02*s, .17*s), 1, n=9), fill=LEAD, sw=5))
    for k in range(4):
        x = lc[0] + (-.12+.07*k)*s; y = lc[1] + .05*s
        a.append(P(f"M{f(x)} {f(y)}L{f(x+.06*s)} {f(y-.1*s)}", sw=3))
    c0 = (cx, cy-.05*s); c1 = (cx+.11*s, cy+.2*s)
    a.append(gline(c0, c1, 4))
    a.append(P(blob(c0, (1, 0), (0, 1), 11), stroke=GOLD, sw=4))
    a.append(gdot(c1, 14))
    b = arc((660, 690), (1080, 690), 470)
    b += die(775, 330, 62, deg=-24, faces=(4, 1, 5), sw=5)
    b += die(985, 400, 62, deg=33, faces=(2, 6, 3), sw=5)
    b += [swish(775, 330, 105, 150, 205), swish(775, 330, 122, 160, 198), swish(985, 400, 105, -30, 25), swish(985, 400, 122, -22, 16)]
    c = bars(1210, 100, 700, [228, 204, 248, 212, 236, 430], red=5)
    c.append(gline((1158, 400), (1762, 400), 5, 'stroke-dasharray="22 16"'))
    return svg([("a", a), ("b", b), ("c", c)])
def scene3():
    a = []
    for (x, y, deg, fc, p0, p1, top) in ((290, 520, -18, (5, 3, 1), (170, 715), (470, 715), 300),
                                         (500, 250, 24, (2, 4, 6), (330, 520), (760, 600), 330),
                                         (700, 500, 46, (6, 1, 2), (560, 715), (830, 715), 320)):
        a += arc(p0, p1, top, n=18)
        a += die(x, y, 75, deg=deg, faces=fc, sw=5)
        a += [swish(x, y, 122, 140 + deg, 195 + deg), swish(x, y, 140, 150 + deg, 188 + deg)]
    n = [3, 2, 4, 3, 2, 8]; x0, pitch, base, a_, step = 1060, 120, 740, 56, 62
    b = [P(poly([(x0-70, base), (x0+pitch*5+70, base)], close=False, w=2.5), sw=6)]
    for i, k in enumerate(n):
        for m in range(k):
            b += flat(x0 + pitch*i + j(2.5), base - 8 - a_/2 - step*m, a_, i+1, pip=RED if i == 5 else INK, sw=4)
    pts = [(x0-60, base-150)] + [(x0 + pitch*i, base - 8 - step*k - 34) for i, k in enumerate(n)] + [(x0+pitch*5+62, base-8-step*8-60)]
    b.append(P(smooth(pts), stroke=GOLD, sw=7))
    return svg([("a", a), ("b", b)])
if __name__ == "__main__":
  out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
  for name, fn in (("scene1", scene1), ("scene2", scene2), ("scene3", scene3)):
      (out / f"{name}.svg").write_text(fn(), encoding="utf-8")
  print("ok")
