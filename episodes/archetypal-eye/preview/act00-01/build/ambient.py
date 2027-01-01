"""序幕 + 第一幕的环境声：全部现场合成（做法照原第二集第六幕），不用外面的素材。
make(dur, M, VOICE, path)：dur 总长秒，M 是 build.py 的 marks()，VOICE 是每句旁白的 [(起, 止)]，path 写出的 wav。
有什么：夜里的虫和河水（山坡、桥、河谷）、傍晚街角的风和落叶、书房和办公室的底噪、翻页的一声、
进城时一个很长的低音和一记钟、雾里城市很低的车流声、会议室的人声、晴天街上的鸟和树叶、结尾的低音。旁白时压低。"""
import wave
import numpy as np


def make(dur, M, VOICE, path):
    SR = 22050; n = int(dur * SR) + SR; rs = np.random.RandomState(20270101); T = np.arange(n) / SR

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
        if 0 <= i < n and j > i: x[i:j] += y[:j - i]

    water = shaped(400, 2600, 1) * lfo(0.5, 2, 0.55, 1.0) + 0.35 * shaped(1500, 6000, 3) * lfo(1.4, 4, 0.2, 1.0)
    wind = shaped(90, 700, 5, -0.2) * lfo(0.22, 6, 0.25, 1.0)
    leaves = shaped(1800, 7000, 9) * lfo(0.3, 10, 0.1, 1.0) ** 2
    room = shaped(120, 900, 11, -0.3)
    murmur = sum(shaped(lo, hi, 20 + k) * (0.35 + 0.65 * np.abs(np.sin(2 * np.pi * rt * T + ph))) * lfo(0.6, 30 + k, 0.2, 1.0)
                 for k, (lo, hi, rt, ph) in enumerate([(220, 900, 1.9, 0), (300, 1300, 2.6, 1.1), (180, 700, 1.5, 2.3), (400, 1600, 3.1, 0.7)])) / 2.4
    rain = shaped(1400, 8000, 41, 0.15) * lfo(0.4, 42, 0.7, 1.0) + 0.5 * shaped(300, 1500, 43) * lfo(0.3, 44, 0.5, 1.0)

    def chirp(f0, f1, d, vib=0.0):
        t = np.arange(int(d * SR)) / SR; f = f0 + (f1 - f0) * t / d + vib * np.sin(2 * np.pi * 28 * t)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.hanning(len(t))
    birds = np.zeros(n); crick = np.zeros(n); one = np.zeros(n); taps = np.zeros(n)

    def birdsong(a, b, rate, seed, hi=1.0):
        r = np.random.RandomState(seed); t = a
        while t < b:
            t += r.exponential(1 / rate); f = r.uniform(2400, 4600) * hi; k = r.randint(2, 6); v = r.uniform(0.25, 1.0)
            for j in range(k):
                put(birds, t + j * r.uniform(0.09, 0.16), v * chirp(f * r.uniform(0.9, 1.1), f * r.uniform(1.05, 1.5), r.uniform(0.05, 0.11), 180))

    def crickets(a, b, seed):
        r = np.random.RandomState(seed); t = a
        while t < b:
            f = r.uniform(3900, 4500); t += r.uniform(0.5, 1.4)
            for j in range(r.randint(3, 7)): put(crick, t + j * 0.055, 0.6 * chirp(f, f, 0.03))

    def bell(f0, d=9.0):
        t = np.arange(int(d * SR)) / SR; y = 0
        for mul, amp, dec in [(0.5, 0.5, 0.3), (1, 1, 0.42), (1.19, 0.5, 0.6), (1.56, 0.35, 0.8), (2.0, 0.45, 1.0), (2.51, 0.2, 1.5), (3.01, 0.15, 2.1), (4.1, 0.08, 3.0)]:
            y = y + amp * np.sin(2 * np.pi * f0 * mul * t) * np.exp(-dec * t)
        return y * np.minimum(1, t / 0.008) / 2.6

    def drip(f=760.0, v=1.0):                                    # 水滴：一个往上滑的短音 + 很轻的一声
        t = np.arange(int(0.22 * SR)) / SR; f_ = f * (1 + 1.4 * np.minimum(1, t / 0.05))
        return v * (np.sin(2 * np.pi * np.cumsum(f_) / SR) * np.exp(-t / 0.045) + 0.25 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.02))

    def thud(f=82.0, d=0.5, v=1.0):                               # 闷响：往下滑的低音 + 一点草的窸窣
        t = np.arange(int(d * SR)) / SR; f_ = f * (1 + 0.9 * np.exp(-t / 0.03))
        return v * (np.sin(2 * np.pi * np.cumsum(f_) / SR) * np.exp(-t / 0.09) + 0.3 * rs.randn(len(t)) * np.exp(-t / 0.03) * np.minimum(1, t / 0.004))

    def snap(v=1.0):                                              # 果柄离枝：很短的一声脆响
        t = np.arange(int(0.08 * SR)) / SR
        return v * (rs.randn(len(t)) * np.exp(-t / 0.006) * 0.7 + np.sin(2 * np.pi * 1900 * t) * np.exp(-t / 0.012) * 0.5)

    def pad(f0, d):                                               # 很长的低音：几个泛音慢慢进出
        t = np.arange(int(d * SR)) / SR; y = 0
        for k, (mul, amp, rate, ph) in enumerate([(1, 1.0, 0.05, 0), (1.5, 0.6, 0.07, 1.3), (2, 0.5, 0.04, 2.1), (3, 0.25, 0.06, 0.7), (4, 0.12, 0.09, 2.9)]):
            y = y + amp * np.sin(2 * np.pi * f0 * mul * t + 0.6 * np.sin(2 * np.pi * 0.11 * t + ph)) * (0.55 + 0.45 * np.sin(2 * np.pi * rate * t + ph))
        return y / 2.4 * np.clip(t / 5.0, 0, 1) * np.clip((d - t) / 6.0, 0, 1)


    def rustle(d=0.55, v=1.0):                                    # 翻一页纸
        t = np.arange(int(d * SR)) / SR
        return v * rs.randn(len(t)) * np.hanning(len(t)) ** 2 * (0.5 + 0.5 * np.sin(2 * np.pi * 7 * t) ** 2)
    city = shaped(60, 420, 81, -0.4) * lfo(0.18, 82, 0.5, 1.0)     # 远处的车流：很低的一层

    crickets(0, M['p02'], 61); crickets(M['p03'] - 0.5, M['p04'], 62); crickets(M['p07a'], M['p08'], 63)
    crickets(M['p09'], M['p10'], 64); crickets(M['p11a'], M['push'] + 1.5, 65)
    birdsong(M['p02'], M['p03'] - 1, 0.3, 51, 0.85); birdsong(M['a04'], M['a06'], 0.45, 52, 0.95); birdsong(M['a10'], M['a11'] - 0.5, 1.0, 53)
    put(one, M['p12a'] + 0.5, 0.5 * rustle())
    put(one, M['p08'], 0.8 * pad(110, M['p09'] - M['p08'] + 2))
    put(one, M['push'] - 0.5, 0.9 * pad(98, M['a02'] - M['push'] + 2)); put(one, M['a01'] - 0.2, 0.5 * bell(196, 8))
    put(one, M['tower'] - 1.0, 0.9 * pad(87.3, dur - M['tower'] + 1.0))
    night = [(0, M['p02'], 1.0), (M['p03'] - 0.5, M['p04'], 0.8), (M['p07a'], M['p08'], 1.0), (M['p09'], M['p10'], 1.0), (M['p11a'], M['push'] + 1.0, 1.0)]
    indoor = [(M['p04'], M['p07a'], 0.9), (M['p10'], M['p11a'], 0.9), (M['a01'], M['a10'], 0.8), (M['a11'], dur, 0.8)]
    mix = (0.040 * water * env([(0, M['p02'], 0.6), (M['p03'] - 0.5, M['p04'], 1.0), (M['p07b'], M['p08'], 0.9), (M['p09'], M['p10'], 1.0), (M['p11a'], M['p12a'], 0.5)], 1.6)
           + 0.040 * wind * env(night + [(M['p02'], M['p03'] - 0.5, 0.9), (M['a10'], M['a11'], 0.5)], 1.4)
           + 0.014 * leaves * env([(M['p02'], M['p03'] - 0.5, 1.0), (M['p07a'], M['p07b'], 0.6), (M['a10'], M['a11'], 1.0)], 1.4)
           + 0.018 * room * env(indoor, 1.0)
           + 0.030 * city * env([(M['a01'] - 1.5, M['a04'], 1.0), (M['a10'], M['a11'], 0.8), (M['a11'], dur, 1.0)], 1.6)
           + 0.018 * murmur * env([(M['a06'], M['a07'], 1.0)], 0.7)
           + 0.009 * birds + 0.006 * crick + 0.11 * one)
    duck = np.ones(n)                                              # 旁白时压低，句间和无旁白的画面里放开
    for a_, b_ in VOICE: duck = np.minimum(duck, 1 - 0.45 * np.clip((T - (a_ - 0.5)) / 0.5, 0, 1) * np.clip(((b_ + 0.6) - T) / 0.6, 0, 1))
    mix *= 2.2 * duck
    m = int(dur * SR); k = int(1.5 * SR); mix[:k] *= np.linspace(0, 1, k)      # 开头淡入；结尾不收（接第二幕）
    mix = np.clip(mix[:m], -0.5, 0.5)
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
    return float(np.sqrt((mix ** 2).mean()))
