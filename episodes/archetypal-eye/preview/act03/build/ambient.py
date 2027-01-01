"""第三幕的环境声：全部现场合成，不用外面的素材（做法照序幕和第一幕）。
make(dur, M, VOICE, path)：dur 总长秒，M 是 build.py 的 marks()，VOICE 是每句旁白的 [(起, 止)]，path 写出的 wav。
有什么：开头接第二幕空房里的树叶和低音、夏天院门口的鸟和树叶、办公室的底噪、街口的风和鸟、
钥匙很轻的一响、回忆里一层暖的长音、修灯的螺丝刀轻响、夜里的虫声、结尾傍晚的长音（留到第四幕）。旁白时压低。"""
import wave
import numpy as np


def make(dur, M, VOICE, path, joined=False):     # joined：接在第二幕后面（../act00-03/），开头慢一点淡入，和那边的结尾交叠
    SR = 22050; n = int(dur * SR) + SR; rs = np.random.RandomState(20270103); T = np.arange(n) / SR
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
    wind = shaped(90, 700, 5, -0.2) * lfo(0.22, 6, 0.25, 1.0)
    leaves = shaped(1800, 7000, 9) * lfo(0.3, 10, 0.1, 1.0) ** 2
    crick = shaped(3800, 5200, 15) * (0.5 + 0.5 * np.sin(2 * np.pi * 17 * T)) ** 4 * lfo(0.5, 16, 0.3, 1.0)      # 夜里的虫
    birds = np.zeros(n); one = np.zeros(n)

    def birdsong(a, b, rate, seed, hi=1.0, v=1.0):
        r = np.random.RandomState(seed); t = a
        while t < b:
            t += r.exponential(1 / rate); f = r.uniform(2400, 4600) * hi; k = r.randint(2, 6); vv = v * r.uniform(0.25, 1.0)
            for j in range(k):
                put(birds, t + j * r.uniform(0.09, 0.16), vv * chirp(f * r.uniform(0.9, 1.1), f * r.uniform(1.05, 1.5), r.uniform(0.05, 0.11), 180))

    def jingle(v=1.0):                                            # 钥匙碰一下
        y = np.zeros(int(0.7 * SR))
        for k, f in enumerate((3100, 4300, 5200, 3700)):
            t = np.arange(int(0.35 * SR)) / SR; i = int((0.03 + 0.07 * k + 0.02 * rs.rand()) * SR)
            y[i:i + len(t)] += v * (0.5 + 0.5 * rs.rand()) * np.sin(2 * np.pi * f * t) * np.exp(-t / 0.05)
        return y / 2

    put(one, 0, 0.45 * pad(92.5, M['c01'] + 3.0, 0.1, 4.0))                                   # 接第二幕结尾的低音，慢慢收掉
    put(one, M['c04'] + 0.5, 0.10 * jingle()); put(one, M['give'] + 0.2, 0.13 * jingle()); put(one, M['give'] + 0.75, 0.07 * jingle())
    put(one, M['past'] - 1.0, 0.55 * pad(130.8, M['c09'] - M['past'] + 2.0, 4.0, 3.5))        # 回忆：一层暖的长音
    for k in range(3): put(one, M['c07'] + 1.2 + 1.7 * k, 0.10 * tick(0.8))                    # 螺丝刀
    put(one, M['c10'] + 0.5, 0.5 * pad(98.0, dur - M['c10'] - 0.5 + 1.0, 4.0, 0.1))            # 傍晚：低音留到下一幕
    birdsong(0, M['c02'] - 0.5, 0.7, 53); birdsong(M['c03'], M['past'], 0.45, 57, 0.95, 0.8)
    birdsong(M['past'], M['c07'], 0.3, 59, 1.05, 0.5); birdsong(M['c09'], M['dusk'], 0.35, 61, 0.9, 0.6)
    mix = (0.018 * room * env([(M['c02'], M['c03'] - 0.3, 1.0), (M['c07'], M['c09'] - 0.5, 0.6)], 1.0)
           + 0.018 * wind * env([(M['c03'], M['c06'], 0.7), (M['c09'], dur, 0.6)], 1.5)
           + 0.012 * leaves * env([(0, M['c02'] - 0.6, 1.0), (M['c03'], M['c07'] - 0.3, 0.7), (M['c09'], dur, 0.8)], 1.4)
           + 0.006 * crick * env([(M['c08'] + 0.5, M['c09'] - 0.8, 1.0)], 1.5)
           + 0.008 * birds + 0.11 * one)
    duck = np.ones(n)
    for a_, b_ in VOICE: duck = np.minimum(duck, 1 - 0.45 * np.clip((T - (a_ - 0.5)) / 0.5, 0, 1) * np.clip(((b_ + 0.6) - T) / 0.6, 0, 1))
    mix *= 2.2 * duck
    m = int(dur * SR); k = int((3.5 if joined else 0.6) * SR); mix[:k] *= np.linspace(0, 1, k)      # 开头淡入（接第二幕）；结尾不收（接第四幕）
    mix = np.clip(mix[:m], -0.5, 0.5)
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
    return float(np.sqrt((mix ** 2).mean()))
