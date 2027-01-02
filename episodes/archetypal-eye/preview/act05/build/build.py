#!/usr/bin/env python3
"""《通过星图，重新观看生命》第五幕「让我们再看一遍」（原文稿第五、六、七幕）：整幕试片的素材、时间表、声音。

用法：  ~/.venvs/storybook/bin/python build/build.py          （在 preview/act05/ 里跑）
        --times 打印每条字幕的时刻；--no-audio 不出声音；--no-art 不重做图

旁白：to-seat/tts/2027-01-01-storybook-archetypal-eye-act05、act06、act07 三个目录共 34 句（家里 Qwen3-TTS），
接成一个时间表：第 1–9 句是原第五幕，10–21 是原第六幕，22–34 是原第七幕。录音一字没动，不变速，没有加静音。
出：audio/mix.mp3、audio/voice.mp3（网址加 ?amb=0 用它）、js/timeline.js、img/*、font/kai-subset.woff2。
原画文件本身不改。img/ 里的图大多从前面几幕的 img/ 原样拷来（同一个文件，接成一段时不重复），所以先要在
../act00-01/、../act02/、../act03/、../act04/ 里各跑过 build。只有 n26.jpg（建筑骨架）是这里新出的。
"""
import json, re, shutil, subprocess, sys, wave
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
EP = OUT.parent.parent
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
TTSROOT = Path('/srv/lucia-exchange/to-seat/tts')
PARTS = [('05', 9, '第五幕'), ('06', 12, '第六幕'), ('07', 13, '第七幕')]      # 原文稿的三幕：目录号、句数、文稿里的标题
SRC = [(a, k + 1) for a, n, _ in PARTS for k in range(n)]                       # 第 i 句 → （哪个目录，第几个 wav）
N = 34
OVER = 0.7                      # 接在第四幕后面时，这一幕的开头和第四幕结尾（上班路全幅）重叠这么多秒（../act00-05/ 用）

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿一字不差。每行含标点最多 16 字、最多两行。
CUES = [
    "故事讲到这里，|让我们暂时停下来。",
    "一家正在经历重组的公司。",
    "一位记忆力逐渐衰退的父亲。",
    "还有一个渐渐失去了/生活目标的中年女人。",
    "这些事情，|各自有着不同的成因。",
    "不过今天，|让我们暂时放下/对于原因的追问。",
    "也暂时不去考虑，|她接下来应该怎么办。",
    "只是安静地，|再看一遍这些画面。",
    "看看在这些看似彼此无关的/事情之间，|我们能否感受到/某种相似之处。",
    "一家公司之所以能够/有条不紊地运转，|除了我们看得见的办公楼、/桌椅和工作人员之外，|还有许多平日里/不太容易被我们注意到的东西。",
    "比如，|人与人之间的职责划分，|上下级之间的隶属关系，|以及一套大家共同遵循的/办事规则。",
    "它们如同一座建筑内部的骨架，|支撑着整个公司的日常运转。",
    "在一个人的一生中，|也有许多这样看不见的支撑。",
    "对于年幼的她来说，|父亲就是其中之一。",
    "在那个她还不太了解/这个世界的年纪，|父亲的经验与判断，|曾经为她提供了一份/关于生活的确定感。",
    "后来，她渐渐长大。",
    "她开始建立自己的生活准则，|为自己设定目标，|安排未来。",
    "一家公司的规章制度。",
    "一个孩子眼中的父亲。",
    "一个成年人内心深处的/人生信念。",
    "它们在形式上是如此不同，|却都在以各自的方式，|为我们的生命提供着|结构、秩序、支撑与方向。",
    "那么，过去这一年，|这些曾经支撑着她的事物，|又发生了怎样的变化呢？",
    "让我们回到故事开始的/那个早晨。",
    "她站在办公室的窗前，|望着远处笼罩在晨雾中的城市。",
    "雾是一种很奇妙的东西。",
    "它没有坚硬的形体，|也没有清晰的边界。",
    "它只是静静地弥漫开来，|穿过街道，漫过屋顶，|萦绕在一栋栋高楼之间。",
    "渐渐地，|那些原本轮廓分明的建筑，|开始融入同一片/朦胧的白色之中。",
    "建筑与天空之间的分界，|也变得越来越难以辨认。",
    "如果我们将目光/从窗外收回来，|再看看这个女人/过去一年的生活……",
    "我们是否也能在其中/感受到这样一片雾？",
    "它仿佛弥漫在那张/反复修改的组织架构图上。",
    "弥漫在父亲日渐模糊的记忆里。",
    "也弥漫在她曾经清晰可见的未来。",
]
STRETCH = {}
CUTS = [[None] * (c.count('|')) for c in CUES]      # 句中切点离停顿远的，在这里手写（秒，从这一句录音开头算）
HIDE = {}
LEAD = 0.8                      # 开头：第四幕末帧的上班路全幅，原样停住（第四幕末句后已有 3.2 秒，这里几乎不再加）
GAP = 1.0
GAPS = {2: 1.7, 3: 1.5, 4: 1.5, 5: 2.2, 6: 0.9, 7: 0.8, 8: 1.8, 9: 0.9, 10: 8.0, 11: 1.0, 12: 1.3, 13: 2.2, 14: 0.9, 15: 1.6, 16: 1.8, 17: 1.0,
        18: 2.4, 19: 1.0, 20: 1.0, 21: 1.3, 22: 2.2, 23: 1.6, 24: 0.9, 25: 2.0, 26: 0.8, 27: 0.9, 28: 1.6, 29: 1.0, 30: 2.4, 31: 0.8, 32: 3.4, 33: 1.5, 34: 1.6}     # 第 k 句之前留多久（第 10 句前：三联画到齐后的 6 秒留白）
# 2027-01-02 Lucia 定的停顿标准：句与句之间 0.9 秒，换场景 1.4 秒（前一句说完到后一句开口）。
# PAUSE = {第 k 句之前: 秒}；写在这里的按它算（盖过 GAPS），没写的是要停下来想一想、或画面上有无声动作的地方，仍照 GAPS。
PAUSE = {2:1.4,3:1.4,4:1.4,5:1.4,6:0.9,7:0.9,8:1.4,9:0.9,11:0.9,12:1.4,13:1.4,14:0.9,15:1.4,16:1.4,17:1.4,18:1.4,19:0.9,20:0.9,21:0.9,22:0.9,23:1.4,24:0.9,25:1.4,26:0.9,27:0.9,28:1.4,29:0.9,30:1.4,31:0.9,33:1.4,34:1.4}
TAIL = 4.2                      # 最后一句说完：字淡进纸里，停在空白的纸上（接制作第六幕）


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
    lines = [q['subtitle'] for a, _, _ in PARTS for q in json.loads((EP / f'narration/act{a}.json').read_text(encoding='utf-8'))]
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
        src = TTSROOT / f'2027-01-01-storybook-archetypal-eye-act{SRC[i][0]}' / f'n{SRC[i][1]:02d}.wav'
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
    """换画和动作的时刻（js/scenes.js 用）。"""
    L = lambda k: shots[k - 1]
    C = lambda k, j: shots[k - 1]['cues'][j]['t0']
    M = {
        'e02': L(2)['s0'] - 0.9, 'e03': L(3)['s0'] - 0.8, 'e04': L(4)['s0'] - 0.8,                 # 公司、父亲、她：三个远景
        'e05': L(5)['s0'] - 1.1, 'e05f': L(6)['s1'] + 0.2,                                         # 书桌：笔和手册 → 脸和倒影
        'e06': L(8)['s0'] - 0.9, 't1': L(8)['s0'] + 0.3, 't2': L(9)['s0'] + 0.2, 't3': C(9, 1) + 0.1,   # 纸面；三格依次出现，话说完时到齐
        'e07': L(10)['s0'] - 1.2, 'e07b': C(11, 1) - 0.3, 'e07c': C(11, 2) - 0.3,                  # 会议室 → 递文件 → 组织架构图
        'e08': L(12)['s0'] - 0.4, 'e08w': C(12, 1) - 0.4,                                          # 线框叠成梁柱；后半句退到全幅
        'e09': L(13)['s0'] - 1.1, 'e10': L(15)['s0'] - 1.0,                                        # 童年的街；修灯
        'e11': L(16)['s0'] - 0.8, 'e11b': L(17)['s0'] - 0.5,                                       # 长大后的她 → 写满的手册
        'e12': L(18)['s0'] - 1.1, 'u1': L(18)['s0'] - 0.2, 'u2': L(19)['s0'] - 0.2, 'u3': L(20)['s0'] - 0.2,   # 第二组三联画：三格随三个短句出现
        'e13': L(23)['s0'] - 1.1, 'e13w': L(24)['s0'] + 0.3,                                       # 回到那个早晨；顺她的目光看向窗外
        'e14': L(25)['s0'] - 0.6, 'e14s': L(26)['s1'] + 0.2, 'e15': L(28)['s0'] - 0.8, 'far': C(28, 1), 'far1': L(29)['s1'] + 0.3,   # 只剩城市 → 街道 → 远楼；远处的雾变浓
        'e16': L(30)['s0'] - 0.3, 'e16p': C(30, 1) + 0.2, 'e16w': L(31)['s0'] - 0.3,               # 镜头收回来；换回她；退开
        'e17': L(32)['s0'] - 1.0, 'e18': L(33)['s0'] - 0.8, 'e19': L(34)['s0'] - 0.8, 'fadew': L(34)['s0'] + 1.0,     # 组织图；街口；手册上的字淡掉
    }
    M = {k: round(v, 2) for k, v in M.items()}
    order = ['e02', 'e03', 'e04', 'e05', 'e05f', 'e06', 't1', 't2', 't3', 'e07', 'e07b', 'e07c', 'e08', 'e08w', 'e09', 'e10', 'e11', 'e11b', 'e12', 'u1', 'u2', 'u3',
             'e13', 'e13w', 'e14', 'e14s', 'e15', 'far', 'far1', 'e16', 'e16p', 'e16w', 'e17', 'e18', 'e19', 'fadew']
    for a, b in zip(order, order[1:]):          # 停顿缩短以后：后一个时刻不许早于前一个（早了就顺延，并说一声）
        if M[b] < M[a]: print(f'  顺延 {b}: {M[b]} → {M[a]}'); M[b] = M[a]
    seq = [0.0] + [M[k] for k in order] + [dur]
    assert seq == sorted(seq), [(k, M[k]) for k in order]
    return M, order


def art():
    from PIL import Image
    A = EP / 'images'; img = OUT / 'img'; img.mkdir(exist_ok=True); P = OUT.parent
    # 前面几幕用过的图原样拷来（同一个文件）：文件名 → 出自哪一段
    same = {'d07': 'act04', 'n22': 'act04', 'n25': 'act04', 'd06': 'act04', 'd6b': 'act04', 'f12': 'act02', 'e09': 'act02', 'd11': 'act02',
            'n16': 'act03', 'sp': 'act03', 'lp': 'act03', 'n21': 'act03', 'm02': 'act00-01', 'n02': 'act00-01', 'n3w': 'act00-01'}
    for k, p in same.items(): shutil.copyfile(P / p / 'img' / f'{k}.jpg', img / f'{k}.jpg')
    pic = Image.open(A / '26.png').convert('RGB'); assert pic.size == (1672, 941)
    pic.save(img / 'n26.jpg', quality=90, optimize=True, progressive=True, subsampling=0)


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
