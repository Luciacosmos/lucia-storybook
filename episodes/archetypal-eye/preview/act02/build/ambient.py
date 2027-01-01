"""第二幕的环境声：全部现场合成，不用外面的素材（做法照序幕和第一幕）。
make(dur, M, VOICE, path)：dur 总长秒，M 是 build.py 的 marks()，VOICE 是每句旁白的 [(起, 止)]，path 写出的 wav。
有什么：开头接第一幕结尾的低音和雾里的车流、隔着玻璃的人声、电梯的一声「叮」、办公楼的底噪、走廊里的脚步、
窗外很淡的鸟和树叶（夏天的下午）、翻纸和搁笔的轻响、岔路口一个悬着的长音、冬天窗外的风、结尾空房里的树叶和低音。旁白时压低。"""
import wave
import numpy as np


def make(dur, M, VOICE, path, joined=False):     # joined：接在第一幕后面（../act00-02/），开头的低音和车流由第一幕那边带过来
    SR = 22050; n = int(dur * SR) + SR; rs = np.random.RandomState(20270102); T = np.arange(n) / SR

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
    city = shaped(60, 420, 81, -0.4) * lfo(0.18, 82, 0.5, 1.0)
    wind = shaped(90, 700, 5, -0.2) * lfo(0.22, 6, 0.25, 1.0)
    leaves = shaped(1800, 7000, 9) * lfo(0.3, 10, 0.1, 1.0) ** 2
    murmur = sum(shaped(lo, hi, 20 + k) * (0.35 + 0.65 * np.abs(np.sin(2 * np.pi * rt * T + ph))) * lfo(0.6, 30 + k, 0.2, 1.0)
                 for k, (lo, hi, rt, ph) in enumerate([(180, 520, 1.9, 0), (220, 600, 2.6, 1.1), (160, 480, 1.5, 2.3)])) / 2.0      # 隔着玻璃，高频少
    birds = np.zeros(n); one = np.zeros(n)

    def birdsong(a, b, rate, seed, hi=1.0, v=1.0):
        r = np.random.RandomState(seed); t = a
        while t < b:
            t += r.exponential(1 / rate); f = r.uniform(2400, 4600) * hi; k = r.randint(2, 6); vv = v * r.uniform(0.25, 1.0)
            for j in range(k):
                put(birds, t + j * r.uniform(0.09, 0.16), vv * chirp(f * r.uniform(0.9, 1.1), f * r.uniform(1.05, 1.5), r.uniform(0.05, 0.11), 180))

    if not joined: put(one, 0, 0.4 * pad(87.3, M['b01e'] + 1.0, 0.1, 5.0))                            # 接第一幕结尾的低音，慢慢收掉
    put(one, M['b02'] + 0.9, 0.16 * bell(784, 2.5)); put(one, M['b02'] + 1.25, 0.13 * bell(622, 2.5))     # 电梯「叮—咚」
    t = M['b03'] + 0.4; k = 0                                                           # 走远
    while t < M['b03b'] - 0.2: put(one, t, step(0.22 * max(0.25, 1 - k * 0.12))); t += 0.56; k += 1
    t = M['b03b'] + 0.3; k = 0                                                          # 走回来
    while t < M['b04'] - 0.8: put(one, t, step(0.12 + 0.03 * min(k, 6))); t += 0.52; k += 1
    put(one, M['b04'] + 0.5, 0.25 * rustle()); put(one, M['b05'] + 0.5, 0.3 * tick()); put(one, M['b05'] + 1.1, 0.2 * rustle(0.4))
    put(one, M['fork0'] - 1.0, 0.6 * pad(103.8, M['b07'] - M['fork0'] + 2.5, 3.0, 4.0))  # 岔路口：一个悬着的长音
    put(one, M['b08'] + 1.0, 0.45 * pad(92.5, dur - M['b08'] - 1.0 + 1.0, 4.0, 0.1))       # 空房：低音留到下一幕
    birdsong(M['b03'], M['b07'] - 1.0, 0.28, 51, 0.9, 0.6); birdsong(M['b08'] - 0.5, dur, 0.7, 53)
    mix = ((0 if joined else 0.030) * city * env([(0, M['b01'] + 1.0, 1.0)], 1.8)
           + 0.018 * room * env([(M['b01'], dur, 0.9)], 1.5)
           + 0.016 * murmur * env([(M['b01'] + 0.5, M['b02'] - 0.5, 1.0), (M['b02'], M['b02b'], 0.5)], 1.0)
           + 0.022 * wind * env([(M['b07'], M['b08'] - 0.6, 1.0)], 1.5)
           + 0.012 * leaves * env([(M['b03'], M['b07'] - 1.0, 0.45), (M['b08'], dur, 1.0)], 1.6)
           + 0.008 * birds + 0.11 * one)
    duck = np.ones(n)
    for a_, b_ in VOICE: duck = np.minimum(duck, 1 - 0.45 * np.clip((T - (a_ - 0.5)) / 0.5, 0, 1) * np.clip(((b_ + 0.6) - T) / 0.6, 0, 1))
    mix *= 2.2 * duck
    m = int(dur * SR); k = int(0.6 * SR); mix[:k] *= np.linspace(0, 1, k)      # 开头很快淡入（接第一幕）；结尾不收（接第三幕）
    mix = np.clip(mix[:m], -0.5, 0.5)
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
    return float(np.sqrt((mix ** 2).mean()))
