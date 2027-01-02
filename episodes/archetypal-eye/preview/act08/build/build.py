#!/usr/bin/env python3
"""《通过星图，重新观看生命》第八幕「合上星图」（原文稿第十二幕）：整幕试片的素材、时间表、声音。

用法：  ~/.venvs/storybook/bin/python build/build.py          （在 preview/act08/ 里跑）
        --times 打印每条字幕的时刻；--no-audio 不出声音；--no-art 不重做图

旁白：to-seat/tts/2027-01-01-storybook-archetypal-eye-act12 里的 18 句，加 2027-01-02 重配的两句（…-fix1/act12-n16、n17），共 20 句。
哪一句用哪个录音文件写在 narration/act12.json 里（有 src 的用 src）。录音一字没动，不变速，没有加静音（停顿都加在句与句之间）。
出：audio/mix.mp3、audio/voice.mp3（网址加 ?amb=0 用它）、js/timeline.js、img/*、font/kai-subset.woff2。
原画文件本身不改。img/ 里前面几幕用过的图从它们的 img/ 原样拷来（同一个文件，接成一段时不重复），所以先要在
../act00-01/ 到 ../act07/ 里各跑过 build。这里新出的：k17（握钥匙的手，第三幕同名同文件）、n33（神话）、m04、m05（合书）、e02（仰望）、
n3wp（窗前那幅印在 R04 右页上的样子，正片叠底纸色，高清）、pgs（同一幅印在 R11 右页上的小图）。
"""
import json, re, shutil, subprocess, sys, wave
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
EP = OUT.parent.parent
ROOT = EP.parent.parent
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
TTSROOT = Path('/srv/lucia-exchange/to-seat/tts')
PARTS = [('12', 20, '第十二幕')]
NARR = [(a, q) for a, _, _ in PARTS for q in json.loads((EP / f'narration/act{a}.json').read_text(encoding='utf-8'))]
SRC = [TTSROOT / q['src'] if 'src' in q else TTSROOT / f'2027-01-01-storybook-archetypal-eye-act{a}' / f'{q["id"]}.wav' for a, q in NARR]
N = 20
OVER = 0.7                      # 接在第七幕后面时，这一幕的开头和第七幕结尾（夜窗第三态）重叠这么多秒（../act00-08/ 用）
LABELS = '通过星图，重新观看生命。'          # 片名（字体子集要带上）

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿一字不差。每行含标点最多 16 字、最多两行。
CUES = [
    "现在，|让我们合上这张星图。",
    "回到那个起雾的早晨。",
    "窗外，|依然是那座/笼罩在晨雾中的城市。",
    "父亲的记忆并没有恢复。",
    "而她，|也依然不知道/自己未来的人生应该走向何方。",
    "让我们再看一眼/那个坐在街边长椅上的老人。",
    "他手里握着一串家门的钥匙。",
    "再看一眼/那个坐在书桌前的女人。",
    "她面前摊开着/一本空白的计划手册。",
    "当我们第一次看到这些画面时，|我们看见了什么？",
    "而现在，|当我们再次看到它们时，|我们又看见了什么？",
    "或许，|我们依然会为/这个女人的处境感到担忧，|也依然会为/那位老人的衰老而感到伤感。",
    "与此同时，|在这些平凡而琐碎的/生命片段之间，|我们也开始隐约感受到/某种彼此呼应的东西。",
    "学习占星学的过程，|也可以是一个逐渐培养/这种观看能力的过程。",
    "起初，|我们借助星图去认识|每一颗行星所象征的/性质与动力。",
    "渐渐地，|我们开始在一部电影里，|在一个古老的神话中，|在一段亲密关系里，|在自己反复经历的/人生境遇中，|辨认出这些熟悉的身影。",
    "直到有一天，|即使合上星图，|抬起头来，|望向眼前这个/再熟悉不过的世界，|我们依然能够有所发现。",
    "有时候，|我们所生活的世界，|尚未发生任何改变。",
    "然而，|当我们观看生命的方式/发生变化时，|我们所经验到的世界，|或许已经开始悄然改变了。",
    "通过星图，重新观看生命。",
]
NOSUB = {20}                    # 片名那一句画面上已经有字，不再排字幕
STRETCH = {}
CUTS = [[None] * c.count('|') for c in CUES]       # 句中切点：None = 让程序找最近的停顿
HIDE = {}
LEAD = 3.4                      # 开头：第七幕末帧的夜窗原样停 0.9 秒（接成一段时在 0.6 秒换手），再用约 2 秒收成半径 330 的圆，星图的细线浮出来
GAP = 1.0
GAPS = {2: 4.6, 3: 1.1, 4: 1.3, 5: 1.0, 6: 2.6, 7: 0.9, 8: 2.4, 9: 0.9, 10: 3.0, 11: 0.9, 12: 5.8, 13: 1.2, 14: 1.8, 15: 2.4, 16: 2.2,
        17: 2.2, 18: 2.8, 19: 2.6, 20: 5.4}
#   第 2 句之前：纸上的星图停 1 秒、淡去、叠入雾城；第 10 句之前：握笔的手停约 2 秒；第 12 句之前：两只手静留 5 秒；
#   第 18 句之前：整本书停 1.5 秒；第 19 句之前：合书（停半秒、合上、再停 1 秒）；第 20 句之前：山谷留白约 4 秒
# 2027-01-02 Lucia 定的停顿标准：句与句之间 0.9 秒，换场景 1.4 秒（前一句说完到后一句开口）。
# PAUSE = {第 k 句之前: 秒}；写在这里的按它算（盖过 GAPS），没写的是要停下来想一想、或画面上有无声动作的地方，仍照 GAPS。
PAUSE = {3:0.9,4:1.4,5:0.9,6:1.4,7:0.9,8:1.4,9:0.9,10:1.4,13:0.9,14:1.4,15:1.4,16:1.4,17:1.4,18:1.4}
TAIL = 9.5                      # 片名留 3 秒、退掉、山谷再留 3 秒、收暗 2 秒


def silences(p, noise=-34, d=0.10):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(p), '-af', f'silencedetect=noise={noise}dB:d={d}', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return st, en


def script_lines():
    t = (EP / 'script.md').read_text(encoding='utf-8'); out = []
    for _, _, title in PARTS:
        m = re.search(r'## ' + title + r'[^\n]*\n(.*?)(?=\n## |\Z)', t, re.S)
        out += [p.strip().strip('*') for p in m.group(1).split('\n\n') if p.strip() and not p.strip().startswith(('（', '*（'))]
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
        shutil.copyfile(SRC[i], p)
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
        if i + 1 in NOSUB: cues = []
        shots.append({'n0': round(n0, 2), 'n1': round(n0 + d, 2), 's0': round(n0 + lead + 0.15, 2), 's1': round(n0 + min(d, tail - 0.3), 2), 'cues': cues})
    return lines, shots, round(t + TAIL, 2), report


def marks(shots, dur):
    """换画和动作的时刻（js/scenes.js 用）。名字都以 z 开头，不和前面几幕撞。"""
    L = lambda k: shots[k - 1]
    C = lambda k, j: shots[k - 1]['cues'][j]['t0']
    M = {
        'zc0': 0.9, 'zc1': 2.9, 'zln': 2.2,                                            # 开始收圆；停在半径 330；星图的细线浮出来
        'zpap': C(1, 1) - 0.3, 'zout': L(1)['s1'] + 1.1, 'z02': L(1)['s1'] + 2.9,       # 夜色化成纸；纸上的星图淡去；叠入雾城（中点）
        'z03': C(3, 0), 'z04': L(4)['s0'] - 0.25, 'z05': L(5)['s0'] + 0.3,              # 推到共用窗景；同一处换成端咖啡的她；退回全幅
        'z06': L(6)['s0'] - 0.8, 'z07': L(7)['s0'] - 0.15,                              # 长椅上的老人；握钥匙的手
        'z08': L(8)['s0'] - 0.8, 'z09': L(9)['s0'] - 0.5,                               # 书桌前的她；落到握笔的手
        'z10': L(10)['s0'] - 1.1, 'z10l': L(10)['n0'] + 1.9,                            # 握笔的手让到右半边；左边握钥匙的手出来
        'z12r': L(12)['n0'] + 1.2, 'z12l': L(12)['n0'] + 5.3,                           # 右格退到她的脸；左格换成长椅上的老人
        'z14': L(14)['s0'] - 0.5,                                                      # 两幅缩成纸上的两张插画
        'z15': L(14)['s1'] + 1.0,                                                      # 灯下的星图（中点）
        'z16': L(16)['s0'] - 0.9, 'z16p': L(16)['n0'] + 3.1, 'z16f': L(16)['n0'] + 4.2,  # 暗场里的银幕；走进画里；满幅
        'z16b': L(16)['n0'] + 5.65, 'z16c': L(16)['n0'] + 7.75,                         # 父女牵手；书架
        'z17': L(17)['s0'] - 0.8, 'z17b': L(17)['n0'] + 5.1, 'z17c': L(17)['n0'] + 9.6,  # 回到窗前；开始退回书页；整本书
        'z18': L(18)['s0'] - 0.9, 'z18b': L(18)['s1'] + 0.85,                           # 肩后近景；合上书（中点）
        'z19': L(19)['s0'] - 0.35, 'z19b': L(19)['n0'] + 5.0,                           # 仰望的脸；山谷
        'z20': L(20)['s0'] - 1.6, 'z20o': L(20)['s1'] + 3.0,                            # 片名淡入；片名退去
    }
    M = {k: round(v, 2) for k, v in M.items()}
    order = ['zc0', 'zln', 'zc1', 'zpap', 'zout', 'z02', 'z03', 'z04', 'z05', 'z06', 'z07', 'z08', 'z09', 'z10', 'z10l', 'z12r', 'z12l', 'z14', 'z15',
             'z16', 'z16p', 'z16f', 'z16b', 'z16c', 'z17', 'z17b', 'z17c', 'z18', 'z18b', 'z19', 'z19b', 'z20', 'z20o']
    for a, b in zip(order, order[1:]):          # 停顿缩短以后：后一个时刻不许早于前一个（早了就顺延，并说一声）
        if M[b] < M[a]: print(f'  顺延 {b}: {M[b]} → {M[a]}'); M[b] = M[a]
    seq = [0.0] + [M[k] for k in order] + [dur]
    assert seq == sorted(seq), [(k, M[k]) for k in order]
    M['zend'] = round(dur - 2.0, 2)                                                   # 收暗
    return M, order


def art():
    from PIL import Image, ImageFilter
    A = EP / 'images'; img = OUT / 'img'; img.mkdir(exist_ok=True); P = OUT.parent
    E1, E2 = ROOT / 'episodes/ep01-destiny/images', ROOT / 'episodes/ep02-yogacara-world/images'
    save = lambda im, k, q=90: im.save(img / f'{k}.jpg', quality=q, optimize=True, progressive=True, subsampling=0)
    same = {'pp': 'act06', 'n32c': 'act07', 'n02': 'act00-01', 'n3w': 'act00-01', 'n16': 'act03', 'k17': 'act03', 'n23': 'act04', 'r10': 'act00-01',
            'sp': 'act03', 'n05': 'act00-01', 'r04': 'act00-01', 'r11': 'act00-01'}
    for k, p in same.items(): shutil.copyfile(P / p / 'img' / f'{k}.jpg', img / f'{k}.jpg')
    new = {'n33': A / '33.png', 'm04': A / 'M04.png', 'm05': A / 'M05.png', 'e02': E2 / 'act02-red-shawl/01.png'}
    for k, p in new.items():
        pic = Image.open(p).convert('RGB'); assert pic.size == (1672, 941), (k, pic.size); save(pic, k)
    # m04 只在 R11 的改动范围里和 r11 不同：别处逐像素相同才能在同一个取景里叠化
    a, b = np.asarray(Image.open(A / 'M04.png').convert('RGB')).astype(int), np.asarray(Image.open(E2 / 'act01-red-shawl/01.png').convert('RGB')).astype(int)
    ys, xs = np.nonzero(np.abs(a - b).max(2) > 0); assert xs.min() >= 620 and xs.max() <= 1170 and ys.min() >= 60 and ys.max() <= 470, (xs.min(), xs.max(), ys.min(), ys.max())
    # n3wp：窗前那幅印在 R04 右页上的样子（正片叠底纸色，高清）。做法和序幕的 n02p 一样，位置也一样
    RECT = (858, 241, 520, 293)
    r04 = Image.open(E1 / 'act01-red-shawl/02.png').convert('RGB')
    n3w = np.asarray(Image.open(A / '03-worried.png').convert('RGB')).astype(np.float32)
    paper = r04.crop((RECT[0], RECT[1], RECT[0] + RECT[2], RECT[1] + RECT[3])).resize((1672, 941), Image.BICUBIC).filter(ImageFilter.GaussianBlur(6))
    pp = np.clip(n3w * np.asarray(paper).astype(np.float32) / 255, 0, 255).astype(np.uint8)
    save(Image.fromarray(pp), 'n3wp')
    # pgs：同一幅印在 R11 右页上（页色约 243,201,151），只有 179 像素宽，存 716×403 的小图
    tint = np.array([243, 201, 151], np.float32) / 255 * 1.03
    save(Image.fromarray(np.clip(n3w * tint, 0, 255).astype(np.uint8)).resize((716, 403), Image.LANCZOS), 'pgs', 88)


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
