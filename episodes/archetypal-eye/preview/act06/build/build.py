#!/usr/bin/env python3
"""《通过星图，重新观看生命》第六幕「从万千事物中感受星体的象征意义」（原文稿第八、九幕）：整幕试片的素材、时间表、声音。

用法：  ~/.venvs/storybook/bin/python build/build.py          （在 preview/act06/ 里跑）
        --times 打印每条字幕的时刻；--no-audio 不出声音；--no-art 不重做图

旁白：to-seat/tts/2027-01-01-storybook-archetypal-eye-act08、act09 两个目录（家里 Qwen3-TTS），接成一个时间表：
第 1–8 句是原第八幕，9–17 是原第九幕。录音一字没动，不变速，没有加静音（停顿都加在句与句之间）。
2027-01-02 旁白局部修订（Lucia 定，见 production-status.md）：第 8、14、17 句换成重配的录音（…-fix1 目录），原第九幕第 2 句删掉，
所以从 18 句变成 17 句。哪一句用哪个录音文件写在 narration/act08.json、act09.json 里（有 src 的用 src，没有的用原目录里同名的 wav），
录音文件的编号不跟着句子顺序变。修订前的版本留在 ../act06-v1/。
出：audio/mix.mp3、audio/voice.mp3（网址加 ?amb=0 用它）、js/timeline.js、img/*、font/kai-subset.woff2。
原画文件本身不改。img/ 里前面几幕用过的图从它们的 img/ 原样拷来（同一个文件，接成一段时不重复），所以先要在
../act02/、../act03/、../act04/、../act05/ 里各跑过 build。这里新出的：n27–n31、n31b（窗外柔化过的 31）、mt（旧集山谷银河）、
dr（旧集梦里的重逢）、sky（两颗行星那张的夜空，去掉行星）、pp（暖纸）。
"""
import json, re, shutil, subprocess, sys, wave
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
EP = OUT.parent.parent
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
TTSROOT = Path('/srv/lucia-exchange/to-seat/tts')
PARTS = [('08', 8, '第八幕'), ('09', 9, '第九幕')]      # 原文稿的三幕：目录号、句数、文稿里的标题
NARR = [(a, q) for a, _, _ in PARTS for q in json.loads((EP / f'narration/act{a}.json').read_text(encoding='utf-8'))]
SRC = [TTSROOT / q['src'] if 'src' in q else TTSROOT / f'2027-01-01-storybook-archetypal-eye-act{a}' / f'{q["id"]}.wav' for a, q in NARR]   # 第 i 句 → 录音文件
N = 17
OVER = 0.7                      # 接在第五幕后面时，这一幕的开头和第五幕结尾（空白纸页）重叠这么多秒（../act00-06/ 用）

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿一字不差。每行含标点最多 16 字、最多两行。
CUES = [
    "有时候，|我们可以在许多截然不同的/事物中，|感受到某种相似的性质。",
    "我们可以在一座/历经千年风雨的石桥上，|感受到一种坚实与持久。",
    "也可以在一个人几十年如一日地/履行着自己的承诺时，|感受到同样的坚实与持久。",
    "我们可以在山间的云雾中，|感受到一种消融与弥散的力量。",
    "也可以在一段渐渐淡去的记忆中，|在一场醒来后/便难以言说的梦境里，|感受到与之相似的性质。",
    "自然界中的景象，|人类社会中的制度，|以及我们内心深处/那些难以言说的感受……",
    "这些相距甚远的事物，|有时竟然能够如此彼此呼应。",
    "在占星学中，|这些看似千差万别的/事物与生命经验，|还与天空中的行星|有着一种奇妙的象征性联系。",
    "现在，|让我们把目光投向天空。",
    "一颗是土星。",
    "另一颗，|是海王星。",
    "土星所象征的，|是那些使事物获得/形体、结构与界限的力量。",
    "一座建筑的骨架，|一条河流的两岸，|一个人为了实现理想/而付出的长年努力。",
    "我们都可以在其中|辨认出土星所象征的性质。",
    "而海王星所象征的，|则包括那些使既有的/形体与界限逐渐消融的力量。",
    "如同水中的颜料渐渐晕染开来，|如同梦境中彼此交融的时空，|也如同我们沉浸在音乐之中，|一时间忘记了/自己与周围世界的分别。",
    "那么，|当这两种力量相遇，|并且在彼此之间/形成一种强烈的张力时，|又会发生些什么呢？",
]
STRETCH = {}
# 句中切点（秒，从这一句录音开头算）：都取在录音自己的停顿正中；第 3 句、第 8 句（第一、三处）、第 14 句和第 16 句第一处没有明显停顿，取音量最低的那一格
CUTS = [[1.34, 4.68], [4.29], [5.40], [2.96], [3.59, 7.32], [2.30, 4.43], [2.61], [1.70, 5.48, 7.46], [1.30], [], [1.62], [2.28],
        [2.16, 4.19], [1.90], [2.61], [3.62, 6.69, 9.33], [1.09, 3.12, 7.00]]
HIDE = {}
LEAD = 0.8                      # 开头：第五幕末帧的空白纸页，原样停住（第五幕结尾已停 4 秒多，这里几乎不再加）
GAP = 1.0
GAPS = {2: 1.6, 3: 1.6, 4: 1.8, 5: 1.5, 6: 2.0, 7: 2.0, 8: 1.2, 9: 3.4, 10: 3.8, 11: 0.9, 12: 5.4, 13: 1.6, 14: 1.4, 15: 1.6, 16: 1.8, 17: 2.6}
#   第 10 句之前：「投向天空」说完，抬头看银河、化入两颗行星，看清了才说「一颗是土星」（原来这一段有一句旁白，2027-01-02 删了）
#   第 12 句之前：「另一颗，是海王星。」说完，两颗行星和两枚符号完整停 2.5 秒（Lucia 定的），行星才淡去、夜空化成纸
# 2027-01-02 Lucia 定的停顿标准：句与句之间 0.9 秒，换场景 1.4 秒（前一句说完到后一句开口）。
# PAUSE = {第 k 句之前: 秒}；写在这里的按它算（盖过 GAPS），没写的是要停下来想一想、或画面上有无声动作的地方，仍照 GAPS。
PAUSE = {2:0.9,3:1.4,4:1.4,5:1.4,6:1.4,7:1.4,8:1.4,9:2.6,10:2.8,11:0.9,13:1.4,14:1.4,15:1.4,16:1.4,17:1.4}
TAIL = 3.0                      # 最后一句说完：暖纸上的两枚符号停住（接制作第七幕）
HOLD = 2.5


def silences(p, noise=-34, d=0.10):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(p), '-af', f'silencedetect=noise={noise}dB:d={d}', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return st, en


def stretch(src, dst, adds):
    with wave.open(str(src)) as w:
        par = w.getparams(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, par.nchannels)
    out, last = [], 0
    for t, add in adds:
        i = int(t * par.framerate)
        assert np.abs(x[i - 400:i + 400]).max() < 900, ('加静音的地方不是停顿', src.name, t, int(np.abs(x[i - 400:i + 400]).max()))
        out += [x[last:i], np.zeros((int(add * par.framerate), par.nchannels), np.int16)]; last = i
    out.append(x[last:])
    with wave.open(str(dst), 'wb') as w:
        w.setparams(par); w.writeframes(np.concatenate(out).tobytes())


def script_lines():
    t = (EP / 'script.md').read_text(encoding='utf-8'); out = []
    for _, _, title in PARTS:
        m = re.search(r'## ' + title + r'[^\n]*\n(.*?)(?=\n## |\Z)', t, re.S)
        out += [p.strip() for p in m.group(1).split('\n\n') if p.strip() and not p.strip().startswith(('（', '*（'))]
    return out


def timing():
    lines = [q['subtitle'] for _, q in NARR]
    assert len(lines) == N == len(CUES), len(lines)
    assert ''.join(lines) == ''.join(script_lines()), '朗读稿和文稿不一致'
    for i, (l, c) in enumerate(zip(lines, CUES)):
        assert c.replace('|', '').replace('/', '') == l, f'第 {i+1} 句字幕和文稿不一致'
        for part in c.split('|'):
            rows = part.split('/')
            assert len(rows) <= 2 and all(len(r) <= 16 for r in rows), part
    v0 = HERE / 'voice'; v0.mkdir(exist_ok=True)
    shots, t, report = [], LEAD, []
    for i in range(N):
        parts = CUES[i].split('|')
        n_ch = [len(x.replace('/', '')) for x in parts]
        p = v0 / f'n{i+1:02d}.wav'
        src = SRC[i]
        if i + 1 in STRETCH: stretch(src, p, STRETCH[i + 1])
        else: shutil.copyfile(src, p)
        with wave.open(str(p)) as w: d = w.getnframes() / w.getframerate()
        st, en = silences(p)
        en = en + [d] * (len(st) - len(en))
        lead = max(0.0, en[0] - 0.15) if st and st[0] < 0.05 else 0.0
        tail = st[-1] + 0.3 if st and st[-1] > d - 0.9 else d
        vend = st[-1] if st and st[-1] > d - 0.9 else d
        mids = [(a + b) / 2 for a, b in zip(st, en) if a > lead + 0.3 and b < vend - 0.2]
        cuts, acc = [], 0
        for k in range(len(parts) - 1):
            acc += n_ch[k]
            est = lead + (vend - lead) * acc / sum(n_ch)
            if CUTS[i][k] is not None:
                cuts.append(CUTS[i][k]); report.append(f'  第 {i+1:02d} 句 切点 {CUTS[i][k]:.2f}（手写）'); continue
            best = min(mids, key=lambda m: abs(m - est)) if mids else None
            if best is not None and abs(best - est) <= 0.7 and (not cuts or best > cuts[-1] + 0.4):
                cuts.append(round(best, 2)); report.append(f'  第 {i+1:02d} 句 切点 {best:.2f}（停顿；按字数估 {est:.2f}）「{parts[k][-4:]}｜{parts[k+1][:4]}」')
            else:
                cuts.append(round(est, 2)); report.append(f'  第 {i+1:02d} 句 切点 ~{est:.2f}（没有停顿，按字数估的）「{parts[k][-4:]}｜{parts[k+1][:4]}」')
        report.append(f'  第 {i+1:02d} 句 长 {d:.2f}，开口 {lead:.2f}，收声 {vend:.2f}；停顿 ' + ' '.join(f'{a:.2f}-{b:.2f}' for a, b in zip(st, en)))
        if i:
            g = GAPS.get(i + 1, GAP)
            if (i + 1) in PAUSE: g = max(0.05, PAUSE[i + 1] - (shots[-1]['n1'] - shots[-1]['s1']) - lead - 0.15)
            t += g
        n0 = t; t += d
        edges = [lead] + cuts + [min(d + 0.2, tail + 0.25)]
        assert len(edges) == len(parts) + 1 and edges == sorted(edges), (i + 1, edges)
        cues = [{'t0': round(n0 + edges[k], 2), 't1': round(n0 + edges[k + 1], 2), 'text': parts[k].replace('/', '\n')} for k in range(len(parts))]
        if i + 1 in HIDE: j, tt = HIDE[i + 1]; cues[j]['t1'] = round(n0 + tt, 2)
        shots.append({'n0': round(n0, 2), 'n1': round(n0 + d, 2), 's0': round(n0 + lead + 0.15, 2), 's1': round(n0 + min(d, tail - 0.3), 2), 'cues': cues})
    return lines, shots, round(t + TAIL, 2), report


def marks(shots, dur):
    """换画和动作的时刻（js/scenes.js 用）。名字都以 f / g / p 开头加数字，不和前面几幕撞。"""
    L = lambda k: shots[k - 1]
    C = lambda k, j: shots[k - 1]['cues'][j]['t0']
    M = {
        'f01b': C(1, 1) + 0.2,                                                     # 空白纸页化成石桥的石纹（「截然不同」）
        'f03': L(3)['s0'] - 0.9, 'f03x': L(3)['s0'] + 4.3,                          # 青年守灯人；叠化成老年（中点）
        'f04': L(4)['s0'] - 1.0,                                                    # 山间的云雾
        'f05': L(5)['s0'] - 0.8, 'f06': C(5, 1) - 0.1,                              # 淡去的记忆 → 梦
        'f07a': L(6)['s0'] - 1.0, 'f07b': C(6, 1) - 0.15, 'f07c': C(6, 2) - 0.15,   # 石桥（提前 1 秒）→ 组织架构图 → 窗前的她
        'f08': L(7)['s0'] - 1.1, 'f08b': L(8)['s0'] - 0.7,                          # 两幅并置：第一组 → 第二组
        'f09': L(9)['s0'] - 2.5, 'f09m': L(9)['s0'] - 0.6, 'f09u': L(9)['s0'] + 0.4, 'f09p': L(9)['s1'] + 0.5, 'f09e': L(9)['s1'] + 2.0,   # 右幅放大回满幅；抬头看银河；「天空」说完化入两颗行星；镜头停住
        'g1': L(10)['s0'] + 0.7, 'g2': C(11, 1) + 0.2,                              # 土星符号；海王星符号
        'pf': L(11)['s1'] + HOLD, 'pink': L(11)['s1'] + HOLD + 1.5, 'pap': L(11)['s1'] + HOLD + 2.8,   # 行星淡去；符号换墨色加白边；夜空化成纸（中点）
        'pmv': L(12)['s0'] - 0.2,                                                   # 海王星符号退去，土星符号移到正中
        'f13a': L(13)['s0'] - 1.0, 'f13b': C(13, 1) - 0.15, 'f13c': C(13, 2) - 0.15,   # 骨架（提前 1 秒）→ 河岸 → 写满的手册
        'f14': L(14)['s0'] - 0.8, 'f15': L(15)['s0'] - 0.5,                         # 回到土星符号；换成海王星符号
        'f16': L(15)['s1'] - 0.4, 'f17': C(16, 1) - 0.15, 'f18': C(16, 2) - 0.15, 'f18p': C(16, 2) + 2.3,   # 水中的颜料 → 梦境 → 音乐；推近
        'f19': L(17)['s0'] - 1.1, 'f19g': L(17)['s0'] - 0.3,                        # 暖纸；两枚符号
    }
    M = {k: round(v, 2) for k, v in M.items()}
    order = ['f01b', 'f03', 'f03x', 'f04', 'f05', 'f06', 'f07a', 'f07b', 'f07c', 'f08', 'f08b', 'f09', 'f09m', 'f09u', 'f09p', 'f09e', 'g1', 'g2', 'pf', 'pink', 'pap', 'pmv',
             'f13a', 'f13b', 'f13c', 'f14', 'f15', 'f16', 'f17', 'f18', 'f18p', 'f19', 'f19g']
    for a, b in zip(order, order[1:]):          # 停顿缩短以后：后一个时刻不许早于前一个（早了就顺延，并说一声）
        if M[b] < M[a]: print(f'  顺延 {b}: {M[b]} → {M[a]}'); M[b] = M[a]
    seq = [0.0] + [M[k] for k in order] + [dur]
    assert seq == sorted(seq), [(k, M[k]) for k in order]
    assert M['pap'] + 0.8 <= M['pmv'] + 0.3, (M['pap'], M['pmv'])
    return M, order


def art():
    from PIL import Image, ImageFilter, ImageDraw
    A = EP / 'images'; img = OUT / 'img'; img.mkdir(exist_ok=True); P = OUT.parent; E2 = EP.parent / 'ep02-yogacara-world/images'
    save = lambda im, k: im.save(img / f'{k}.jpg', quality=90, optimize=True, progressive=True, subsampling=0)
    # 前面几幕用过的图原样拷来（同一个文件）：文件名 → 出自哪一段
    same = {'d6b': 'act04', 'd06': 'act04', 'n25': 'act04', 'sp': 'act03', 'e09': 'act02', 'n26': 'act05'}
    for k, p in same.items(): shutil.copyfile(P / p / 'img' / f'{k}.jpg', img / f'{k}.jpg')
    new = {'n27': A / '27.png', 'n28': A / '28.png', 'n28o': A / '28-old.png', 'n29': A / '29.png', 'n30': A / '30.png', 'n31': A / '31.png',
           'mt': E2 / 'act04-red-shawl/09.png', 'dr': E2 / 'act02-red-shawl/08.png'}
    pics = {}
    for k, f in new.items():
        pics[k] = Image.open(f).convert('RGB'); assert pics[k].size == (1672, 941), k
        save(pics[k], k)
    # sky：两颗行星那张的夜空。底色全图均匀（标准差 <2），用它自己 y 500–733 那一条平铺，行星就能淡进同一片夜空
    strip = pics['n29'].crop((0, 500, 1672, 733)); sky = Image.new('RGB', (1672, 941))
    for y in range(0, 941, 233): sky.paste(strip, (0, y))
    save(sky, 'sky')
    # pp：暖纸。第一集的纸纹小块（256×256）平铺，调到三联画的纸色 #f3e2c4
    t = np.asarray(Image.open(EP.parent / 'ep01-destiny/preview/act01-chart-v2/img/paper.png').convert('RGB')).astype(float)
    t = t - t.mean((0, 1)) + np.array([243, 226, 196])
    save(Image.fromarray(np.clip(np.tile(t, (4, 7, 1))[:941, :1672], 0, 255).astype(np.uint8)), 'pp')
    # n31b：听音乐那张，窗玻璃里的夜景柔化、压暗（Lucia 定的甲：石拱桥退成一片灯光和水色）。窗框、窗帘、音箱、唱机盖、人都不动
    a = np.asarray(pics['n31']).astype(float)
    from PIL import ImageDraw
    mi = Image.new('L', (1672, 941), 0); d = ImageDraw.Draw(mi)
    d.polygon([(571, 0), (569, 60), (563, 110), (556, 200), (541, 267), (531, 343), (531, 424), (612, 424), (612, 414), (795, 414), (795, 437), (1103, 437), (1102, 380), (1099, 200), (1094, 100), (1092, 0)], fill=255)   # 玻璃：两侧沿着窗帘的边，下边沿着窗台和右音箱的顶
    d.polygon([(540, 55), (668, 58), (1100, 86), (1100, 110), (668, 83), (540, 82)], fill=0)                              # 横窗框（是斜的）
    d.rectangle([666, 0, 716, 445], fill=0); d.rectangle([962, 0, 984, 445], fill=0)                                      # 两根竖窗框
    d.polygon([(520, 343), (592, 343), (614, 372), (588, 445), (520, 445)], fill=0)                                       # 唱机盖
    d.polygon([(996, 445), (1000, 434), (1009, 416), (1022, 400), (1039, 388), (1058, 381), (1078, 377), (1100, 374), (1100, 445)], fill=0)   # 椅背的左上角
    m = np.asarray(mi).astype(float) / 255
    mh = Image.fromarray((m * 255).astype(np.uint8))
    # 只拿玻璃里的颜色来柔化（窗框、椅子的颜色不会渗进来）
    num = np.asarray(Image.fromarray((a * m[:, :, None]).astype(np.uint8)).filter(ImageFilter.GaussianBlur(7))).astype(float)
    den = np.asarray(mh.filter(ImageFilter.GaussianBlur(7))).astype(float)[:, :, None] / 255
    s = num / np.maximum(den, 0.02)
    g = s.mean(2, keepdims=True); s = (g + (s - g) * 0.8) * 0.74                   # 降一点饱和、压暗
    mk = mh.filter(ImageFilter.GaussianBlur(1.2))
    out = Image.composite(Image.fromarray(np.clip(s, 0, 255).astype(np.uint8)), pics['n31'], mk)
    save(out, 'n31b')


def main():
    lines, shots, dur, report = timing()
    M, order = marks(shots, dur)
    if '--times' in sys.argv:
        for i, s in enumerate(shots):
            print(f'第 {i+1:02d} 句 {s["n0"]:7.2f}–{s["n1"]:7.2f}  ' + '  '.join(f'[{j}]{c["t0"]:.2f} {c["text"][:5]}' for j, c in enumerate(s['cues'])))
    (OUT / 'audio').mkdir(exist_ok=True)
    voice = [(q['s0'], q['s1']) for q in shots]
    ver = str(int(dur * 100))
    if '--no-audio' not in sys.argv:
        sys.path.insert(0, str(HERE)); import ambient
        ambient.make(dur, M, voice, HERE / 'ambient.wav')
        base = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-t', str(dur), '-i', 'anullsrc=r=44100:cl=stereo']
        flt, mix = [], '[0:a]'
        for i in range(N):
            base += ['-i', str(HERE / 'voice' / f'n{i+1:02d}.wav')]
            flt.append(f'[{i+1}:a]aresample=44100,adelay={int(shots[i]["n0"]*1000)}:all=1[a{i}]'); mix += f'[a{i}]'
        v = ';'.join(flt + [f'{mix}amix=inputs={N+1}:normalize=0:duration=first[v]'])
        enc = ['-c:a', 'libmp3lame', '-b:a', '128k']
        subprocess.run(base + ['-filter_complex', v + ';[v]alimiter=limit=0.95[o]', '-map', '[o]'] + enc + [str(OUT / 'audio/voice.mp3')], check=True)
        subprocess.run(base + ['-i', str(HERE / 'ambient.wav'), '-filter_complex',
                               v + f';[{N+1}:a]aresample=44100,pan=stereo|c0=c0|c1=c0[am];[v][am]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.95[o]',
                               '-map', '[o]'] + enc + [str(OUT / 'audio/mix.mp3')], check=True)
    tl = {'dur': dur, 'tail': TAIL, 'over': OVER, 'audio': 'audio/mix.mp3?v=' + ver, 'audioVoice': 'audio/voice.mp3?v=' + ver, 'provisional': False, 'marks': M, 'shots': shots}
    (OUT / 'js/timeline.js').write_text('/* build/build.py 生成，别手改 */\nwindow.TIMELINE = ' + json.dumps(tl, ensure_ascii=False, indent=1) +
                                        ';\nif (/[?&]amb=0/.test(location.search) && window.TIMELINE.audioVoice) window.TIMELINE.audio = window.TIMELINE.audioVoice;\n', encoding='utf-8')
    if '--no-art' not in sys.argv: art()

    from fontTools import subset
    page = re.sub(r'<[^>]+>', '', (OUT / 'index.html').read_text(encoding='utf-8'))
    chars = ''.join(sorted(set(''.join(lines) + page + '播放暂停重播横屏退出进度 ,.?!，。？、：；“”「」《》/0123456789')))
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']
    f = subset.load_font(str(FONT), opt)
    ss = subset.Subsetter(opt); ss.populate(text=chars); ss.subset(f)
    (OUT / 'font').mkdir(exist_ok=True)
    subset.save_font(f, str(OUT / 'font/kai-subset.woff2'), opt)
    print('总长', dur, '秒 =', f'{int(dur)//60}:{int(dur)%60:02d}', '；旁白', shots[0]['n0'], '–', shots[-1]['n1'])
    if '--times' in sys.argv: print('\n'.join(report))
    prev = 0.0
    for k in order + ['end']:
        tt = M.get(k, dur); print(f'  {k:6s} {tt:7.2f}  （上一个 {tt - prev:5.2f} 秒）'); prev = tt


if __name__ == '__main__':
    main()
