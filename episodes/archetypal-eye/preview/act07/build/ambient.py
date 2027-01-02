"""第七幕的环境声：全部现场合成，不用外面的素材（做法照前面几幕）。
make(dur, M, VOICE, path)：dur 总长秒，M 是 build.py 的 marks()，VOICE 是每句旁白的 [(起, 止)]，path 写出的 wav。
有什么：纸面上的长音（接第六幕结尾）、半径和红虚线出现时各一声很轻的钟、走廊和办公室的底噪、街上的风和鸟、
夜里屋子的底噪和虫声、三联画三格换画时各一声不同音高的钟（同一段旋律，不同的乐器）、夜窗底下低而空的长音，
转向窗外灯火时加一层高一点的音；结尾不收（留给第八幕）。旁白时压低。"""
import wave
import numpy as np


def make(dur, M, VOICE, path, joined=False):     # joined：接在第四幕后面（../act00-05/），开头的长音由那边带过来，这里不再起
    SR = 22050; n = int(dur * SR) + SR; rs = np.random.RandomState(20270107); T = np.arange(n) / SR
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
    crick = shaped(3800, 5200, 15) * (0.5 + 0.5 * np.sin(2 * np.pi * 17 * T)) ** 4 * lfo(0.5, 16, 0.3, 1.0)      # 夜里的虫
    birds = np.zeros(n); one = np.zeros(n)

    def birdsong(a, b, rate, seed, hi=1.0, v=1.0):
        r = np.random.RandomState(seed); t = a
        while t < b:
            t += r.exponential(1 / rate); f = r.uniform(2400, 4600) * hi; k = r.randint(2, 6); vv = v * r.uniform(0.25, 1.0)
            for j in range(k):
                put(birds, t + j * r.uniform(0.09, 0.16), vv * chirp(f * r.uniform(0.9, 1.1), f * r.uniform(1.05, 1.5), r.uniform(0.05, 0.11), 180))

    if not joined:                                                                                # 接第六幕结尾纸面上的两个长音
        put(one, 0, 0.42 * pad(98.0, M['hole'] + 2.0, 0.1, 4.0)); put(one, 0, 0.22 * pad(146.8, M['hsq'] + 1.0, 0.1, 5.0))
    else:
        put(one, 2.0, 0.42 * pad(98.0, M['hole'], 3.0, 4.0)); put(one, 2.0, 0.22 * pad(146.8, M['hsq'] - 1.0, 3.0, 5.0))
    put(one, M['hang'], 0.24 * bell(293.7, 4.0, 0.8)); put(one, M['hang'] + 0.5, 0.24 * bell(196.0, 4.0, 0.8))   # 两条半径
    put(one, M['hsq'] + 0.5, 0.26 * bell(246.9, 4.5, 0.7))                                                       # 四分相
    put(one, M['h08'] - 0.5, 0.40 * pad(110.0, M['h10f'] - M['h08'] + 2.0, 3.5, 3.5))            # 三联画：一层很轻的长音
    put(one, M['h9a'], 0.34 * bell(220.0, 4.5, 0.7)); put(one, M['h9b'], 0.34 * bell(329.6, 4.5, 0.7)); put(one, M['h9c'] + 0.3, 0.30 * bell(440.0, 5.5, 0.55))   # 三格各一声，同一个和弦里的三个音
    put(one, M['h13x'] - 2.0, 0.42 * pad(82.4, dur - M['h13x'] + 3.5, 5.0, 0.1))                 # 夜窗：低而空，留到下一幕
    for k in ('h13b', 'h14b'): put(one, M[k] - 0.8, 0.20 * pad(164.8, 6.0, 2.0, 3.0))            # 转向窗外的灯火：高一点的一层
    put(one, M['h15'] - 1.0, 0.20 * pad(123.5, dur - M['h15'] + 2.5, 4.0, 0.1))                  # 两层同时可辨：再叠一个音
    birdsong(M['h06'], M['h07'] - 0.5, 0.5, 71, 1.0, 0.7); birdsong(M['h12b'], M['h13'] - 0.5, 0.45, 57, 0.95, 0.6)
    office = [(M['hole'] + 1.0, M['h06'] - 0.3, 0.9), (M['h12'], M['h12b'] - 0.2, 0.9)]
    street = [(M['h06'], M['h07'] - 0.4, 0.9), (M['h12b'], M['h13'] - 0.4, 0.8)]
    night = [(M['h07'], M['h08'] - 0.3, 0.8), (M['h10'] + 1.0, M['h12'] - 0.3, 0.8), (M['h13'], dur + 2, 0.8)]
    mix = (0.016 * room * env(office + night, 0.8)
           + 0.004 * crick * env([(M['h07c'], M['h08'] - 0.5, 0.6), (M['h11'], M['h12'] - 0.5, 0.6), (M['h13'], dur + 2, 0.7)], 1.4)
           + 0.011 * wind * env(street, 1.3)
           + 0.007 * birds + 0.11 * one)
    duck = np.ones(n)
    for a_, b_ in VOICE: duck = np.minimum(duck, 1 - 0.45 * np.clip((T - (a_ - 0.5)) / 0.5, 0, 1) * np.clip(((b_ + 0.6) - T) / 0.6, 0, 1))
    mix *= 2.2 * duck
    m = int(dur * SR); k = int((1.5 if joined else 0.6) * SR); mix[:k] *= np.linspace(0, 1, k)      # 开头淡入；结尾不收（接制作第八幕）
    mix = np.clip(mix[:m], -0.5, 0.5)
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
    return float(np.sqrt((mix ** 2).mean()))
