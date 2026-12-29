#!/usr/bin/env python3
"""第二集第五幕 · 将目光转向古人的智慧：整幕试片的素材、时间表和环境声。

用法：  ~/.venvs/storybook/bin/python build/build.py          （在 preview/act05/ 里跑）

旁白：to-seat/tts/2026-12-29-storybook-ep02-act05/n01–n12.wav（家里 Qwen3-TTS）。两句换用重配的：
  第 5 句用 narration/fix2/act05-n05.wav（「细致地」读音纠正）；
  第 9 句原录音句尾被截，用 narration/fix1/act05-n09.wav（连读下一句重配后切出的前半句）。
出：audio/act05.mp3（旁白 + 环境声）、audio/act05-voice.mp3（只有旁白，网址加 ?amb=0 用它）、js/timeline.js、js/data.js、img/*、font/kai-subset.woff2。
"""
import json, re, shutil, subprocess, sys, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
EP = OUT.parent.parent
ROOT = EP.parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
TTS = Path('/srv/lucia-exchange/to-seat/tts/2026-12-29-storybook-ep02-act05')
N = 12

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿第五幕一字不差。每行含标点最多 16 字、最多两行。
CUES = [
    "现在，|我们不妨把目光/转向古人的智慧，|看看在近代机械论的世界观|形成之前，|人们是如何认识心灵，|又是如何理解/自身与世界之间的关系的。",
    "在东方古老的心灵学传统中，|佛家的唯识学|为我们提供了/一个非常不同的视角。",
    "唯识学是大乘佛学的/重要思想体系之一，|主要由公元4至5世纪|印度佛学思想家|无著、世亲等人|系统发展，|后来经由玄奘等人|进一步传播和发展于中国。",
    "从修行实践的角度来看，|我们也可以将唯识学|理解为一门|古老而系统的心灵学。",
    "它细致地观察与分析|我们的心识活动。",
    "我们是如何认识|这个世界的？",
    "我们的感受、|思想与行为|是如何生起的？",
    "那些深深影响着/我们一生的习性，|又是如何形成的？",
    "甚至，|那个被我们称为「我」的存在，|以及那个被我们称为|「外在世界」的世界，|究竟是如何/在我们的经验之中显现的？",
    "而对于这些问题的探索，|最终指向了/生命中的烦恼如何生起，|以及我们如何从中获得解脱。",
    "我们看看，|这门古老的心灵学，|如何为我们理解占星学|打开了一扇新的窗户。",
    "唯识学对占星学的/第一个重要启发，|便来自它对人所生活的|这个经验世界的理解。",
]
CUTS = [[None] * (c.count('|')) for c in CUES]      # 句中切点离停顿远的，在这里手写（秒，从这一句录音开头算）
# 在录音自己的停顿处加静音：{句: {第几个切点（从 0 数）: 加几秒}}。录音不变速。
STRETCH = {
    1: {1: 1.3, 4: 0.9},     # 「智慧，」之后：船灯交给陶灯；「认识心灵，」之后：平原多留一会儿
    3: {4: 2.2},             # 「系统发展，」之后：贝叶经，再进大漠
    9: {3: 1.2},             # 「的世界，」之后：童年的教室浮出来
    10: {1: 0.6},            # 「生起，」之后
}
LEAD = 2.5                       # 开头：接第四幕末帧（入夜的河谷整幅，不暗场）
GAP = 0.3
GAPS = {                         # 第 k 句之前留多久
    2: 2.6,      # 菩提树下，一叶落下 → 寺院
    3: 2.0,      # 讲学 → 佛塔
    4: 8.6,      # 方案甲：大漠说完后，长安（约 3.4 秒）和译经院（约 3.6 秒）在无旁白里出现
    5: 3.2,      # 水面渐平 → 僧人的侧脸
    6: 4.4,      # 竹影停在眼睛上 → 花园（旁白前先出画 2.6 秒）
    7: 5.6,      # 翅膀开合一次 → 小学教室（旁白前先出画 2.5 秒）
    8: 2.6,      # 推到书角上的手 → 硬切
    9: 3.6,      # 停在成年女子身上 → 会议桌的另一端
    10: 6.4,     # 问题问完，教室才淡去 → 走廊（先无旁白）
    11: 9.4,     # 摊开的手 → 长椅全景，蓝蝶飞来、落下、合翅 → 经卷
    12: 4.8,     # 窗打开
}
TAIL = 5.0                       # 最后一句说完：河景整幅停住（不收暗，第六幕从这里接）
PREV_CUT = 3.0                   # 整集里第四幕尾巴裁掉的秒数（episode/build/build.py 的 CUT 要一样）
N09_CUT = None                   # 第 9 句重配录音里「显现的？」说完的位置（秒）；None = 自动找两句之间的停顿


def silences(p, noise=-34, d=0.10):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(p), '-af', f'silencedetect=noise={noise}dB:d={d}', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return st, en


def prep_voice():
    """把 12 句原录音放进 build/voice0/（第 5 句用 fix2，第 9 句用重配后切出的前半句）。"""
    v0 = HERE / 'voice0'; v0.mkdir(exist_ok=True)
    for i in range(1, N + 1):
        src = TTS / f'n{i:02d}.wav'
        if i == 5: src = EP / 'narration/fix2/act05-n05.wav'
        if i == 9: src = EP / 'narration/fix1/act05-n09.wav'
        assert src.exists(), src
        shutil.copyfile(src, v0 / f'n{i:02d}.wav')


def cut_n09(long_wav):
    """重配的是「第 9 句 + 第 10 句前半」连读；在两句之间的停顿处切开，留前半句，句尾留 0.3 秒并淡出。"""
    import numpy as np
    st, en = silences(long_wav, -36, 0.18)
    cand = [(a, b) for a, b in zip(st, en) if 8.5 < a < 13.5]
    assert cand, (st, en)
    a, b = max(cand, key=lambda q: q[1] - q[0])
    cut = N09_CUT or min(a + 0.32, (a + b) / 2)
    with wave.open(str(long_wav)) as w:
        par = w.getparams(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)
    n = int(cut * par.framerate); x = x[:n]; k = int(0.06 * par.framerate); x[-k:] *= np.linspace(1, 0, k)
    dst = EP / 'narration/fix1/act05-n09.wav'
    with wave.open(str(dst), 'wb') as w:
        w.setparams(par); w.writeframes(x.astype(np.int16).tobytes())
    print('第 9 句：停顿', round(a, 2), '–', round(b, 2), '切在', round(cut, 2), '→', dst)


# ---------------------------------------------------------------- 原画
def art():
    from PIL import Image
    import numpy as np, cv2
    e5 = EP / 'images/act05-red-shawl'
    (OUT / 'img').mkdir(exist_ok=True)
    jpg = {f'n{k:02d}': e5 / f'{k:02d}.png' for k in list(range(1, 8)) + list(range(9, 14)) + list(range(16, 28))}
    jpg.update(a17=EP / 'images/act04-red-shawl/17.png', n08=e5 / '08-clean.png', n14=e5 / '14-clean.png', n15=e5 / '15-clean.png', n23=e5 / '23-clean.png')
    for k, p in jpg.items():
        dst = OUT / f'img/{k}.jpg'
        if dst.exists(): continue
        pic = Image.open(p).convert('RGB'); assert pic.size == (1672, 941), (k, pic.size)
        pic.save(dst, quality=90, optimize=True, progressive=True, subsampling=0)
    if not (OUT / 'img/n16b.jpg').exists():                       # 17：周围失焦用的模糊版
        Image.fromarray(cv2.GaussianBlur(np.array(Image.open(e5 / '16.png').convert('RGB')), (0, 0), 7)).save(OUT / 'img/n16b.jpg', quality=84, optimize=True, progressive=True)
    lay = {}

    def crop(name, fn, pad=4, scale=1.0, fmt='png', fix=None):
        im = Image.open(e5 / fn).convert('RGBA'); assert im.size == (1672, 941)
        if fix: im = fix(im)
        al = np.array(im)[..., 3]; ys, xs = np.where(al > 4)
        box = (max(xs.min() - pad, 0), max(ys.min() - pad, 0), min(xs.max() + pad + 1, 1672), min(ys.max() + pad + 1, 941))
        c = im.crop(box)
        if scale != 1.0: c = c.resize((round(c.width * scale), round(c.height * scale)), Image.LANCZOS)
        if fmt == 'png': c.save(OUT / f'img/{name}.png', optimize=True)
        else: c.save(OUT / f'img/{name}.webp', quality=88, method=6)
        lay[name] = [int(box[0]), int(box[1]), int(box[2] - box[0]), int(box[3] - box[1])]

    def hair(im):                                                  # 25-frame：她右侧头发上留着几缕柳叶的黄绿色，改回发色
        a = np.array(im).astype(np.float32); reg = a[200:440, 300:440]
        r, g, b, al = reg[..., 0], reg[..., 1], reg[..., 2], reg[..., 3]
        m = ((g > r * 0.98) & (g > b * 1.25) & (g > 70) & (al > 0)).astype(np.float32)
        m = cv2.GaussianBlur(cv2.dilate(m, np.ones((3, 3), np.uint8)), (0, 0), 1.0)[..., None]
        lum = (0.3 * r + 0.59 * g + 0.11 * b)[..., None]
        brown = np.concatenate([lum * 0.62 + 18, lum * 0.5 + 12, lum * 0.4 + 8], 2)
        reg[..., :3] = reg[..., :3] * (1 - m) + brown * m
        return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

    crop('foot', '08-footprints.png')
    a, b = [np.array(Image.open(e5 / n).convert('RGB')).astype(np.float32) for n in ('14.png', '14-clean.png')]      # 14：花上的蓝蝶单独一层（主图减无蝶底图）
    al = cv2.GaussianBlur(np.clip(np.abs(a - b).max(2) * 6, 0, 255), (0, 0), 1.2); al[:, :1120] = 0; al[:, 1330:] = 0; al[:380] = 0; al[530:] = 0
    al = np.maximum(al, cv2.dilate((al > 120).astype(np.uint8), np.ones((5, 5), np.uint8)) * 255.0 * (cv2.GaussianBlur((al > 60).astype(np.float32), (0, 0), 5) > 0.55))
    Image.fromarray(np.dstack([a, al]).astype(np.uint8)).crop((1120, 380, 1330, 530)).save(OUT / 'img/b14.png', optimize=True); lay['b14'] = [1120, 380, 210, 150]
    crop('wl', '15-left.png', scale=0.5); crop('wr', '15-right.png', scale=0.5); crop('wb', '15-body.png', scale=0.5)
    crop('refl', '22-reflection.png', scale=0.75, fmt='webp')
    crop('sl', '25-left.png', fmt='webp'); crop('sr', '25-right.png', fmt='webp')
    crop('frame', '25-frame.png', pad=0, fmt='webp', fix=hair); crop('curtain', '25-curtain.png', pad=0, fmt='webp')
    # 脚印：一个个找出来，按离玄奘的远近（x 从小到大）排
    al = np.array(Image.open(e5 / '08-footprints.png'))[..., 3]
    n, lab, st, cen = cv2.connectedComponentsWithStats((al > 20).astype(np.uint8))
    feet = sorted([[int(st[i][0]) - 3, int(st[i][1]) - 3, int(st[i][2]) + 6, int(st[i][3]) + 6] for i in range(1, n) if st[i][4] > 40])
    assert len(feet) == 19, len(feet)
    # 星点和灯火（第四幕末帧、第五幕末帧）
    def peaks(p, kind, box, cap):
        a = np.array(Image.open(p).convert('RGB')).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
        v = a.max(2); bl = cv2.blur(v, (25, 25)); loc = cv2.dilate(v, np.ones((9, 9), np.uint8))
        if kind == 's': ok = (v >= 205) & (v == loc) & (bl < 120) & (cv2.blur(b, (25, 25)) > cv2.blur(r, (25, 25)))
        else: ok = (r >= 235) & (g >= 175) & (b < 170) & (v == loc) & (bl < 150)
        x0, y0, x1, y1 = box; ys, xs = np.where(ok[y0:y1, x0:x1]); pts = sorted(zip(v[y0:y1, x0:x1][ys, xs] - bl[y0:y1, x0:x1][ys, xs], xs + x0, ys + y0), reverse=True)
        out = []
        for _, x, y in pts:
            if all((x - q[0]) ** 2 + (y - q[1]) ** 2 > 22 ** 2 for q in out): out.append([int(x), int(y)])
            if len(out) >= cap: break
        return out
    SP = {'a17': {'s': peaks(jpg['a17'], 's', (0, 0, 1672, 300), 80), 'w': peaks(jpg['a17'], 'w', (0, 330, 1672, 760), 90)},
          'n25': {'s': peaks(e5 / '25.png', 's', (0, 0, 1672, 260), 12), 'w': peaks(e5 / '25.png', 'w', (0, 380, 1672, 760), 60)},
          'n23': {'w': peaks(e5 / '23-clean.png', 'w', (0, 380, 1672, 760), 40)},
          'n22': {'w': peaks(e5 / '22.png', 'w', (0, 100, 760, 800), 30)}}
    (OUT / 'js/data.js').write_text('/* build/build.py 生成，别手改 */\nwindow.SPOTS = ' + json.dumps(SP) + ';\nwindow.LAYERS = ' + json.dumps(lay) + ';\nwindow.FEET = ' + json.dumps(feet) + ';\n', encoding='utf-8')
    print('图层', lay); print('亮点', {k: {a: len(b) for a, b in v.items()} for k, v in SP.items()})


# ---------------------------------------------------------------- 环境声（全部程序合成，没有用现成素材）
def ambient(dur, M, VOICE):
    import numpy as np
    SR = 22050; n = int(dur * SR) + SR; rs = np.random.RandomState(20261229); T = np.arange(n) / SR

    def shaped(lo, hi, seed, tilt=0.0):                           # 一段带通噪声（频域里直接整形）
        r = np.random.RandomState(seed); X = np.fft.rfft(r.randn(n)); f = np.fft.rfftfreq(n, 1 / SR)
        w = 1 / (1 + (lo / np.maximum(f, 1)) ** 6) / (1 + (f / hi) ** 6) * np.maximum(f, 20) ** tilt
        x = np.fft.irfft(X * w, n); return x / (np.abs(x).max() + 1e-9)

    def lfo(rate, seed, lo=0.0, hi=1.0):                          # 很慢的随机起伏
        r = np.random.RandomState(seed); k = int(dur * rate) + 4
        y = np.interp(T, np.arange(k) / rate, r.rand(k)); y = np.convolve(y, np.ones(2001) / 2001, 'same'); return lo + (hi - lo) * y

    def env(spans, fade=1.2):                                     # 在哪几段时间里响，[(起, 止, 音量)]
        e = np.zeros(n)
        for a, b, v in spans:
            e = np.maximum(e, v * np.clip((T - (a - fade)) / fade, 0, 1) * np.clip(((b + fade) - T) / fade, 0, 1))
        return e

    def put(x, t, y):
        i = int(t * SR); j = min(n, i + len(y))
        if i < n and j > i: x[i:j] += y[:j - i]

    water = shaped(400, 2600, 1) * lfo(0.5, 2, 0.55, 1.0) + 0.35 * shaped(1500, 6000, 3) * lfo(1.4, 4, 0.2, 1.0)
    wind = shaped(90, 700, 5, -0.2) * lfo(0.22, 6, 0.25, 1.0)
    sand = shaped(900, 5200, 7) * lfo(0.5, 8, 0.1, 1.0) ** 2
    leaves = shaped(1800, 7000, 9) * lfo(0.3, 10, 0.1, 1.0) ** 2
    room = shaped(120, 900, 11, -0.3)
    murmur = sum(shaped(lo, hi, 20 + k) * (0.35 + 0.65 * np.abs(np.sin(2 * np.pi * rt * T + ph))) * lfo(0.6, 30 + k, 0.2, 1.0)
                 for k, (lo, hi, rt, ph) in enumerate([(220, 900, 1.9, 0), (300, 1300, 2.6, 1.1), (180, 700, 1.5, 2.3), (400, 1600, 3.1, 0.7)])) / 2.4
    street = shaped(60, 420, 41, -0.3) * lfo(0.2, 42, 0.5, 1.0)

    def chirp(f0, f1, d, vib=0.0, seed=0):
        t = np.arange(int(d * SR)) / SR; f = f0 + (f1 - f0) * t / d + vib * np.sin(2 * np.pi * 28 * t)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.hanning(len(t))
    birds = np.zeros(n)

    def birdsong(a, b, rate, seed, hi=1.0):
        r = np.random.RandomState(seed); t = a
        while t < b:
            t += r.exponential(1 / rate); f = r.uniform(2400, 4600) * hi; k = r.randint(2, 6); v = r.uniform(0.25, 1.0)
            for j in range(k):
                put(birds, t + j * r.uniform(0.09, 0.16), v * chirp(f * r.uniform(0.9, 1.1), f * r.uniform(1.05, 1.5), r.uniform(0.05, 0.11), 180))
    crick = np.zeros(n)

    def crickets(a, b, seed):
        r = np.random.RandomState(seed); t = a
        while t < b:
            f = r.uniform(3900, 4500); t += r.uniform(0.5, 1.4)
            for j in range(r.randint(3, 7)): put(crick, t + j * 0.055, 0.6 * chirp(f, f, 0.03))

    def bell(f0, d=7.0):
        t = np.arange(int(d * SR)) / SR; y = 0
        for mul, amp, dec in [(0.5, 0.5, 0.35), (1, 1, 0.5), (1.19, 0.5, 0.7), (1.56, 0.35, 0.9), (2.0, 0.45, 1.1), (2.51, 0.2, 1.6), (3.01, 0.15, 2.2), (4.1, 0.08, 3.0)]:
            y = y + amp * np.sin(2 * np.pi * f0 * mul * t) * np.exp(-dec * t)
        return y * np.minimum(1, t / 0.008) / 2.6

    def drip(f=760.0, v=1.0):                                    # 水滴：一个往上滑的短音 + 很轻的一声
        t = np.arange(int(0.22 * SR)) / SR; f_ = f * (1 + 1.4 * np.minimum(1, t / 0.05))
        return v * (np.sin(2 * np.pi * np.cumsum(f_) / SR) * np.exp(-t / 0.045) + 0.25 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.02))
    one = np.zeros(n)
    birdsong(M['t02'], M['t03'] + 2, 0.5, 51); birdsong(M['t04'] - 1, M['t07b'], 1.1, 52); birdsong(M['t12'], M['t14'], 0.35, 53, 0.85)
    birdsong(M['t15'], M['t17'], 1.3, 54, 1.1); birdsong(M['t22'] + 1, M['t23'], 0.3, 55); birdsong(M['t24b'], M['t25'], 0.25, 56, 0.8)
    crickets(0, M['t02'], 61); crickets(M['t24a'], M['t25'], 62); crickets(M['fly0'], dur, 63)
    put(one, M['t10'] + 0.5, 0.9 * bell(196)); put(one, M['t10'] + 3.4, 0.75 * bell(196)); put(one, M['t11'] + 2.2, 0.5 * bell(196))
    put(one, M['drop'], 1.0 * drip())
    r = np.random.RandomState(71)
    for a, b in ((M['t12'], M['t13'] - 0.3), (M['drop'] + 4.5, M['t15'])):            # 檐下零星的滴水
        t = a + 0.8
        while t < b: put(one, t, r.uniform(0.12, 0.3) * drip(r.uniform(900, 1500))); t += r.uniform(0.9, 2.2)
    t = M['t23'] + 0.4
    while t < M['t24a']:                                                             # 街上的脚步
        tt = np.arange(int(0.09 * SR)) / SR; put(one, t, 0.5 * np.sin(2 * np.pi * 95 * tt) * np.exp(-tt / 0.02) + 0.12 * rs.randn(len(tt)) * np.exp(-tt / 0.006)); t += r.uniform(0.5, 0.62)
    mix = (0.050 * water * env([(0, M['t04'], 1.0), (M['t24a'], M['t25'], 0.9), (M['fly0'], dur + 2, 1.0)], 1.6)
           + 0.045 * wind * env([(M['t07a'], M['t08'], 0.5), (M['t08'], M['t10'], 1.5), (M['t12'], M['t15'], 0.7), (M['t26'], dur + 2, 0.8)], 1.4)
           + 0.035 * sand * env([(M['t09'] - 0.4, M['t10'] - 0.4, 1.0)], 1.0)
           + 0.016 * leaves * env([(M['t04'], M['t07b'], 1.0), (M['t12'], M['t15'], 1.3), (M['t15'], M['t17'], 0.7), (M['t26'] + 2, dur + 2, 0.8)], 1.4)
           + 0.020 * room * env([(M['t07b'], M['t09'], 0.6), (M['t11'], M['t12'], 1.0), (M['t17'], M['t23'], 0.8), (M['t25'], M['t26'] + 2, 0.8)], 1.0)
           + 0.024 * murmur * env([(M['t10'] + 1, M['t11'] + 0.5, 0.5), (M['t11'], M['t12'] - 0.6, 0.5), (M['t17'], M['t19b'], 1.0), (M['t19b'], M['t22'] + 3, 0.6), (M['t23'], M['t24a'], 0.8)], 1.0)
           + 0.05 * street * env([(M['t23'], M['t24a'], 1.0)], 1.0)
           + 0.010 * birds + 0.006 * crick + 0.11 * one)
    duck = np.ones(n)                                              # 旁白时压低，句间和无旁白的画面里放开
    for a_, b_ in VOICE: duck = np.minimum(duck, 1 - 0.45 * np.clip((T - (a_ - 0.5)) / 0.5, 0, 1) * np.clip(((b_ + 0.6) - T) / 0.6, 0, 1))
    mix *= 2.2 * duck
    k = int(1.5 * SR); mix[-k:] *= np.linspace(1, 0.6, k)          # 结尾不收到零：整集里第六幕接着这条河
    mix = np.clip(mix[:int(dur * SR)], -0.5, 0.5)
    with wave.open(str(HERE / 'ambient.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
    return float(np.sqrt((mix ** 2).mean()))


def main():
    import script_stats as S
    lines = S.acts('ep02')[4][1]
    assert len(lines) == N == len(CUES), len(lines)
    nar = json.loads((EP / 'narration/act05.json').read_text(encoding='utf-8'))
    for i, (l, c) in enumerate(zip(lines, CUES)):
        assert c.replace('|', '').replace('/', '') == l == nar[i]['subtitle'], f'第 {i+1} 句字幕和文稿不一致'
        for part in c.split('|'):
            rows = part.split('/')
            assert len(rows) <= 2 and all(sum(0.5 if ord(ch) < 128 else 1 for ch in r) <= 16 for r in rows), part
    prep_voice()
    (HERE / 'voice').mkdir(exist_ok=True)
    shots, t, report = [], LEAD, []
    for i in range(N):
        p = HERE / 'voice0' / f'n{i+1:02d}.wav'
        with wave.open(str(p)) as w:
            d = w.getnframes() / w.getframerate()
        st, en = silences(p)
        en = en + [d] * (len(st) - len(en))
        lead = max(0.0, en[0] - 0.15) if st and st[0] < 0.05 else 0.0     # 录音开头的静音：字幕晚一点出
        tail = st[-1] + 0.3 if st and st[-1] > d - 0.9 else d             # 录音结尾的静音：字幕不用等它
        vend = st[-1] if st and st[-1] > d - 0.9 else d
        mids = [(a + b) / 2 for a, b in zip(st, en) if a > lead + 0.3 and b < vend - 0.2]
        parts = CUES[i].split('|')
        n_ch = [len(x.replace('/', '')) for x in parts]
        cuts, acc = [], 0
        for k in range(len(parts) - 1):
            acc += n_ch[k]
            est = lead + (vend - lead) * acc / sum(n_ch)
            if CUTS[i][k] is not None:
                cuts.append(CUTS[i][k]); report.append(f'  第 {i+1:02d} 句 切点 {CUTS[i][k]:.2f}（手写）')
                continue
            best = min(mids, key=lambda m: abs(m - est)) if mids else None
            if best is not None and abs(best - est) <= 0.7 and (not cuts or best > cuts[-1] + 0.4):
                cuts.append(round(best, 2)); report.append(f'  第 {i+1:02d} 句 切点 {best:.2f}（停顿；按字数估 {est:.2f}）「{parts[k][-4:]}｜{parts[k+1][:4]}」')
            else:
                cuts.append(round(est, 2)); report.append(f'  第 {i+1:02d} 句 切点 ~{est:.2f}（没有停顿，按字数估的）「{parts[k][-4:]}｜{parts[k+1][:4]}」')
        st_ = STRETCH.get(i + 1, {})                # 加停顿：在切点（录音自己的停顿正中）插静音，写到 build/voice/
        with wave.open(str(p)) as w:
            par = w.getparams(); raw = w.readframes(w.getnframes())
        fb, pieces, last, acc, nc = par.sampwidth * par.nchannels, [], 0, 0.0, []
        for k, c in enumerate(cuts):
            if k in st_:
                pos = int(c * par.framerate) * fb
                pieces += [raw[last:pos], b'\0' * (int(st_[k] * par.framerate) * fb)]; last = pos
                acc += st_[k]; nc.append(round(c + acc - 0.1, 2))      # 字幕和画面在加长的停顿快结束时换
            else: nc.append(round(c + acc, 2))
        pieces.append(raw[last:])
        with wave.open(str(HERE / 'voice' / f'n{i+1:02d}.wav'), 'wb') as w:
            w.setparams(par); w.writeframes(b''.join(pieces))
        cuts = nc; d += acc; tail += acc
        if i: t += GAPS.get(i + 1, GAP)
        n0 = t; t += d
        edges = [lead] + cuts + [min(d + 0.2, tail + 0.25)]
        assert len(edges) == len(parts) + 1 and edges == sorted(edges), (i + 1, edges)
        cues = [{'t0': round(n0 + edges[k], 2), 't1': round(n0 + edges[k + 1], 2), 'text': parts[k].replace('/', '\n')} for k in range(len(parts))]
        shots.append({'n0': round(n0, 2), 'n1': round(n0 + d, 2), 's0': round(n0 + lead + 0.15, 2), 's1': round(n0 + min(d, tail - 0.3), 2), 'cues': cues,
                      'gap': st_})
    dur = round(t + TAIL, 2)

    # 换画的时刻：画面（js/scenes.js）和环境声用同一份
    L = lambda k: shots[k - 1]
    C = lambda k, j: shots[k - 1]['cues'][j]['t0']
    M = {
        't02': C(1, 2) - 1.15, 't03': C(1, 2) + 1.2, 't04': C(1, 4) + 0.2,
        't05': L(2)['s0'] - 1.3, 't06': C(2, 1),
        't07a': L(3)['s0'] - 1.0, 't07b': C(3, 1), 'names': C(3, 3), 't08': C(3, 4) - 0.1, 't09': C(3, 5) - 0.6,
        't10': L(3)['s1'] + 0.7, 't11': L(3)['s1'] + 4.1,
        't12': L(4)['s0'] - 1.5, 't13': C(4, 1), 'drop': C(4, 3) - 0.15, 't14': L(5)['s0'] - 1.1,
        't15': L(6)['s0'] - 2.6, 't16': C(6, 1), 'flap': L(6)['s1'] + 0.5,
        't17': L(7)['s0'] - 2.5, 't18': C(7, 1), 't19a': L(8)['s0'] - 0.9, 't19b': C(8, 1),
        't20': L(9)['s0'] - 1.4, 'bloom0': C(9, 3) - 1.0, 'bloom1': L(9)['s1'] + 1.3, 't22': L(9)['s1'] + 3.3,
        't23': C(10, 1), 't24a': C(10, 2), 't24b': L(10)['s1'] + 1.0, 'land': L(10)['s1'] + 5.0,
        't25': L(11)['s0'] - 2.7, 'chart': C(11, 2) + 0.7, 'light': C(11, 3), 't26': L(11)['s1'] + 0.7,
        'fly0': L(12)['s0'] - 0.9, 'fly1': C(12, 2) + 0.9,
    }
    M = {k: round(v, 2) for k, v in M.items()}
    order = ['t02', 't03', 't04', 't05', 't06', 't07a', 't07b', 't08', 't09', 't10', 't11', 't12', 't13', 't14', 't15', 't16', 't17', 't18', 't19a', 't19b', 't20', 't22', 't23', 't24a', 't24b', 't25', 't26']
    seq = [0.0] + [M[k] for k in order] + [dur]
    assert seq == sorted(seq), [(k, M[k]) for k in order]

    (OUT / 'audio').mkdir(exist_ok=True)
    rms = ambient(dur, M, [(q['s0'], q['s1']) for q in shots])
    base = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-t', str(dur), '-i', 'anullsrc=r=44100:cl=stereo']
    flt, mix = [], '[0:a]'
    for i in range(N):
        base += ['-i', str(HERE / 'voice' / f'n{i+1:02d}.wav')]
        flt.append(f'[{i+1}:a]aresample=44100,adelay={int(shots[i]["n0"]*1000)}:all=1[a{i}]'); mix += f'[a{i}]'
    v = ';'.join(flt + [f'{mix}amix=inputs={N+1}:normalize=0:duration=first[v]'])
    subprocess.run(base + ['-filter_complex', v + ';[v]alimiter=limit=0.95[o]', '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '128k', str(OUT / 'audio/act05-voice.mp3')], check=True)
    subprocess.run(base + ['-i', str(HERE / 'ambient.wav'), '-filter_complex',
                           v + f';[{N+1}:a]aresample=44100,pan=stereo|c0=c0|c1=c0[am];[v][am]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.95[o]',
                           '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '128k', str(OUT / 'audio/act05.mp3')], check=True)
    ver = str(int(dur * 100))
    tl = {'dur': dur, 'tail': TAIL, 'audio': 'audio/act05.mp3?v=' + ver, 'audioVoice': 'audio/act05-voice.mp3?v=' + ver, 'provisional': False, 'marks': M, 'shots': shots}
    (OUT / 'js/timeline.js').write_text('/* build/build.py 生成，别手改 */\nwindow.TIMELINE = ' + json.dumps(tl, ensure_ascii=False, indent=1) +
                                        ';\nif (/[?&]amb=0/.test(location.search)) window.TIMELINE.audio = window.TIMELINE.audioVoice;\n', encoding='utf-8')
    art()

    from fontTools import subset
    page = re.sub(r'<[^>]+>', '', (OUT / 'index.html').read_text(encoding='utf-8'))
    chars = ''.join(sorted(set(''.join(lines) + page + '无著世亲播放暂停重播横屏退出进度 ,.?!，。？、：；“”「」/0123456789:°≈→·\'')))
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']
    f = subset.load_font(str(FONT), opt)
    ss = subset.Subsetter(opt); ss.populate(text=chars); ss.subset(f)
    subset.save_font(f, str(OUT / 'font/kai-subset.woff2'), opt)
    print('总长', dur, '秒；环境声均方根', round(rms, 4))
    for i, s in enumerate(shots):
        print(f'  第 {i+1:02d} 句  {s["n0"]:6.2f} – {s["n1"]:6.2f}   人声 {s["s0"]:6.2f} – {s["s1"]:6.2f}')
    print('\n'.join(report))
    prev = 0.0
    for k in order + ['end']:
        tt = M.get(k, dur); print(f'  {k:6s} {tt:7.2f}  （上一个画面 {tt - prev:5.2f} 秒）'); prev = tt


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == 'cut-n09': cut_n09(Path(sys.argv[2]))
    else: main()
