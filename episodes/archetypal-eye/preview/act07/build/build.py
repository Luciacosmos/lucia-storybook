#!/usr/bin/env python3
"""《通过星图，重新观看生命》第七幕「打开她的星图」（原文稿第十、十一幕）：整幕试片的素材、时间表、声音。

用法：  ~/.venvs/storybook/bin/python build/build.py          （在 preview/act07/ 里跑）
        --times 打印每条字幕的时刻；--no-audio 不出声音；--no-art 不重做图

旁白：to-seat/tts/2027-01-01-storybook-archetypal-eye-act10、act11 两个目录共 16 句（家里 Qwen3-TTS），
接成一个时间表：第 1–9 句是原第十幕，10–16 是原第十一幕。录音一字没动，不变速，没有加静音（停顿都加在句与句之间）。
2027-01-02 旁白局部修订（Lucia 定，见 production-status.md）：第 8、13、14 句换成重配的录音（…-fix1 目录），句数不变。
哪一句用哪个录音文件写在 narration/act10.json、act11.json 里（有 src 的用 src，没有的用原目录里同名的 wav）。修订前的版本留在 ../act07-v1/。
出：audio/mix.mp3、audio/voice.mp3（网址加 ?amb=0 用它）、js/timeline.js、img/*、font/kai-subset.woff2。
原画文件本身不改。img/ 里前面几幕用过的图从它们的 img/ 原样拷来（同一个文件，接成一段时不重复），所以先要在
../act02/ 到 ../act06/ 里各跑过 build。这里新出的：e09m（组织图，第二、三层之间的连线洇开）、n16s（岔路口，远处柔化）、
n18（父亲和女儿）、n32a / n32b / n32c（夜窗的三种状态：窗外一层和倒影一层在这里用滤色合成好，所以两层永远是同一个变换）。
"""
import json, re, shutil, subprocess, sys, wave
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
EP = OUT.parent.parent
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
TTSROOT = Path('/srv/lucia-exchange/to-seat/tts')
PARTS = [('10', 9, '第十幕'), ('11', 7, '第十一幕')]      # 原文稿的两幕：目录号、句数、文稿里的标题
NARR = [(a, q) for a, _, _ in PARTS for q in json.loads((EP / f'narration/act{a}.json').read_text(encoding='utf-8'))]
SRC = [TTSROOT / q['src'] if 'src' in q else TTSROOT / f'2027-01-01-storybook-archetypal-eye-act{a}' / f'{q["id"]}.wav' for a, q in NARR]   # 第 i 句 → 录音文件
N = 16
OVER = 0.7                      # 接在第六幕后面时，这一幕的开头和第六幕结尾（暖纸上的两枚符号）重叠这么多秒（../act00-07/ 用）
LABELS = '本命土星她出生时行进海王星现在的天空故事示意四分90°'          # 星图上的字（字体子集要带上）

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿一字不差。每行含标点最多 16 字、最多两行。
CUES = [
    "让我们打开这个女人的星图。",
    "在我们为这个故事/设定的这段时间里，|天空中运行的海王星，|正在与她出生时/土星所在的位置|形成一个九十度的夹角。",
    "在占星学中，|我们称之为/行进海王星四分本命土星。",
    "现在，|让我们再一次回到她的生活中。",
    "一个曾经有着/明确分工与层级的组织，|它原有的界限正在变得模糊。",
    "一个曾经为整个家庭/指引方向的人，|如今却渐渐失去了/辨认方向的能力。",
    "一个曾经对未来/有着清晰规划的女人，|她内心深处的确定感，|也在一点一点地消退。",
    "土星与海王星所象征的/两种力量之间的张力，|就这样以不同的面貌，|出现在了她生命中的不同角落。",
    "仿佛同一段旋律，|经过不同的乐器，|在不同的音域里，|奏出了各自的声音。",
    "这里，|还有一个十分耐人寻味的现象。",
    "我们通常会将一个人的/迷茫、困惑，|以及她对未来的种种感受，|称为她的内在世界。",
    "而一家公司的重组、|一位老人的衰老，|则属于她所生活的外在世界。",
    "然而，|当我们透过星图/重新观看这段生命经验时，|却发现，行星所象征的/某些性质与动力，|既呈现于她的心灵深处，|也呈现于她所置身的/现实环境之中。",
    "那么，|行星所象征的这些力量，|究竟属于我们的心灵，|还是属于我们所生活的世界呢？",
    "又或者，|我们的心灵与这个世界之间，|存在着某种比我们/平日所意识到的，|更为深刻的联系？",
    "这是一个值得我们/在今后慢慢探索的问题。",
]
STRETCH = {}
# 句中切点（秒，从这一句录音开头算）：手写的都取在录音自己的停顿正中；None = 让程序找最近的停顿
CUTS = [[], [3.62, 6.04, 9.19], [1.87], [None], [4.29], [3.76], [4.11, 6.48], [None, None], [2.20, 3.95, 5.53], [None],
        [None, None], [2.37, 4.09], [None, None, None, None], [None, None, None], [None, None, None], []]
HIDE = {}
LEAD = 0.8                      # 开头：第六幕末帧的暖纸和两枚符号，原样停住
GAP = 1.0
GAPS = {2: 2.6, 3: 1.6, 4: 3.4, 5: 1.5, 6: 1.6, 7: 1.6, 8: 3.6, 9: 1.4, 10: 5.2, 11: 1.6, 12: 1.6, 13: 2.2, 14: 2.4, 15: 2.6, 16: 3.0}
#   第 2 句之前：两枚符号移到星图上（句后 1.5 秒）；第 4 句之前：术语留 1.5 秒再开圆孔；第 8 句之前：她迟迟没有落笔，留 2 秒；
#   第 10 句之前：三联画到齐以后静留 4 秒
# 2027-01-02 Lucia 定的停顿标准：句与句之间 0.9 秒，换场景 1.4 秒（前一句说完到后一句开口）。
# PAUSE = {第 k 句之前: 秒}；写在这里的按它算（盖过 GAPS），没写的是要停下来想一想、或画面上有无声动作的地方，仍照 GAPS。
PAUSE = {2:2.0,3:0.9,4:2.4,5:1.4,6:1.4,7:1.4,8:1.4,9:0.9,11:1.4,12:1.4,13:1.4,14:0.9}
TAIL = 3.0                      # 最后一句说完：夜窗停住（接制作第八幕，不收暗）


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
    """换画和动作的时刻（js/scenes.js 用）。名字都以 h 开头，不和前面几幕撞。"""
    L = lambda k: shots[k - 1]
    C = lambda k, j: shots[k - 1]['cues'][j]['t0']
    M = {
        'hring': L(1)['s0'] + 0.9, 'hmv': L(1)['s1'] - 0.3,                           # 圆环显出来；两枚符号移到星图上
        'hnep': C(2, 1) - 0.1, 'hsat': C(2, 2) + 0.5, 'hang': C(2, 3) - 0.3,           # 强调行进海王星；本命土星；两条半径和直角
        'hsq': L(3)['s0'] + 0.3, 'hl1': C(3, 1) + 0.9, 'hl2': C(3, 1) + 2.4, 'hl3': C(3, 1) + 3.2,   # 红虚线；右侧三行术语依次出现
        'hole': L(4)['s0'] - 1.7, 'hole2': L(4)['s0'] + 1.2, 'hole3': L(4)['s1'] - 0.5, 'hole4': L(4)['s1'] + 0.7,   # 开圆孔；半径 330；贴满画面；圆边出画
        'h05': L(5)['s0'] - 0.75, 'h05m': L(5)['s0'] + 4.6,                            # 组织图；连线洇开
        'h06': L(6)['s0'] - 0.7, 'h06b': C(6, 1) - 0.1,                                # 童年的街；如今的岔路口
        'h07': L(7)['s0'] - 0.7, 'h07b': L(7)['n0'] + 5.4, 'h07c': C(7, 2) + 0.2,      # 写满的手册；字迹淡去；灯下的她
        'h08': L(8)['s0'] - 1.1,                                                      # 三联画
        'h9a': L(9)['s0'] + 0.5, 'h9b': L(9)['s0'] + 2.3, 'h9c': L(9)['s0'] + 4.1,     # 左格换走廊；中格换长椅；右格字迹淡尽
        'h10': L(10)['s0'] - 1.0, 'h10f': L(10)['s1'] - 0.2,                           # 右格放大；铺满
        'h11': L(11)['s0'] - 0.3, 'h11b': L(11)['s0'] + 2.9,                           # 灯下的她；望着窗外的侧脸
        'h12': L(12)['s0'] - 1.0, 'h12b': C(12, 1) - 0.1,                              # 空办公室；父亲和女儿
        'h13': L(13)['s0'] - 0.9, 'h13x': C(13, 3) - 1.45,                             # 回到窗前；叠入夜窗（中点；「心灵深处」开口前叠完）
        'h13b': C(13, 4) + 1.0,                                                       # 「现实环境」：转向窗外的灯火（中点）
        'h14a': C(14, 2) - 0.5, 'h14b': C(14, 3) + 0.8,                                # 「属于我们的心灵」；「属于世界」
        'h15': C(15, 1) + 1.6,                                                        # 两层同时可辨（中点）
    }
    M = {k: round(v, 2) for k, v in M.items()}
    order = ['hring', 'hmv', 'hnep', 'hsat', 'hang', 'hsq', 'hl1', 'hl2', 'hl3', 'hole', 'hole2', 'hole3', 'hole4', 'h05', 'h05m', 'h06', 'h06b',
             'h07', 'h07b', 'h07c', 'h08', 'h9a', 'h9b', 'h9c', 'h10', 'h10f', 'h11', 'h11b', 'h12', 'h12b', 'h13', 'h13x', 'h13b', 'h14a', 'h14b', 'h15']
    for a, b in zip(order, order[1:]):          # 停顿缩短以后：后一个时刻不许早于前一个（早了就顺延，并说一声）
        if M[b] < M[a]: print(f'  顺延 {b}: {M[b]} → {M[a]}'); M[b] = M[a]
    seq = [0.0] + [M[k] for k in order] + [dur]
    assert seq == sorted(seq), [(k, M[k]) for k in order]
    M['hend'] = round(shots[-1]['s1'] + 1.0, 2)                                       # 推近停稳
    return M, order


def art():
    from PIL import Image, ImageFilter
    A = EP / 'images'; img = OUT / 'img'; img.mkdir(exist_ok=True); P = OUT.parent
    save = lambda im, k: im.save(img / f'{k}.jpg', quality=90, optimize=True, progressive=True, subsampling=0)
    # 前面几幕用过的图原样拷来（同一个文件）：文件名 → 出自哪一段
    same = {'pp': 'act06', 'f12': 'act02', 'e09': 'act02', 'sp': 'act03', 'n16': 'act03', 'n18': 'act03', 'd06': 'act04', 'd6b': 'act04',
            'n22': 'act04', 'n25': 'act04', 'w13e': 'act02'}
    for k, p in same.items(): shutil.copyfile(P / p / 'img' / f'{k}.jpg', img / f'{k}.jpg')
    L = lambda k: Image.open(img / f'{k}.jpg').convert('RGB')
    # e09m：组织图第二、三层方框之间的连接线（原画 x 540–1420、y 480–568）像墨在纸上洇开；方框、图钉、纸边不动
    e = L('e09'); a = np.asarray(e).astype(float)
    soft = np.minimum(np.asarray(e.filter(ImageFilter.GaussianBlur(3.5))).astype(float), np.asarray(e.filter(ImageFilter.GaussianBlur(8))).astype(float) + 14)
    paper = np.asarray(e.filter(ImageFilter.GaussianBlur(40))).astype(float)
    soft = paper + (soft - paper) * 1.25                                           # 洇开以后墨淡了、宽了
    m = np.zeros((941, 1672)); m[484:566, 540:1420] = 1
    mk = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))).astype(float)[..., None] / 255
    save(Image.fromarray(np.clip(a * (1 - mk) + soft * mk, 0, 255).astype(np.uint8)), 'e09m')
    # n16s：岔路口，y 330 以上的远景柔化（远处的屋顶、树列分不清了）；老人、长椅、钥匙不动
    s = L('n16'); a = np.asarray(s).astype(float); b = np.asarray(s.filter(ImageFilter.GaussianBlur(6))).astype(float)
    g = b.mean(2, keepdims=True); b = (g + (b - g) * 0.85) * 0.97 + 8
    yy = np.arange(941)[:, None] * np.ones((1, 1672)); m = np.clip((345 - yy) / 90, 0, 1)
    m[270:700, 440:730] = 0
    mk = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14))).astype(float)[..., None] / 255
    save(Image.fromarray(np.clip(a * (1 - mk) + b * mk, 0, 255).astype(np.uint8)), 'n16s')
    # 夜窗三态：窗外（32-window）和黑底倒影（32-reflection）用滤色合成。窗框（木色：上缘 22 像素、x 1634 以右）始终清楚
    w = Image.open(A / '32-window.png').convert('RGB'); r = Image.open(A / '32-reflection.png').convert('RGB')
    assert w.size == r.size == (1672, 941)
    wa = np.asarray(w).astype(int); fm = (wa[..., 0] > wa[..., 2] + 30) & (wa[..., 0] > 90); fm[22:, :1634] = False
    FM = Image.fromarray(fm.astype(np.uint8) * 255).filter(ImageFilter.GaussianBlur(1.2))
    def scr(bg, fg, k):
        x = np.asarray(bg).astype(float) / 255; y = np.asarray(fg).astype(float) / 255 * k
        o = Image.fromarray(((1 - (1 - x) * (1 - y)) * 255).round().clip(0, 255).astype(np.uint8)); o.paste(w, (0, 0), FM); return o
    dim = Image.fromarray((np.asarray(w.filter(ImageFilter.GaussianBlur(7))) * 0.6).astype(np.uint8))
    save(scr(dim, r, 1.0), 'n32a')                                                  # 一「心灵深处」：窗外六成、柔化，倒影全亮
    save(scr(w, r.filter(ImageFilter.GaussianBlur(8)), 0.3), 'n32b')                # 二「现实环境」：窗外全亮，倒影三成、柔化
    c = scr(w, r, 0.8)                                                              # 三：两层同时可辨（= 32-ref）
    save(c, 'n32c')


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
    chars = ''.join(sorted(set(''.join(lines) + page + LABELS + '播放暂停重播横屏退出进度 ,.?!，。？、：；“”「」《》/0123456789')))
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
