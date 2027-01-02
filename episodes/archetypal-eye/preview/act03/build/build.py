#!/usr/bin/env python3
"""《通过星图，重新观看生命》第三幕「父亲的钥匙」：整幕试片的素材、时间表、声音。

用法：  ~/.venvs/storybook/bin/python build/build.py          （在 preview/act03/ 里跑）
        --times 打印每条字幕的时刻；--no-audio 不出声音；--no-art 不重做图

旁白：to-seat/tts/2027-01-01-storybook-archetypal-eye-act03/n01–n13.wav（家里 Qwen3-TTS）。
出：audio/mix.mp3、audio/voice.mp3（网址加 ?amb=0 用它）、js/timeline.js、img/*、font/kai-subset.woff2。
原画文件本身不改；调整只落在 img/ 里（见 art()：童年那张整幅挪 1 像素、熄掉门灯）。
开头是第二幕的末帧（空办公室），先要在 ../act02/ 里跑过 build。
"""
import json, re, shutil, subprocess, sys, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
EP = OUT.parent.parent
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
TTS = Path('/srv/lucia-exchange/to-seat/tts/2027-01-01-storybook-archetypal-eye-act03')
N = 13
OVER = 4.0                      # 接在第二幕后面时，这一幕的开头和第二幕结尾的空办公室重叠这么多秒（../act00-03/ 用）

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿一字不差。每行含标点最多 16 字、最多两行。
CUES = [
    "也是在这一年，|她开始频繁地往父母家里跑。",
    "父亲的记忆力越来越差了。",
    "有一天下午，|她接到了一个陌生人的电话。",
    "父亲在离家不远的|一条街道上迷了路。",
    "她赶到的时候，|父亲正坐在路边的一张长椅上，|手里紧紧地攥着|一串家门的钥匙。",
    "看见她来了，|老人有些不好意思地笑了笑。",
    "他说，这几条路，|看起来怎么都那么像呢？",
    "那是一条她再熟悉不过的街道。",
    "小时候，每天放学，|父亲都会牵着她的手，|从这里走回家。",
    "在她童年的记忆里，|父亲似乎什么都知道。",
    "他知道应该走哪一条路，|知道坏了的东西应该怎样修理，|也知道遇到困难的时候|应该怎么办。",
    "即使后来她长大了，|有了自己的家庭和事业，|每当人生中遇到一些|难以抉择的事情时，|她依然习惯于|给父亲打一个电话。",
    "那天下午，|她接过父亲手里的钥匙，|牵着他的手，|沿着那条走过无数次的街道，|慢慢地往家走。",
]
CUTS = [[None] * (c.count('|')) for c in CUES]      # 句中切点离停顿远的，在这里手写（秒，从这一句录音开头算）
CUTS[4][1] = 5.27               # 「长椅上，｜手里」：这里换到钥匙特写
CUTS[12][1] = 3.64              # 「钥匙，｜牵着」：这里换到回家的背影
LEAD = 4.4                      # 开头：第二幕末帧的空办公室，树影漫开 → 叠成门前的树冠，再开口
GAP = 0.3
GAPS = {2: 1.2, 3: 2.2, 4: 2.4, 5: 1.3, 6: 2.0, 7: 1.0, 8: 2.4, 9: 1.6, 10: 1.8, 11: 0.9, 12: 1.8, 13: 2.6}     # 第 k 句之前留多久
# 2027-01-02 Lucia 定的停顿标准：句与句之间 0.9 秒，换场景 1.4 秒（前一句说完到后一句开口）。
# PAUSE = {第 k 句之前: 秒}；写在这里的按它算（盖过 GAPS），没写的是要停下来想一想、或画面上有无声动作的地方，仍照 GAPS。
PAUSE = {2:0.9,3:1.4,4:1.4,5:0.9,6:1.4,7:0.9,9:0.9,10:0.9,11:0.9,12:0.9,13:1.4}
TAIL = 3.6                      # 最后一句说完：天色转暗、门灯亮起（接第四幕）


def silences(p, noise=-34, d=0.10):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(p), '-af', f'silencedetect=noise={noise}dB:d={d}', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return st, en


def script_lines():
    t = (EP / 'script.md').read_text(encoding='utf-8')
    m = re.search(r'## 第三幕[^\n]*\n(.*?)(?=\n## |\Z)', t, re.S)
    return [p.strip() for p in m.group(1).split('\n\n') if p.strip() and not p.strip().startswith('（')]


def timing():
    lines = script_lines()
    assert len(lines) == N == len(CUES), len(lines)
    nar = json.loads((EP / 'narration/act03.json').read_text(encoding='utf-8'))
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
        'c01': 2.7, 'c01w': L(1)['s1'] + 0.6, 'c01f': L(2)['s1'] + 0.9,      # 空办公室 → 门前树冠（叠 2 秒）→ 退到全幅 → 推到父亲
        'c02': L(3)['s0'] - 0.9,                                             # 电话
        'c03': L(4)['s0'] - 1.1,                                             # 街口长椅：先看见两条路
        'c04': C(5, 2) - 0.1,                                                # 「手里紧紧地攥着」切钥匙
        'c05': L(6)['s0'] - 0.9, 'c05w': L(6)['s1'] + 0.5, 'c05e': L(7)['s1'] + 0.9,
        'c06': L(8)['s0'] - 1.1, 'past': L(9)['s0'] + 0.4, 'past1': L(10)['s0'] - 0.3,   # 无人的街 →「小时候」原地化成三十多年前
        'c07': C(11, 1) - 0.1, 'c07m': L(12)['s0'] - 0.2,                    # 「知道坏了的东西」切修灯
        'c08': L(12)['s0'] + 2.5, 'c08a': C(12, 2) - 0.3, 'c08b': C(12, 4) + 0.4,        # 灯对灯叠化 → 桌面 → 脸和电话
        'c09': L(13)['s0'] - 1.0, 'give': C(13, 1) + 0.35,                   # 回到钥匙 →「她接过」手松开
        'c10': C(13, 2) - 0.1, 'c10e': L(13)['s1'] + 1.0, 'dusk': L(13)['s1'] + 0.6,
    }
    M = {k: round(v, 2) for k, v in M.items()}
    order = ['c01', 'c01w', 'c01f', 'c02', 'c03', 'c04', 'c05', 'c05w', 'c05e', 'c06', 'past', 'past1', 'c07', 'c07m', 'c08', 'c08a', 'c08b', 'c09', 'give', 'c10', 'dusk', 'c10e']
    for a, b in zip(order, order[1:]):          # 停顿缩短以后：后一个时刻不许早于前一个（早了就顺延，并说一声）
        if M[b] < M[a]: print(f'  顺延 {b}: {M[b]} → {M[a]}'); M[b] = M[a]
    seq = [0.0] + [M[k] for k in order] + [dur]
    assert seq == sorted(seq), [(k, M[k]) for k in order]
    return M, order


def art():
    from PIL import Image
    import numpy as np, cv2
    A = EP / 'images'; img = OUT / 'img'; img.mkdir(exist_ok=True)
    shutil.copyfile(OUT.parent / 'act02/img/w13e.jpg', img / 'w13e.jpg')          # 第二幕末帧，和那边是同一个文件
    jpg = {'n14': '14', 'n15': '15', 'n16': '16', 'k17': '17', 'kt': '17-transfer', 'n18': '18', 'se': '19-empty', 'sn': '19', 'lp': '20', 'n21': '21'}
    sv = lambda pic, name, q=90: pic.save(img / f'{name}.jpg', quality=q, optimize=True, progressive=True, subsampling=0)
    for k, n in jpg.items():
        if (img / f'{k}.jpg').exists(): continue
        pic = Image.open(A / f'{n}.png').convert('RGB'); assert pic.size == (1672, 941), (k, pic.size)
        sv(pic, k)
    # sp：童年牵手。整幅挪 (+1,-1) 和无人的街对齐；门灯是亮着画的，这里熄掉（亮灯留给全幕结尾）。原画 19-past.png 不动
    if not (img / 'sp.jpg').exists():
        x = np.asarray(Image.open(A / '19-past.png').convert('RGB')).astype(np.float32)
        x = cv2.warpAffine(x, np.float32([[1, 0, 1], [0, 1, -1]]), (1672, 941), borderMode=cv2.BORDER_REPLICATE)
        x0, x1, y0, y1 = 1500, 1665, 170, 380
        r = x[y0:y1, x0:x1]; hsv = cv2.cvtColor(r / 255, cv2.COLOR_RGB2HSV)
        warm = ((hsv[..., 0] > 15) & (hsv[..., 0] < 65) & (hsv[..., 2] > 0.66)).astype(np.float32)      # 灯里的亮黄和墙上的光晕
        yy, xx = np.mgrid[y0:y1, x0:x1]; near = np.exp(-(((xx - 1582) / 52.0) ** 2 + ((yy - 275) / 66.0) ** 2))
        m = cv2.GaussianBlur(warm * near, (0, 0), 3)[..., None]
        g = r.mean(2, keepdims=True); off = (g * 0.55 + 18) * np.array([0.93, 0.97, 1.04], np.float32)  # 没亮的玻璃：灰蓝
        x[y0:y1, x0:x1] = r * (1 - m) + off * m
        sv(Image.fromarray(np.clip(x, 0, 255).astype(np.uint8)), 'sp')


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
    d2 = json.loads(re.search(r'window.TIMELINE = (\{.*?\});', (OUT.parent / 'act02/js/timeline.js').read_text(encoding='utf-8'), re.S).group(1))['dur']
    tl = {'dur': dur, 'tail': TAIL, 'over': OVER, 'leaf0': round(d2 - OVER, 2), 'audio': 'audio/mix.mp3?v=' + ver, 'audioVoice': 'audio/voice.mp3?v=' + ver, 'provisional': False, 'marks': M, 'shots': shots}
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
