"""第八幕的环境声：全部现场合成，不用外面的素材（做法照前面几幕）。
make(dur, M, VOICE, path)：dur 总长秒，M 是 build.py 的 marks()，VOICE 是每句旁白的 [(起, 止)]，path 写出的 wav。
有什么：夜窗底下低而空的长音（接第七幕结尾），圆收拢时收掉；纸上的星图一声轻钟；办公室的底噪、街上的风和鸟、夜里屋子的底噪和虫声；
两只手并排时左右各一声钟（同一个和弦里的两个音），静留的 5 秒里只剩一层很轻的长音；银幕前低低的一层；
退回书页时纸的沙沙声、合书的一声轻响；山坡上的夜风和虫声；片名出来时一个和弦，最后慢慢收掉。旁白时压低。"""
import wave
import numpy as np


def make(dur, M, VOICE, path, joined=False):     # joined：接在第七幕后面（../act00-08/），开头的长音由那边带过来，这里不再起
    SR = 22050; n = int(dur * SR) + SR; rs = np.random.RandomState(20270108); T = np.arange(n) / SR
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

    def rustle(d=0.5, v=1.0):
        t = np.arange(int(d * SR)) / SR
        return v * rs.randn(len(t)) * np.hanning(len(t)) ** 2 * (0.5 + 0.5 * np.sin(2 * np.pi * 7 * t) ** 2)

    def thud(v=1.0):                                              # 合上书
        t = np.arange(int(0.22 * SR)) / SR
        return v * (np.sin(2 * np.pi * 95 * t) * np.exp(-t / 0.045) + 0.35 * rs.randn(len(t)) * np.exp(-t / 0.02) * np.minimum(1, t / 0.003))

    room = shaped(120, 900, 11, -0.3)
    wind = shaped(90, 700, 5, -0.2) * lfo(0.22, 6, 0.25, 1.0)
    crick = shaped(3800, 5200, 15) * (0.5 + 0.5 * np.sin(2 * np.pi * 17 * T)) ** 4 * lfo(0.5, 16, 0.3, 1.0)
    birds = np.zeros(n); one = np.zeros(n)

    def birdsong(a, b, rate, seed, hi=1.0, v=1.0):
        r = np.random.RandomState(seed); t = a
        while t < b:
            t += r.exponential(1 / rate); f = r.uniform(2400, 4600) * hi; k = r.randint(2, 6); vv = v * r.uniform(0.25, 1.0)
            for j in range(k):
                put(birds, t + j * r.uniform(0.09, 0.16), vv * chirp(f * r.uniform(0.9, 1.1), f * r.uniform(1.05, 1.5), r.uniform(0.05, 0.11), 180))

    if not joined:                                                                                # 接第七幕结尾夜窗底下的两个长音，到夜色化成纸时收掉
        put(one, 0, 0.42 * pad(82.4, M['zpap'] + 2.5, 0.1, 4.0)); put(one, 0, 0.20 * pad(123.5, M['zpap'] + 1.5, 0.1, 4.0))
    put(one, M['zpap'] + 1.2, 0.26 * bell(246.9, 4.5, 0.7))                                       # 纸上的星图
    put(one, M['z10'] - 0.5, 0.36 * pad(110.0, M['z15'] - M['z10'] + 2.0, 3.0, 4.0))              # 两幅并排到纸上的两张插画：一层很轻的长音
    put(one, M['z10'] + 0.6, 0.30 * bell(329.6, 4.5, 0.7)); put(one, M['z10l'] + 0.2, 0.30 * bell(220.0, 4.5, 0.7))   # 右：笔；左：钥匙
    put(one, M['z16'] - 0.3, 0.30 * pad(73.4, M['z16b'] - M['z16'] + 1.5, 1.5, 2.0))              # 银幕前
    for k, f in (('z16f', 293.7), ('z16b', 392.0), ('z16c', 440.0)): put(one, M[k], 0.20 * bell(f, 3.0, 0.9))   # 神话、牵手、书架：各一声
    put(one, M['z17b'] + 0.4, 0.05 * rustle(3.6, 1.0)); put(one, M['z18b'] - 0.12, 0.5 * rustle(0.35, 0.2)); put(one, M['z18b'] + 0.1, 0.34 * thud())
    put(one, M['z19'] - 0.5, 0.34 * pad(98.0, dur - M['z19'] + 0.5, 4.0, 6.0))                    # 仰望、山谷：低而宽的长音
    put(one, M['z20'] + 0.2, 0.24 * pad(146.8, dur - M['z20'] - 0.2, 2.5, 6.0)); put(one, M['z20'] + 0.4, 0.22 * bell(293.7, 6.0, 0.45)); put(one, M['z20'] + 0.9, 0.18 * bell(440.0, 6.0, 0.45))
    birdsong(M['z06'], M['z08'] - 0.5, 0.5, 71, 1.0, 0.7); birdsong(M['z16b'], M['z16c'], 0.6, 57, 0.95, 0.5)
    office = [(M['z02'], M['z06'] - 0.4, 0.9), (M['z17'], M['z17b'] + 1.0, 0.9)]
    street = [(M['z06'], M['z08'] - 0.4, 0.9), (M['z16b'], M['z16c'], 0.6)]
    night = [(M['z08'], M['z10'] + 1.0, 0.8), (M['z15'], M['z16'], 0.8), (M['z16c'], M['z17'] - 0.3, 0.6)]
    hill = [(M['z17c'] - 1.5, dur + 2, 0.8)]
    mix = (0.016 * room * env(office + night, 0.8)
           + 0.004 * crick * env([(M['z08'], M['z10'], 0.6), (M['z15'], M['z16'], 0.6)], 1.4) + 0.005 * crick * env(hill, 1.8)
           + 0.011 * wind * env(street, 1.3) + 0.008 * wind * env(hill, 2.0)
           + 0.007 * birds + 0.11 * one)
    duck = np.ones(n)
    for a_, b_ in VOICE: duck = np.minimum(duck, 1 - 0.45 * np.clip((T - (a_ - 0.5)) / 0.5, 0, 1) * np.clip(((b_ + 0.6) - T) / 0.6, 0, 1))
    mix *= 2.2 * duck
    m = int(dur * SR); k = int((1.5 if joined else 0.3) * SR); mix[:k] *= np.linspace(0, 1, k)
    e = int(2.2 * SR); mix[m - e:m] *= np.linspace(1, 0, e)                                       # 全片在这里结束：收掉
    mix = np.clip(mix[:m], -0.5, 0.5)
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
    return float(np.sqrt((mix ** 2).mean()))
