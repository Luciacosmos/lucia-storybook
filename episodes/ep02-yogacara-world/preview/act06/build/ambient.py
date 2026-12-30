"""第六幕的环境声：全部现场合成（做法照第五幕），不用外面的素材。
make(dur, M, VOICE, path)：dur 总长秒，M 是 build.py 的 marks()，VOICE 是每句旁白的 [(起, 止)]，path 写出的 wav。
有什么：河水和虫鸣（接第五幕，一头一尾和几处回到河边）、室内的底噪、秋天的风和树叶、鸟、
街市的人声 → 雨（21–24，雨点打在石板和篷布上）、掌心那一滴（M.drop）、山谷的风、夜里的虫、
苹果离枝的一下、落地的一声闷响、片尾一个很长的低音和三记钟。旁白时压低。"""
import wave
import numpy as np


def make(dur, M, VOICE, path):
    SR = 22050; n = int(dur * SR) + SR; rs = np.random.RandomState(20261230); T = np.arange(n) / SR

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

    # 鸟：白天的几处；夜里只有虫
    birdsong(M['t06a'], M['t08a'] - 1, 0.35, 51, 0.9); birdsong(M['t08b'], M['t09b'], 1.1, 52); birdsong(M['t14a'], M['t15'], 0.9, 53)
    birdsong(M['t16'], M['t18a'], 0.8, 54, 1.1); birdsong(M['t19'], M['t20'] + 1.5, 0.9, 55); birdsong(M['t31a'], M['t32b'], 0.6, 56, 0.9)
    birdsong(M['t38'], M['t39c'], 0.9, 57, 1.05); birdsong(M['t39d'], M['t43'] - 2, 0.8, 58)
    crickets(0, M['t06a'], 61); crickets(M['t08a'], M['t08b'], 62); crickets(M['t09b'], M['t11'], 63); crickets(M['t23'] - 1, M['t24'] + 1, 68)
    crickets(M['pull6'], M['t29a'], 64); crickets(M['t29b'], M['t31a'], 65); crickets(M['t32b'], M['t38'], 66); crickets(M['t43'] - 1, M['dark'], 67)
    # 一声一声的
    put(one, M['title'] - 0.2, 0.55 * bell(196, 7)); put(one, M['sutra'] + 0.2, 0.45 * bell(196, 7))
    put(one, M['drop'], 1.3 * drip(700))
    r = np.random.RandomState(71); t = M['t16'] + 1.0
    while t < M['inner']: put(one, t, r.uniform(0.1, 0.24) * drip(r.uniform(900, 1500))); t += r.uniform(1.0, 2.4)      # 木廊外零星的雨点
    t = M['t21']
    while t < M['t25']:                                                                                        # 雨点打在篷布和石板上
        tt = np.arange(int(0.05 * SR)) / SR; f = r.uniform(180, 520)
        put(taps, t, r.uniform(0.2, 1.0) * (np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.012) + 0.4 * r.randn(len(tt)) * np.exp(-tt / 0.004))); t += r.exponential(0.055)
    t = M['t19'] + 0.4
    while t < M['t20']:                                                                                        # 石板街上的脚步
        tt = np.arange(int(0.09 * SR)) / SR; put(one, t, 0.4 * np.sin(2 * np.pi * 95 * tt) * np.exp(-tt / 0.02) + 0.1 * rs.randn(len(tt)) * np.exp(-tt / 0.006)); t += r.uniform(0.5, 0.62)
    put(one, M['dropA'], 0.7 * snap()); put(one, M['landed'], 1.5 * thud()); put(one, M['landed'] + 0.36, 0.5 * thud(95, 0.3)); put(one, M['landed'] + 0.58, 0.2 * thud(105, 0.2))
    put(one, M['pull8'], 0.9 * pad(98, M['card'] + 3 - M['pull8']))
    put(one, M['stars'], 0.6 * bell(196)); put(one, M['lines'], 0.5 * bell(261.6)); put(one, M['dark'] - 1.0, 0.55 * bell(147))
    # 一阵一阵的风：苹果离枝之前、续落之时
    gust = np.zeros(n)
    for a, v in ((M['wind'], 1.0), (M['dropA'] - 1.1, 1.4), (M['resume'] - 0.4, 1.3), (M['t45'] + 2, 0.8)):
        gust += v * np.exp(-((T - a - 0.9) / 0.9) ** 2)
    night = [(M['t32b'], M['t38'], 1.0), (M['t43'] - 1, M['dark'], 1.0)]
    mix = (0.050 * water * env([(0, M['t06a'], 1.0), (M['t10'], M['t11'], 0.6), (M['t23'] - 0.5, M['t24'] + 0.5, 0.9), (M['pull6'] + 2, M['t29a'], 0.7), (M['t30'], M['t31a'], 0.6)], 1.6)
           + 0.045 * wind * (env([(M['t08a'], M['t11'], 0.7), (M['t14a'], M['t15'], 0.6), (M['t16'], M['t18a'], 1.3), (M['t38'], M['t43'] - 1, 0.7)] + night, 1.4) + 1.6 * gust)
           + 0.016 * leaves * (env([(M['t08b'], M['t09b'], 1.0), (M['t14a'], M['t15'], 1.3), (M['t31a'], M['t32b'], 0.5), (M['t39a'], M['t39b'], 1.0)] + night, 1.4) + 2.4 * gust)
           + 0.020 * room * env([(M['t06a'], M['t08a'], 0.8), (M['t11'], M['t14a'], 0.8), (M['t18a'], M['t19'], 1.0), (M['t25'], M['pull6'], 1.0), (M['t31a'], M['t32a'], 0.8)], 1.0)
           + 0.022 * murmur * env([(M['t07a'], M['t08a'], 0.7), (M['t19'], M['t21'], 1.0), (M['t24'] + 2, M['t25'], 0.5)], 1.0)
           + 0.046 * rain * env([(M['t20'] + 1.5, M['t21'], 0.25), (M['t21'], M['t25'] - 0.4, 1.0), (M['t39c'] + 1.6, M['t39d'], 0.6)], 0.8)
           + 0.020 * taps * env([(M['t21'], M['t23'], 1.0), (M['t23'], M['t24'], 0.3), (M['t24'], M['t25'] - 0.4, 1.0)], 0.6)
           + 0.010 * birds + 0.006 * crick + 0.11 * one)
    duck = np.ones(n)                                              # 旁白时压低，句间和无旁白的画面里放开
    for a_, b_ in VOICE: duck = np.minimum(duck, 1 - 0.45 * np.clip((T - (a_ - 0.5)) / 0.5, 0, 1) * np.clip(((b_ + 0.6) - T) / 0.6, 0, 1))
    mix *= 2.2 * duck
    k = int(4.0 * SR); m = int(dur * SR); mix[m - k:m] *= np.linspace(1, 0, k)   # 一集的结尾：收到零
    mix = np.clip(mix[:m], -0.5, 0.5)
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
    return float(np.sqrt((mix ** 2).mean()))
