#!/usr/bin/env python3
"""《通过星图，重新观看生命》第二幕「一座熟悉的办公楼」：整幕试片的素材、时间表、声音。

用法：  ~/.venvs/storybook/bin/python build/build.py          （在 preview/act02/ 里跑）
        --times 打印每条字幕的时刻；--no-audio 不出声音；--no-art 不重做图

旁白：to-seat/tts/2027-01-01-storybook-archetypal-eye-act02/n01–n09.wav（家里 Qwen3-TTS）。
出：audio/mix.mp3（旁白 + 环境声）、audio/voice.mp3（只有旁白，网址加 ?amb=0 用它）、js/timeline.js、img/*、font/kai-subset.woff2。
原画文件本身不改；合成和调色都只落在 img/ 里（见 art()）。
做法和 ../act00-01/build/build.py 一样，只是只有一幕。
"""
import json, re, shutil, subprocess, sys, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
EP = OUT.parent.parent
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
TTS = Path('/srv/lucia-exchange/to-seat/tts/2027-01-01-storybook-archetypal-eye-act02')
N = 9

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿一字不差。每行含标点最多 16 字、最多两行。
CUES = [
    "半年前，|她所在的公司|被一家新的集团收购了。",
    "几位共事多年的领导相继离职，|公司的组织架构图|也已经更换了好几个版本。",
    "有一天下午，|她拿着一份需要审批的文件，|在几个部门之间|来来回回地跑了好几趟。",
    "过去，|这样一份文件应该交给谁，|经过哪些人的签字，|她几乎闭着眼睛都能说出来。",
    "可是那一天，|每个人都告诉她，|这件事情如今|已经不再归自己负责了。",
    "至于究竟应该由谁来负责，|却没有人能够给她|一个确切的答复。",
    "去年年底，|老上司曾经和她谈起过|一次晋升的事情。",
    "如今，|那位上司已经离开了公司。",
    "那次谈话，|也仿佛从来没有发生过一样。",
]
CUTS = [[None] * (c.count('|')) for c in CUES]      # 句中切点离停顿远的，在这里手写（秒，从这一句录音开头算）
LEAD = 3.6                      # 开头：第一幕末帧的雾中楼 → 叠成玻璃竖框，再开口
GAP = 0.3
GAPS = {2: 1.9, 3: 2.1, 4: 1.9, 5: 1.6, 6: 1.9, 7: 2.6, 8: 1.5, 9: 1.1}     # 第 k 句之前留多久
# 2027-01-02 Lucia 定的停顿标准：句与句之间 0.9 秒，换场景 1.4 秒（前一句说完到后一句开口）。
# PAUSE = {第 k 句之前: 秒}；写在这里的按它算（盖过 GAPS），没写的是要停下来想一想、或画面上有无声动作的地方，仍照 GAPS。
PAUSE = {2:1.4,3:1.4,4:1.4,5:1.4,6:1.4,7:1.4,8:0.9,9:0.9}
TAIL = 5.0                      # 最后一句说完：停在空办公室（接第三幕）


def silences(p, noise=-34, d=0.10):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(p), '-af', f'silencedetect=noise={noise}dB:d={d}', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return st, en


def script_lines():
    t = (EP / 'script.md').read_text(encoding='utf-8')
    m = re.search(r'## 第二幕[^\n]*\n(.*?)(?=\n## |\Z)', t, re.S)
    return [p.strip() for p in m.group(1).split('\n\n') if p.strip() and not p.strip().startswith('（')]


def timing():
    lines = script_lines()
    assert len(lines) == N == len(CUES), len(lines)
    nar = json.loads((EP / 'narration/act02.json').read_text(encoding='utf-8'))
    for i, (l, c) in enumerate(zip(lines, CUES)):
        assert c.replace('|', '').replace('/', '') == l == nar[i]['subtitle'], f'第 {i+1} 句字幕和文稿不一致'
        for part in c.split('|'):
            rows = part.split('/')
            assert len(rows) <= 2 and all(len(r) <= 16 for r in rows), part
    v0 = HERE / 'voice'; v0.mkdir(exist_ok=True)
    shots, t, report = [], LEAD, []
    for i in range(N):
        parts = CUES[i].split('|')
        n_ch = [len(x.replace('/', '')) for x in parts]
        p = v0 / f'n{i+1:02d}.wav'; shutil.copyfile(TTS / f'n{i+1:02d}.wav', p)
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
        report.append(f'  第 {i+1:02d} 句 长 {d:.2f}，开口 {lead:.2f}，收声 {vend:.2f}')
        if i:
            g = GAPS.get(i + 1, GAP)
            if (i + 1) in PAUSE: g = max(0.05, PAUSE[i + 1] - (shots[-1]['n1'] - shots[-1]['s1']) - lead - 0.15)
            t += g
        n0 = t; t += d
        edges = [lead] + cuts + [min(d + 0.2, tail + 0.25)]
        assert len(edges) == len(parts) + 1 and edges == sorted(edges), (i + 1, edges)
        cues = [{'t0': round(n0 + edges[k], 2), 't1': round(n0 + edges[k + 1], 2), 'text': parts[k].replace('/', '\n')} for k in range(len(parts))]
        shots.append({'n0': round(n0, 2), 'n1': round(n0 + d, 2), 's0': round(n0 + lead + 0.15, 2), 's1': round(n0 + min(d, tail - 0.3), 2), 'cues': cues})
    return lines, shots, round(t + TAIL, 2), report


def marks(shots, dur):
    """换画的时刻（js/scenes.js 用）。"""
    L = lambda k: shots[k - 1]
    C = lambda k, j: shots[k - 1]['cues'][j]['t0']
    M = {
        'b01': 1.9, 'b01e': L(1)['s1'] + 0.9,                       # 雾中楼 → 玻璃竖框（叠 1.8 秒）→ 退到全幅
        'b02': L(2)['s0'] - 1.0, 'b02b': C(2, 1) - 0.25,            # 送别 →「公司的组织架构图」切公告板
        'b03': L(3)['s0'] - 1.1, 'b03b': C(3, 3) - 0.1,             # 走廊去 →「来来回回地」切回程
        'b04': L(4)['s0'] - 1.0, 'doc0': C(4, 2) - 0.3, 'doc1': L(4)['s1'] + 0.2,
        'b05': L(5)['s0'] - 0.8, 'b05b': C(5, 2) - 0.2,             # 退回文件 →「这件事情如今」切门口
        'b06': L(6)['s0'] - 1.1, 'fork0': C(6, 1) - 0.6, 'fork1': L(6)['s1'] + 0.4,
        'b07': L(7)['s0'] - 1.1, 'b07e': L(7)['s1'] + 0.9,
        'b08': L(8)['s0'] + 1.1,                                    # 「如今」起 2 秒叠化到空房
    }
    M = {k: round(v, 2) for k, v in M.items()}
    order = ['b01', 'b01e', 'b02', 'b02b', 'b03', 'b03b', 'b04', 'doc0', 'doc1', 'b05', 'b05b', 'b06', 'fork0', 'fork1', 'b07', 'b07e', 'b08']
    for a, b in zip(order, order[1:]):          # 停顿缩短以后：后一个时刻不许早于前一个（早了就顺延，并说一声）
        if M[b] < M[a]: print(f'  顺延 {b}: {M[b]} → {M[a]}'); M[b] = M[a]
    seq = [0.0] + [M[k] for k in order] + [dur]
    assert seq == sorted(seq), [(k, M[k]) for k in order]
    return M, order


def art():
    from PIL import Image, ImageDraw, ImageFilter
    import numpy as np, cv2
    A = EP / 'images'; img = OUT / 'img'; img.mkdir(exist_ok=True)
    jpg = {'n3w': '03-worried', 'e08': '08', 'e09': '09', 'c10': '10', 'c10r': '10-return', 'c10p': '10-point',
           'd11': '11', 'd11b': '11-back', 'f12': '12', 'w13e': '13-empty'}
    sv = lambda pic, name, q=90: pic.save(img / f'{name}.jpg', quality=q, optimize=True, progressive=True, subsampling=0)
    for k, n in jpg.items():
        if (img / f'{k}.jpg').exists(): continue
        pic = Image.open(A / f'{n}.png').convert('RGB'); assert pic.size == (1672, 941), (k, pic.size)
        sv(pic, k)
    W, H = 1672, 941
    # m03g：会议室。她身后的大玻璃没有反光提示，给室内加一层很淡的斜向反光和一点冷雾，女主不加（原画 M03.png 不动）
    if not (img / 'm03g.jpg').exists():
        src = cv2.imread(str(A / 'M03.png')); m = np.zeros(src.shape[:2], np.uint8)
        cv2.grabCut(src, m, (1380, 200, 292, 741), np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_RECT)
        mk = ((m == 1) | (m == 3)).astype(np.uint8); n_, lab, st, _ = cv2.connectedComponentsWithStats(mk)
        mk = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
        mkf = cv2.GaussianBlur(cv2.dilate(mk, np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 2)
        ref = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(ref)
        for x0, wd, al in ((980, 70, 70), (1090, 26, 50), (1230, 110, 60), (1420, 40, 45), (1520, 90, 55)):
            dr.polygon([(x0, 60), (x0 + wd, 60), (x0 + wd - 330, 941), (x0 - 330, 941)], fill=al)
        ref = np.asarray(ref.filter(ImageFilter.GaussianBlur(14))).astype(np.float32) / 255
        reg = np.zeros((H, W), np.float32); reg[60:, 560:] = 1; reg = cv2.GaussianBlur(reg, (0, 0), 25)
        M3 = np.asarray(Image.open(A / 'M03.png').convert('RGB')).astype(np.float32)
        al = (ref * reg * (1 - mkf))[..., None] * 0.55
        out = M3 * (1 - al) + np.array([236, 240, 244], np.float32) * al
        hz = (reg * (1 - mkf) * 0.06)[..., None]; out = out * (1 - hz) + np.array([225, 232, 240], np.float32) * hz
        sv(Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)), 'm03g')
    # w13：冬日谈话略调冷（原画 13.png 的日光和夏天一样暖）
    if not (img / 'w13.jpg').exists():
        x = np.asarray(Image.open(A / '13.png').convert('RGB')).astype(np.float32)
        g = x.mean(2, keepdims=True); x = g + (x - g) * 0.92
        x = x * np.array([0.965, 0.995, 1.04], np.float32)
        sv(Image.fromarray(np.clip(x, 0, 255).astype(np.uint8)), 'w13')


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
    tl = {'dur': dur, 'tail': TAIL, 'audio': 'audio/mix.mp3?v=' + ver, 'audioVoice': 'audio/voice.mp3?v=' + ver, 'provisional': False, 'marks': M, 'shots': shots}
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
