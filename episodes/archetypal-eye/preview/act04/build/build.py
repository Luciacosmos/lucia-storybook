#!/usr/bin/env python3
"""《通过星图，重新观看生命》第四幕「一本空白的计划手册」：整幕试片的素材、时间表、声音。

用法：  ~/.venvs/storybook/bin/python build/build.py          （在 preview/act04/ 里跑）
        --times 打印每条字幕的时刻；--no-audio 不出声音；--no-art 不重做图

旁白：to-seat/tts/2027-01-01-storybook-archetypal-eye-act04/n01–n11.wav（家里 Qwen3-TTS）。
录音不变速、不剪字；只在第 6、7 句录音自己的停顿里加了静音（STRETCH）。
出：audio/mix.mp3、audio/voice.mp3（网址加 ?amb=0 用它）、js/timeline.js、img/*、font/kai-subset.woff2。
原画文件本身不改；调整只落在 img/ 里（见 art()：客厅远景提亮、握笔手的袖子压暗）。
开头是第三幕的末帧（傍晚的家门口），先要在 ../act03/ 里跑过 build。
"""
import json, re, shutil, subprocess, sys, wave
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
EP = OUT.parent.parent
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
TTS = Path('/srv/lucia-exchange/to-seat/tts/2027-01-01-storybook-archetypal-eye-act04')
N = 11
OVER = 0.7                      # 接在第三幕后面时，这一幕的开头和第三幕结尾（门灯亮着的家门口）重叠这么多秒（../act00-04/ 用）

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿一字不差。每行含标点最多 16 字、最多两行。
CUES = [
    "还有一件事情，|她很少向别人提起。",
    "今年年初，|她像往常一样，|给自己买了一本/新的计划手册。",
    "可是，半年过去了，|那本手册里依然留着/大片大片的空白。",
    "有几个晚上，|等孩子们都睡着了，|她一个人坐在书桌前，|试着为自己规划一下/未来几年的生活。",
    "她写下了几个|曾经十分熟悉的愿望。",
    "升职，|增加收入，|换一所更大的房子。",
    "她看了很久，|又把它们一一划掉了。",
    "她说不清楚|自己究竟是怎么了。",
    "那些曾经让她满怀期待，|让她愿意为之/付出许多年努力的事情，|如今似乎已经很难再打动她了。",
    "她有些怀念|过去那个忙忙碌碌的自己。",
    "那时候的日子虽然辛苦，|可是每天早晨醒来，|她都知道自己为什么要起床，|又要到哪里去。",
]
# 在录音自己的停顿处加静音：{句: [(原录音里的时刻, 加几秒)]}。三个愿望之间原来只停 0.22 / 0.36 秒，来不及一行一行写；
# 「她看了很久，」后面原来只停 0.36 秒，加到约 3.2 秒，让她真的看一会儿。
STRETCH = {6: [(1.39, 1.0), (2.56, 1.2)], 7: [(1.82, 2.8)]}
CUTS = [[None] * (c.count('|')) for c in CUES]      # 句中切点（秒，从这一句加过静音的录音开头算）
CUTS[5] = [1.95, 4.35]          # 三个愿望
CUTS[6] = [4.45]                # 「她看了很久，｜又把」
HIDE = {7: (0, 2.5)}            # 第 7 句第一条字幕说完就收掉，不在安静里一直挂着：{句: (第几条, 从这一句开头算到几秒)}
LEAD = 2.6                      # 开头：第三幕末帧的门灯，叠成客厅远处的台灯，再开口（第三幕末句后已有 3.6 秒，这里净加 1.9 秒）
GAP = 0.3
GAPS = {2: 1.4, 3: 1.6, 4: 2.8, 5: 1.5, 6: 0.5, 7: 2.6, 8: 4.4, 9: 1.2, 10: 2.4, 11: 1.6}     # 第 k 句之前留多久
# 2027-01-02 Lucia 定的停顿标准：句与句之间 0.9 秒，换场景 1.4 秒（前一句说完到后一句开口）。
# PAUSE = {第 k 句之前: 秒}；写在这里的按它算（盖过 GAPS），没写的是要停下来想一想、或画面上有无声动作的地方，仍照 GAPS。
PAUSE = {2:1.4,3:1.4,4:1.4,5:1.4,7:1.4,9:0.9,10:1.4,11:1.4}
TAIL = 3.2                      # 最后一句说完：路一直伸向远处（接第五幕）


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
    t = (EP / 'script.md').read_text(encoding='utf-8')
    m = re.search(r'## 第四幕[^\n]*\n(.*?)(?=\n## |\Z)', t, re.S)
    ps = [p.strip() for p in m.group(1).split('\n\n') if p.strip() and not p.strip().startswith('（')]
    return ps


def timing():
    nar = json.loads((EP / 'narration/act04.json').read_text(encoding='utf-8'))
    lines = [q['subtitle'] for q in nar]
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
        if i + 1 in STRETCH: stretch(TTS / f'n{i+1:02d}.wav', p, STRETCH[i + 1])
        else: shutil.copyfile(TTS / f'n{i+1:02d}.wav', p)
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
    k1 = L(7)['n0'] + 5.05
    M = {
        'd01': 1.7,                                                          # 门灯 → 客厅远处的台灯（叠 2 秒）
        'd02': L(2)['s0'] - 0.9,                                             # 年初的书架
        'd03': L(3)['s0'] - 0.9,                                             # 空白的手册
        'd04': L(4)['s0'] - 1.1, 'd04f': C(4, 2) - 0.2, 'd04h': C(4, 3) + 0.3,   # 灯 → 脸 → 握笔的手
        'd05': L(5)['s0'] - 0.8,                                             # 纸面：手带着笔进来
        'w1': L(6)['n0'] + 0.25, 'w2': L(6)['n0'] + 2.55, 'w3': L(6)['n0'] + 4.95, 'w3e': L(6)['n0'] + 7.45,   # 三行字各从哪一刻写起；第三行写完
        'd06': L(7)['s0'] - 1.0,                                             # 她看着
        'd07': L(7)['n0'] + 4.1, 'k1': k1, 'k2': k1 + 1.35, 'k3': k1 + 2.85, 'k3e': k1 + 4.0,      # 回到纸面；三条划线
        'd08': L(8)['s0'] - 1.3, 'd08f': L(9)['s0'] + 0.3, 'd08r': C(9, 2) - 0.6,    # 放下的笔 → 脸和倒影 → 顺着目光移向倒影
        'd09': L(10)['s0'] - 1.1,                                            # 过去写满的手册
        'd10': L(11)['s0'] - 1.1, 'd10w': C(11, 1) + 0.2, 'plain': L(11)['s1'] - 1.2,    # 上班路：退到全幅；纸边淡掉
    }
    M = {k: round(v, 2) for k, v in M.items()}
    order = ['d01', 'd02', 'd03', 'd04', 'd04f', 'd04h', 'd05', 'w1', 'w2', 'w3', 'w3e', 'd06', 'd07', 'k1', 'k2', 'k3', 'k3e', 'd08', 'd08f', 'd08r', 'd09', 'd10', 'd10w', 'plain']
    for a, b in zip(order, order[1:]):          # 停顿缩短以后：后一个时刻不许早于前一个（早了就顺延，并说一声）
        if M[b] < M[a]: print(f'  顺延 {b}: {M[b]} → {M[a]}'); M[b] = M[a]
    seq = [0.0] + [M[k] for k in order] + [dur]
    assert seq == sorted(seq), [(k, M[k]) for k in order]
    return M, order


def art():
    from PIL import Image
    A = EP / 'images'; img = OUT / 'img'; img.mkdir(exist_ok=True)
    shutil.copyfile(OUT.parent / 'act03/img/sn.jpg', img / 'sn.jpg')               # 第三幕末帧，和那边是同一个文件
    jpg = {'d05': '05', 'd6b': '06-blank', 'n23': '23', 'n23l': '23-look', 'pg': '24-page', 'pw': '24', 'n25': '25', 'd06': '06', 'd07': '07'}
    sv = lambda pic, name, q=90: pic.save(img / f'{name}.jpg', quality=q, optimize=True, progressive=True, subsampling=0)
    for k, n in jpg.items():
        pic = Image.open(A / f'{n}.png').convert('RGB'); assert pic.size == (1672, 941), (k, pic.size)
        sv(pic, k, 92 if k in ('pg', 'pw') else 90)
    # n22：客厅远景画得很暗（左半幅亮度 33），整幅提亮（gamma 0.72）。原画 22.png 不动
    x = np.asarray(Image.open(A / '22.png').convert('RGB')).astype(np.float32) / 255
    sv(Image.fromarray(np.clip(255 * x ** 0.72, 0, 255).astype(np.uint8)), 'n22')
    # hand：握笔的手（真实透明）。袖子比中景亮约 30，从手腕往袖口压暗到八成八。原画 24-hand.png 不动
    h = np.asarray(Image.open(A / '24-hand.png').convert('RGBA')).astype(np.float32); assert h.shape == (941, 1672, 4)
    k = 1 - 0.12 * np.clip((np.arange(1672) - 860) / 200.0, 0, 1)
    h[..., :3] *= k[None, :, None]
    Image.fromarray(np.clip(h, 0, 255).astype(np.uint8), 'RGBA').save(img / 'hand.png', optimize=True)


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
