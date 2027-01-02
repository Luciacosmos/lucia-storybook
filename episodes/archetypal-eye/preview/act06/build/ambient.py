"""第六幕的环境声：全部现场合成，不用外面的素材（做法照前面几幕）。
make(dur, M, VOICE, path)：dur 总长秒，M 是 build.py 的 marks()，VOICE 是每句旁白的 [(起, 止)]，path 写出的 wav。
有什么：石桥下的流水和鸟、灯塔外的海浪和风、山间高处的风、回忆和梦里一层暖的长音、两幅并置底下一层很轻的长音、
星空的低而空的长音、两枚符号出现时各一声很轻的钟、土星段落低而稳的长音、海王星段落高一点空一点的长音、
夜里屋子的底噪；结尾纸面上的长音留到下一幕。旁白时压低。"""
import wave
import numpy as np


def make(dur, M, VOICE, path, joined=False):     # joined：接在第四幕后面（../act00-05/），开头的长音由那边带过来，这里不再起
    SR = 22050; n = int(dur * SR) + SR; rs = np.random.RandomState(20270106); T = np.arange(n) / SR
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
    water = shaped(500, 4200, 21) * lfo(0.7, 22, 0.55, 1.0)                                                    # 桥下的流水
    sea = shaped(70, 650, 23, -0.2) * lfo(0.13, 24, 0.0, 1.0) ** 2                                             # 灯塔外的海浪，一阵一阵
    wind = shaped(90, 700, 5, -0.2) * lfo(0.22, 6, 0.25, 1.0)
    high = shaped(300, 1600, 7, -0.4) * lfo(0.18, 8, 0.3, 1.0)                                                 # 高处的风
    crick = shaped(3800, 5200, 15) * (0.5 + 0.5 * np.sin(2 * np.pi * 17 * T)) ** 4 * lfo(0.5, 16, 0.3, 1.0)      # 夜里的虫
    birds = np.zeros(n); one = np.zeros(n)

    def birdsong(a, b, rate, seed, hi=1.0, v=1.0):
        r = np.random.RandomState(seed); t = a
        while t < b:
            t += r.exponential(1 / rate); f = r.uniform(2400, 4600) * hi; k = r.randint(2, 6); vv = v * r.uniform(0.25, 1.0)
            for j in range(k):
                put(birds, t + j * r.uniform(0.09, 0.16), vv * chirp(f * r.uniform(0.9, 1.1), f * r.uniform(1.05, 1.5), r.uniform(0.05, 0.11), 180))

    if not joined: put(one, 0, 0.45 * pad(98.0, M['f01b'] + 3.0, 0.1, 3.0))                     # 接第五幕结尾纸面上的长音，慢慢收掉
    put(one, M['f05'] - 0.8, 0.46 * pad(130.8, M['f07a'] - M['f05'] + 2.0, 2.5, 2.5))           # 记忆和梦：暖的长音
    put(one, M['f08'] - 0.5, 0.42 * pad(110.0, M['f09m'] - M['f08'] + 2.5, 3.5, 3.5))           # 两幅并置：一层很轻的长音
    put(one, M['f09m'] - 0.5, 0.40 * pad(82.4, M['pap'] - M['f09m'] + 2.5, 5.0, 4.0))           # 星空：低而空
    put(one, M['g1'], 0.30 * bell(196.0, 4.0, 0.8)); put(one, M['g2'], 0.30 * bell(293.7, 4.0, 0.8))   # 两枚符号各一声很轻的钟
    put(one, M['pap'] - 0.5, 0.40 * pad(98.0, M['f15'] - M['pap'] + 2.0, 3.0, 3.0))             # 土星：低而稳
    put(one, M['f15'] - 0.5, 0.36 * pad(146.8, M['f19'] - M['f15'] + 2.5, 3.5, 4.0))            # 海王星：高一点、空一点
    put(one, M['f19'] - 0.5, 0.42 * pad(98.0, dur - M['f19'] + 1.5, 4.0, 0.1)); put(one, M['f19'] + 1.0, 0.22 * pad(146.8, dur - M['f19'], 5.0, 0.1))   # 两个音叠在一起，留到下一幕
    birdsong(M['f01b'], M['f03'], 0.45, 71, 1.0, 0.7); birdsong(M['f07a'], M['f07b'], 0.5, 57, 0.95, 0.7); birdsong(M['f13b'], M['f13c'], 0.6, 59, 1.0, 0.6)
    river = [(M['f01b'] + 0.5, M['f03'] - 0.4, 0.9), (M['f07a'], M['f07b'] - 0.2, 0.7), (M['f13b'], M['f13c'] - 0.1, 0.7)]
    light = [(M['f03'], M['f04'] - 0.4, 1.0)]
    mount = [(M['f04'], M['f05'] - 0.3, 1.0), (M['f09m'], M['f09p'], 0.8)]
    night = [(M['f07c'], M['f08'] - 0.3, 0.9), (M['f13c'], M['f14'] - 0.2, 0.8), (M['f18'], M['f19'] - 0.5, 0.8)]
    office = [(M['f07b'], M['f07c'] - 0.2, 0.9), (M['f13a'], M['f13b'] - 0.1, 0.7)]
    mix = (0.016 * room * env(office + night, 0.8)
           + 0.004 * crick * env([(M['f07c'], M['f08'] - 0.3, 0.8), (M['f18'], M['f19'] - 0.8, 0.6)], 1.4)
           + 0.010 * water * env(river, 1.0)
           + 0.030 * sea * env(light, 1.5) + 0.010 * wind * env(light + river, 1.3)
           + 0.016 * high * env(mount, 2.0)
           + 0.007 * birds + 0.11 * one)
    duck = np.ones(n)
    for a_, b_ in VOICE: duck = np.minimum(duck, 1 - 0.45 * np.clip((T - (a_ - 0.5)) / 0.5, 0, 1) * np.clip(((b_ + 0.6) - T) / 0.6, 0, 1))
    mix *= 2.2 * duck
    m = int(dur * SR); k = int((1.5 if joined else 0.6) * SR); mix[:k] *= np.linspace(0, 1, k)      # 开头淡入；结尾不收（接制作第六幕）
    mix = np.clip(mix[:m], -0.5, 0.5)
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
    return float(np.sqrt((mix ** 2).mean()))
