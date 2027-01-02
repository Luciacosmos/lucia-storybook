"""第四幕的环境声：全部现场合成，不用外面的素材（做法照序幕和第一幕）。
make(dur, M, VOICE, path)：dur 总长秒，M 是 build.py 的 marks()，VOICE 是每句旁白的 [(起, 止)]，path 写出的 wav。
有什么：开头接第三幕结尾傍晚的低音、夜里屋子的底噪和很轻的虫声、年初书架那一镜的一层暖音、
笔尖写字的沙沙声（三行）、三条划线、笔搁在桌上的一响、回想里一层暖的长音、上班路的鸟和树叶（留到第五幕）。旁白时压低。"""
import wave
import numpy as np


def make(dur, M, VOICE, path, joined=False):     # joined：接在第三幕后面（../act00-04/），开头的低音由那边带过来，这里不再起
    SR = 22050; n = int(dur * SR) + SR; rs = np.random.RandomState(20270104); T = np.arange(n) / SR
    def shaped(lo, hi, seed, tilt=0.0):
        r = np.random.RandomState(seed); X = np.fft.rfft(r.randn(n)); f = np.fft.rfftfreq(n, 1 / SR)
        w = 1 / (1 + (lo / np.maximum(f, 1)) ** 6) / (1 + (f / hi) ** 6) * np.maximum(f, 20) ** tilt
        x = np.fft.irfft(X * w, n); return x / (np.abs(x).max() + 1e-9)

    def lfo(rate, seed, lo=0.0, hi=1.0):
        r = np.random.RandomState(seed); k = int(dur * rate) + 4
        y = np.interp(T, np.arange(k) / rate, r.rand(k)); y = np.convolve(y, np.ones(2001) / 2001, 'same'); return lo + (hi - lo) * y

    def env(spans, fade=1.2):
        e = np.zeros(n)
        for a, b, v in spans:
            e = np.maximum(e, v * np.clip((T - (a - fade)) / fade, 0, 1) * np.clip(((b + fade) - T) / fade, 0, 1))
        return e

    def put(x, t, y):
        i = int(t * SR); j = min(n, i + len(y))
        if 0 <= i < n and j > i: x[i:j] += y[:j - i]

    def chirp(f0, f1, d, vib=0.0):
        t = np.arange(int(d * SR)) / SR; f = f0 + (f1 - f0) * t / d + vib * np.sin(2 * np.pi * 28 * t)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.hanning(len(t))

    def bell(f0, d=3.0, dec=1.0):
        t = np.arange(int(d * SR)) / SR; y = 0
        for mul, amp, dc in [(1, 1, 1.6), (2.0, 0.45, 2.4), (3.01, 0.18, 3.6), (4.1, 0.08, 5.0)]:
            y = y + amp * np.sin(2 * np.pi * f0 * mul * t) * np.exp(-dc * dec * t)
        return y * np.minimum(1, t / 0.006) / 1.7

    def pad(f0, d, a=5.0, r=6.0):
        t = np.arange(int(d * SR)) / SR; y = 0
        for mul, amp, rate, ph in [(1, 1.0, 0.05, 0), (1.5, 0.6, 0.07, 1.3), (2, 0.5, 0.04, 2.1), (3, 0.25, 0.06, 0.7), (4, 0.12, 0.09, 2.9)]:
            y = y + amp * np.sin(2 * np.pi * f0 * mul * t + 0.6 * np.sin(2 * np.pi * 0.11 * t + ph)) * (0.55 + 0.45 * np.sin(2 * np.pi * rate * t + ph))
        return y / 2.4 * np.clip(t / a, 0, 1) * np.clip((d - t) / r, 0, 1)

    def step(v=1.0):                                              # 木地板上的一步
        t = np.arange(int(0.16 * SR)) / SR
        return v * (np.sin(2 * np.pi * 140 * t) * np.exp(-t / 0.03) + 0.5 * rs.randn(len(t)) * np.exp(-t / 0.012) * np.minimum(1, t / 0.002))

    def rustle(d=0.5, v=1.0):
        t = np.arange(int(d * SR)) / SR
        return v * rs.randn(len(t)) * np.hanning(len(t)) ** 2 * (0.5 + 0.5 * np.sin(2 * np.pi * 7 * t) ** 2)

    def tick(v=1.0):                                              # 笔搁在桌上
        t = np.arange(int(0.09 * SR)) / SR
        return v * (rs.randn(len(t)) * np.exp(-t / 0.005) * 0.6 + np.sin(2 * np.pi * 1300 * t) * np.exp(-t / 0.015) * 0.4)

    room = shaped(120, 900, 11, -0.3)
    leaves = shaped(1800, 7000, 9) * lfo(0.3, 10, 0.1, 1.0) ** 2
    wind = shaped(90, 700, 5, -0.2) * lfo(0.22, 6, 0.25, 1.0)
    crick = shaped(3800, 5200, 15) * (0.5 + 0.5 * np.sin(2 * np.pi * 17 * T)) ** 4 * lfo(0.5, 16, 0.3, 1.0)      # 夜里的虫
    paper = shaped(2200, 6500, 21)                                                                              # 笔尖在纸上
    birds = np.zeros(n); one = np.zeros(n); pen = np.zeros(n)

    def birdsong(a, b, rate, seed, hi=1.0, v=1.0):
        r = np.random.RandomState(seed); t = a
        while t < b:
            t += r.exponential(1 / rate); f = r.uniform(2400, 4600) * hi; k = r.randint(2, 6); vv = v * r.uniform(0.25, 1.0)
            for j in range(k):
                put(birds, t + j * r.uniform(0.09, 0.16), vv * chirp(f * r.uniform(0.9, 1.1), f * r.uniform(1.05, 1.5), r.uniform(0.05, 0.11), 180))

    def scratch(a, b, strokes, v=1.0):                            # 写字：一小段一小段的沙沙声
        r = np.random.RandomState(int(a * 100)); ts = np.sort(r.uniform(a, b, strokes))
        for t in ts:
            d = r.uniform(0.07, 0.16); i = int(t * SR); m = int(d * SR)
            if i + m < n: pen[i:i + m] += v * r.uniform(0.5, 1.0) * paper[i:i + m] * np.hanning(m)

    def stroke(a, b, v=1.0):                                      # 划线：一长声
        i = int(a * SR); m = int((b - a) * SR)
        if i + m < n: pen[i:i + m] += v * paper[i:i + m] * np.hanning(m) ** 0.6

    if not joined: put(one, 0, 0.5 * pad(98.0, M['d01'] + 4.5, 0.1, 4.5))                      # 接第三幕结尾傍晚的低音，慢慢收掉
    put(one, M['d02'] - 0.8, 0.35 * pad(146.8, M['d03'] - M['d02'] + 1.6, 2.0, 2.0))           # 年初：一层暖音
    scratch(M['w1'], M['w1'] + 1.15, 5); scratch(M['w2'], M['w2'] + 1.75, 9); scratch(M['w3'], M['w3e'], 15)
    stroke(M['k1'], M['k1'] + 0.8); stroke(M['k2'], M['k2'] + 0.95); stroke(M['k3'], M['k3e'])
    put(one, M['d08'] - 0.35, 0.16 * tick(1.0))                                                # 笔搁在桌上
    put(one, M['d09'] - 1.2, 0.5 * pad(130.8, dur - M['d09'] + 1.2 + 1.0, 3.5, 0.1))           # 回想：暖的长音，留到下一幕
    birdsong(M['d10'], dur, 0.5, 71, 1.0, 0.7)
    night = [(M['d01'], M['d02'] - 0.4, 1.0), (M['d03'], M['d09'] - 0.6, 1.0)]
    mix = (0.016 * room * env(night, 1.2)
           + 0.0045 * crick * env(night, 1.8)
           + 0.016 * wind * env([(M['d10'], dur, 0.6)], 1.5)
           + 0.011 * leaves * env([(M['d10'], dur, 0.8)], 1.4)
           + 0.008 * birds + 0.11 * one + 0.02 * pen)
    duck = np.ones(n)
    for a_, b_ in VOICE: duck = np.minimum(duck, 1 - 0.45 * np.clip((T - (a_ - 0.5)) / 0.5, 0, 1) * np.clip(((b_ + 0.6) - T) / 0.6, 0, 1))
    mix *= 2.2 * duck
    m = int(dur * SR); k = int((1.5 if joined else 0.6) * SR); mix[:k] *= np.linspace(0, 1, k)      # 开头淡入；结尾不收（接第五幕）
    mix = np.clip(mix[:m], -0.5, 0.5)
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
    return float(np.sqrt((mix ** 2).mean()))
