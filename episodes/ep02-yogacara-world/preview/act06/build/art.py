"""第六幕的画图素材：原画转成网页用的图、分层、几处在生成素材时做的修补。原画文件本身不改。
build.py 会调用 make()；也可以单独跑：~/.venvs/storybook/bin/python build/art.py
修补（都只落在 preview/act06/img/ 里）：
  n08a  底图里画死的承重枝和两片叶子，用第一集落果素材的干净底图（调到同一天色）补掉，再由程序叠上会动的枝、叶和苹果；
  n08b  嵌入矩形外面的夜空稍稍提亮（越远越淡），树叶、山和草不动；
  help  援手版的伞面提亮到和雨中版一致；只裁出该变的三处（路人撑篷、母女和伞、扶盆拾花），软边；
  refl  玻璃反光层加浓 3 倍，裁到玻璃里面；
  sh06  第一幕肩后视角的空白书页上，按书的四角把旅人那幅印上去（正片叠底）。
"""
import json, shutil, sys
from pathlib import Path


def make(OUT, EP, ROOT):
    from PIL import Image
    import numpy as np, cv2
    E1 = ROOT / 'episodes/ep01-destiny/images'
    e6 = EP / 'images/act06-red-shawl'
    img = OUT / 'img'; img.mkdir(exist_ok=True)
    A = lambda act, n: EP / f'images/act{act:02d}-red-shawl/{n}.png'
    F = lambda act, n: E1 / f'act{act:02d}-red-shawl/{n}.png'
    jpg = {
        'a25': A(5, '25'), 'a23': A(5, '23-clean'), 'a15': A(5, '15-clean'), 'n01': e6 / '01.png',
        'a17': A(5, '17'), 'a18': A(5, '18'), 'a19': A(5, '19'), 'a20': A(5, '20'), 'a21': A(5, '21'),
        'b02': A(2, '02'), 'b03': A(2, '03'), 'c14': A(3, '14'), 'd17': A(4, '17'),
        'book': F(1, '02'), 'd11': A(4, '11-noleaf'), 'd12': A(4, '12'), 'palm': e6 / '15-palm.png', 'n03': e6 / '03.png',
        'p04': A(1, '04'), 'p05': A(1, '05'), 'p06': A(1, '06'),
        'n04': e6 / '04.png', 'n04r': e6 / '04-rain-v3.png',
        'a24': A(5, '24'), 'p07': A(1, '07'), 'n05': e6 / '05.png', 'n06': e6 / '06.png',
        'c07': A(3, '07'), 'c08': A(3, '08'), 'c13': A(3, '13'), 'c12': A(3, '12'), 'f04': F(1, '04'),
        'g02': F(6, '02'), 'g07': F(6, '07'), 'g04': F(6, '04'), 'g05': F(6, '05'), 'g06': F(6, '06'), 'g03a': F(6, '03a'), 'g03b': F(6, '03b'),
        'n07a': e6 / '07a.png', 'n07b': e6 / '07b.png', 'h02a': F(2, '02a'),
    }
    for k, p in jpg.items():
        dst = img / f'{k}.jpg'
        if dst.exists(): continue
        pic = Image.open(p).convert('RGB'); assert pic.size == (1672, 941), (k, pic.size)
        pic.save(dst, quality=90, optimize=True, progressive=True, subsampling=0)
    lay = {}
    rgb = lambda p: np.array(Image.open(p).convert('RGB')).astype(np.float32)
    save = lambda a, name, q=90: Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(img / f'{name}.jpg', quality=q, optimize=True, progressive=True, subsampling=0)

    def put(name, rgba, fmt='webp', pad=4, scale=1.0):
        """透明层：按不透明范围裁小，记下左上角和大小（原画坐标）。"""
        al = rgba[..., 3]; ys, xs = np.where(al > 3)
        x0, y0, x1, y1 = max(xs.min() - pad, 0), max(ys.min() - pad, 0), min(xs.max() + pad + 1, rgba.shape[1]), min(ys.max() + pad + 1, rgba.shape[0])
        c = Image.fromarray(np.clip(rgba[y0:y1, x0:x1], 0, 255).astype(np.uint8), 'RGBA')
        if scale != 1.0: c = c.resize((round(c.width * scale), round(c.height * scale)), Image.LANCZOS)
        if fmt == 'png': c.save(img / f'{name}.png', optimize=True)
        else: c.save(img / f'{name}.webp', quality=90, method=6)
        lay[name] = [int(x0), int(y0), int(x1 - x0), int(y1 - y0)]

    # ---------- 第四幕的银杏叶、第五幕的蓝蝶三层：照搬 ----------
    for name, src in (('leaf', EP / 'preview/act04/img/leaf.png'), ('wl', EP / 'preview/act05/img/wl.png'), ('wr', EP / 'preview/act05/img/wr.png'), ('wb', EP / 'preview/act05/img/wb.png')):
        shutil.copyfile(src, img / src.name)
    s4 = (EP / 'preview/act04/js/spots-data.js').read_text(encoding='utf-8'); s5 = (EP / 'preview/act05/js/data.js').read_text(encoding='utf-8')
    import re
    L4 = json.loads(re.search(r'window\.LAYERS\s*=\s*(\{.*?\});', s4, re.S).group(1)); L5 = json.loads(re.search(r'window\.LAYERS\s*=\s*(\{.*?\});', s5, re.S).group(1))
    lay['leaf'] = L4['leaf']; lay['wl'], lay['wr'], lay['wb'] = L5['wl'], L5['wr'], L5['wb']

    # ---------- 落果：枝、叶、苹果（第一集的分层，裁好的小图） ----------
    ap = ROOT / 'episodes/ep01-destiny/preview/act02-red-shawl'
    AP = json.loads((ap / 'js/layers-data.js').read_text(encoding='utf-8').split('=', 1)[1].rstrip().rstrip(';'))['layers']
    for k in ('twig', 'leaf-01', 'leaf-02', 'apple'):
        shutil.copyfile(ap / AP[k]['src'], img / f'ap-{k}.png'); q = AP[k]; lay['ap-' + k] = [q['x'], q['y'], q['w'], q['h']]

    # ---------- N08a：补掉画死的枝和叶 ----------
    n8 = rgb(e6 / '08a.png'); base = rgb(E1 / 'apple-tree/v2/base.png'); m = np.zeros((941, 1672), np.float32)
    for k in ('twig', 'leaf-01', 'leaf-02'):
        pth = E1 / f'apple-tree/v2/{k}.png'
        if not pth.exists(): pth = E1 / f'apple-tree/{k}.png'
        a = np.array(Image.open(pth).convert('RGBA'))[..., 3]; assert a.shape == (941, 1672), (k, a.shape); m = np.maximum(m, (a > 8).astype(np.float32))
    core = cv2.dilate(m, np.ones((15, 15), np.uint8)); ring = cv2.dilate(core, np.ones((41, 41), np.uint8)) - core
    # 只补枝梢那一段：承重枝在 (481,198) 接着主枝，主枝本身不动
    keep = np.zeros_like(core); keep[150:420, 400:760] = 1; core *= keep; ring *= keep
    off = np.array([np.median((n8[..., c] - base[..., c])[ring > 0]) for c in range(3)])
    soft = cv2.GaussianBlur(core, (0, 0), 4)[..., None]
    n8p = n8 * (1 - soft) + (base + off) * soft
    # 主枝断口：把第一集底图里接着承重枝的那一小截原样留着（底图本来就是没有承重枝的干净图）
    save(n8p, 'n08a', 92)
    # ---------- N08b：矩形外的夜空提亮 ----------
    b8 = rgb(e6 / '08b.png'); X0, Y0, X1, Y1 = 488, 407, 1157, 783
    yy, xx = np.mgrid[0:941, 0:1672].astype(np.float32)
    dx = np.maximum(np.maximum(X0 - xx, xx - X1), 0); dy = np.maximum(np.maximum(Y0 - yy, yy - Y1), 0); dist = np.hypot(dx, dy)
    # 沿四条边量「边内 − 边外」的色差（取中位数，再沿边抹平，树叶和草纹不算进去），加到边外，离得越远加得越少
    def med(a, ax):
        return np.median(a, axis=ax)
    B = 14; D = np.zeros((941, 1672, 3), np.float32)
    top = med(b8[Y0:Y0 + B, X0:X1], 0) - med(b8[Y0 - B:Y0, X0:X1], 0); bot = med(b8[Y1 - B:Y1, X0:X1], 0) - med(b8[Y1:Y1 + B, X0:X1], 0)
    lef = med(b8[Y0:Y1, X0:X0 + B], 1) - med(b8[Y0:Y1, X0 - B:X0], 1); rig = med(b8[Y0:Y1, X1 - B:X1], 1) - med(b8[Y0:Y1, X1:X1 + B], 1)
    def sm(v):
        v = np.clip(v, -40, 40); k = 161
        v = np.stack([np.convolve(np.pad(np.median(np.lib.stride_tricks.sliding_window_view(np.pad(v[:, c], 20, mode='edge'), 41), axis=1), k // 2, mode='edge'), np.ones(k) / k, 'valid') for c in range(3)], 1)
        return v.astype(np.float32)
    top, bot, lef, rig = sm(top), sm(bot), sm(lef), sm(rig)
    cx = np.clip(xx, X0, X1 - 1).astype(int) - X0; cy = np.clip(yy, Y0, Y1 - 1).astype(int) - Y0
    wt = np.maximum(Y0 - yy, 0)[..., None]; wb = np.maximum(yy - (Y1 - 1), 0)[..., None]; wl = np.maximum(X0 - xx, 0)[..., None]; wr = np.maximum(xx - (X1 - 1), 0)[..., None]
    num = wt * top[cx] + wb * bot[cx] + wl * lef[cy] + wr * rig[cy]; den = wt + wb + wl + wr
    D = num / np.maximum(den, 1e-6)
    fall = np.exp(-dist / 170.0)[..., None] * (dist > 0)[..., None]
    b8 = np.clip(b8 + D * fall, 0, 255)
    # 嵌入矩形的右、左、下三条边外面 34 像素：从边内镜像过来的草和山，渐渐过渡到原画（原画这三处纹路是断开的）
    Wd = 34
    for x in range(Wd):
        k = (x + 0.5) / Wd
        b8[600:Y1, X1 + x] = b8[600:Y1, X1 - 1 - x] * (1 - k) + b8[600:Y1, X1 + x] * k
        b8[600:Y1, X0 - 1 - x] = b8[600:Y1, X0 + x] * (1 - k) + b8[600:Y1, X0 - 1 - x] * k
        b8[Y1 + x, X0:X1] = b8[Y1 - 1 - x, X0:X1] * (1 - k) + b8[Y1 + x, X0:X1] * k
    save(b8, 'n08b', 92)

    # ---------- 街市：援手三处 ----------
    R3 = rgb(e6 / '04-rain-v3.png'); H3 = rgb(e6 / '04-help-v3.png')
    hsv = cv2.cvtColor(H3.astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
    red = (((hsv[..., 0] < 10) | (hsv[..., 0] > 170)) & (hsv[..., 1] > 100)).astype(np.float32); red[170:] = 0; red[:, :370] = 0; red[:, 770:] = 0
    red = cv2.GaussianBlur(red, (0, 0), 2)
    hsv[..., 2] = np.clip(hsv[..., 2] * (1 + 0.25 * red), 0, 255); H3 = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2RGB).astype(np.float32)
    d = cv2.GaussianBlur(np.abs(R3 - H3).max(2), (0, 0), 6); big = (d > 26).astype(np.uint8)
    big = cv2.dilate(cv2.morphologyEx(big, cv2.MORPH_CLOSE, np.ones((31, 31), np.uint8)), np.ones((25, 25), np.uint8))
    soft = cv2.GaussianBlur(big.astype(np.float32), (0, 0), 9)
    zB = cv2.GaussianBlur(((xx >= 830) & (xx < 1090) & (yy < 480)).astype(np.float32), (0, 0), 12)
    zA = cv2.GaussianBlur((xx < 700).astype(np.float32), (0, 0), 12)
    for name, al in (('help1', soft * zB), ('help2', soft * zA), ('help3', soft)):
        put(name, np.dstack([H3, al * 255]), pad=2)

    # ---------- 玻璃反光、种子、树影 ----------
    rf = np.array(Image.open(e6 / '05-reflection.png').convert('RGBA')).astype(np.float32)
    gl = np.zeros((941, 1672), np.float32); gl[168:780, 274:1398] = 1; gl = cv2.GaussianBlur(gl, (0, 0), 6)
    rf[..., 3] = np.clip(rf[..., 3] * 3, 0, 255) * gl; put('refl', rf)
    put('seed', np.array(Image.open(e6 / '07a-seed.png').convert('RGBA')).astype(np.float32), fmt='png')
    sh = np.array(Image.open(e6 / '07a-shadow.png').convert('RGBA')).astype(np.float32)
    fade = np.clip((1672 - xx) / 260, 0, 1) * np.clip(yy / 140 + (1672 - xx) / 500, 0, 1)        # 右上角被切断的地方渐隐
    sh[..., 3] *= np.clip(fade, 0, 1); put('shadow', sh)

    # ---------- 站着的她（CH-03）：水平翻转，调成夜色；存两倍大，镜头靠近时不糊 ----------
    ch = Image.open(ROOT / 'assets/characters/red-shawl/03-stand.png').convert('RGBA').crop((297, 38, 710, 1492)).transpose(Image.FLIP_LEFT_RIGHT)
    hgt = 600; ch = ch.resize((round(ch.width * hgt / ch.height), hgt), Image.LANCZOS); c = np.array(ch).astype(np.float32)
    c[..., :3] *= np.array([0.60, 0.64, 0.84]); Image.fromarray(np.clip(c, 0, 255).astype(np.uint8), 'RGBA').save(img / 'ch03.webp', quality=92, method=6)
    lay['ch03'] = [900 - ch.width // 4, 500, ch.width // 2, 300]                                       # 300 像素高，脚底 (900,800)

    # ---------- 肩后视角的书（E02-A01-01）印上旅人 ----------
    sh0 = rgb(A(1, '01')); n6 = rgb(e6 / '06.png')
    quad = np.float32([[765, 85], [1150, 200], [1050, 455], [668, 330]])
    Mx = cv2.getPerspectiveTransform(np.float32([[0, 0], [1672, 0], [1672, 941], [0, 941]]), quad)
    wp = cv2.warpPerspective(n6, Mx, (1672, 941), flags=cv2.INTER_AREA); mk = cv2.warpPerspective(np.ones((941, 1672), np.float32), Mx, (1672, 941))
    mk = cv2.GaussianBlur(cv2.erode(mk, np.ones((7, 7), np.uint8)), (0, 0), 2.5)[..., None]
    night = wp * np.array([0.86, 0.86, 0.92])                                                    # 夜里的书页：稍微压暗
    save(sh0 * (1 - mk) + (sh0 * night / 255 * 1.12 * 0.75 + night * 0.25) * mk, 'sh06')

    # ---------- 星点和灯火 ----------
    def peaks(p, kind, box, cap, vmin=205):
        a = rgb(p); r, g, b = a[..., 0], a[..., 1], a[..., 2]
        v = a.max(2); bl = cv2.blur(v, (25, 25)); loc = cv2.dilate(v, np.ones((9, 9), np.uint8))
        if kind == 's': ok = (v >= vmin) & (v == loc) & (bl < 120) & (cv2.blur(b, (25, 25)) > cv2.blur(r, (25, 25)))
        else: ok = (r >= 225) & (g >= 165) & (b < 175) & (v == loc) & (bl < 160)
        x0, y0, x1, y1 = box; ys, xs = np.where(ok[y0:y1, x0:x1]); pts = sorted(zip(v[y0:y1, x0:x1][ys, xs] - bl[y0:y1, x0:x1][ys, xs], xs + x0, ys + y0), reverse=True)
        out = []
        for _, x, y in pts:
            if all((x - q[0]) ** 2 + (y - q[1]) ** 2 > 22 ** 2 for q in out): out.append([int(x), int(y)])
            if len(out) >= cap: break
        return out
    SP = {'a25': {'s': peaks(jpg['a25'], 's', (0, 0, 1672, 260), 12), 'w': peaks(jpg['a25'], 'w', (0, 380, 1672, 760), 60)},
          'a23': {'w': peaks(jpg['a23'], 'w', (0, 380, 1672, 760), 40)},
          'n01': {'s': peaks(jpg['n01'], 's', (0, 0, 1672, 300), 10), 'w': peaks(jpg['n01'], 'w', (0, 300, 1672, 900), 50)},
          'd17': {'s': peaks(jpg['d17'], 's', (0, 0, 1672, 300), 80), 'w': peaks(jpg['d17'], 'w', (0, 330, 1672, 760), 90)},
          'n06': {'s': peaks(jpg['n06'], 's', (0, 0, 1672, 200), 10), 'w': peaks(jpg['n06'], 'w', (0, 250, 900, 800), 50)},
          'n05': {'w': peaks(jpg['n05'], 'w', (300, 150, 1400, 800), 14)},
          'n08a': {'s': peaks(e6 / '08a.png', 's', (0, 0, 1672, 600), 30, 150), 'w': peaks(e6 / '08a.png', 'w', (0, 640, 1672, 800), 30)},
          'n08b': {'s': peaks(e6 / '08b.png', 's', (0, 0, 1672, 560), 60, 140), 'w': peaks(e6 / '08b.png', 'w', (0, 560, 1672, 800), 40)}}
    (OUT / 'js/data.js').write_text('/* build/build.py 生成，别手改 */\nwindow.SPOTS = ' + json.dumps(SP) + ';\nwindow.LAYERS = ' + json.dumps(lay) + ';\n', encoding='utf-8')
    print('图层', lay); print('亮点', {k: {a: len(b) for a, b in v.items()} for k, v in SP.items()})


if __name__ == '__main__':
    HERE = Path(__file__).resolve().parent; OUT = HERE.parent; EP = OUT.parent.parent
    make(OUT, EP, EP.parent.parent)
