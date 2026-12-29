#!/usr/bin/env python3
"""第二集第四幕 · 当心灵与世界分离：整幕试片的素材和时间表。

用法：  python build/build.py          （在 preview/act04/ 里跑；要用装了 pillow fonttools brotli 的 python）

有 build/voice/voice0/n01–n18.wav（原录音，没有重配；voice0 是指向 to-seat/tts 的链接）（家里 Qwen3-TTS 配的旁白）就按真实录音排时间；没有就按字数估一份暂定时间表
（provisional=true，没有声音），先看画面用。
出：audio/act04.mp3、js/timeline.js、img/*.jpg、font/kai-subset.woff2。系统里要有 ffmpeg。
"""
import json, re, subprocess, sys, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
EP = OUT.parent.parent
ROOT = EP.parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
N = 18

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿第四幕一字不差。每行含标点最多 16 字、最多两行。
# 换画的地方都落在分条处（见 js/scenes.js 的 C(k, j)）。
CUES = [
    "如果我们将目光/从自己的身体，|进一步移向周围的自然世界，|就会发现，|这种对于心灵与物质的划分，|也深刻地影响了/我们理解整个宇宙的方式。",
    "随着笛卡尔的心物二元论|与近代机械论的发展，|一种深刻影响了现代人的世界观/逐渐形成。",
    "在这种世界观中，|宇宙如同一部巨大的机器，|按照客观的物理规律运行。|自然界的现象，|原则上都可以通过/物质及其运动、|相互作用|以及因果规律加以解释。",
    "随着这种世界观的进一步发展，|自然界逐渐失去了|原本被赋予的神圣性、|灵性与内在目的，|意识、情感、价值与意义|则被越来越多地/归属于人类的主观世界。",
    "这也是近代机械论所推动的|世界「祛魅」/（Disenchantment）过程的|一个重要方面。",
    "我们依然会在仰望星空的时候，|感受到宇宙的浩瀚与神秘。",
    "依然会在一轮明月之下，|思念远方的亲人。",
    "也依然会在秋天飘落的树叶之中，|感受到生命的无常。",
    "然而，|在这样一种世界观中，|神秘、|思念|与感慨，|都属于人的心灵。",
    "至于星辰、|月亮|与树叶本身，|则按照各自的自然规律|存在和运行着。",
    "我们逐渐习惯于/将世界划分为两个领域，|一个是内在的主观世界，|一个是外在的客观世界。",
    "而「我」，|则是一个具有意识的主体，|生活在一个/独立于我的客观世界之中。",
    "这种世界观已经如此深入/我们的日常认知，|以至于我们很少意识到，|它本身也是一种/关于世界本质的哲学假设。",
    "当我们带着这样的世界观/进入占星学时，|自然就会产生一些疑问。",
    "如果星图描述的是我的心理结构，|为什么它还能够描述/发生在我身上的外在事件？",
    "如果星图描述的是/客观物质世界中天体的运行，|又为什么它能够如此细致地/刻画我的内心活动？",
    "那遥远的星辰，|与此刻正在仰望星辰的我们，|究竟有着怎样的关系？",
    "而内在与外在的这种划分，|是否就是经验世界/本来的面貌呢？",
]
CUTS = [[None] * (c.count('|')) for c in CUES]      # 句中切点离停顿远的，在这里手写（秒，从这一句录音开头算）
CUTS[8][3] = 5.17               # 「思念｜与感慨」：两个词之间只有 0.04 秒的气口，量出来的
CUTS[9][1] = 2.63               # 「月亮｜与树叶本身」：同上
# 在录音自己的停顿处加静音：{句: {第几个切点（从 0 数）: 加几秒}}。只在画面跟不上的地方用。
STRETCH = {
    4: {3: 1.1},             # 「灵性与内在目的，」之后：让泉神多留一会儿，再换成空石
    9: {2: 0.75, 3: 0.75, 4: 0.5},   # 神秘、｜思念｜与感慨，｜：三次回看，一个词一幅
    10: {0: 0.6, 1: 1.0},    # 星辰、｜月亮｜与树叶本身：三次无人的取景
}
LEAD = 1.0                       # 开头：接第三幕末帧（窗边整幅，不暗场；第三幕末尾已经留了 5 秒）
GAP = 0.3
GAPS = {                         # 第 k 句之前留多久
    2: 2.6,      # 山巅的火和银河多留一会儿 → 笛卡尔
    3: 1.4,      # → 钟表宇宙
    4: 2.2,      # 拆开的钟 → 天球之书
    5: 2.6,      # 水静下来，看清水里的眼睛 → 空石
    6: 2.6,      # 空石留一会儿 → 草坡
    7: 2.6,      # 银河整幅停住 → 江上
    8: 2.2,      # → 银杏
    9: 2.4,      # 叶子落在掌心，停
    10: 1.8,
    11: 2.6,     # 叶子悬着 → 博物馆
    12: 2.0,     # 蓝蝶 → 大厅
    13: 2.8,     # 从鲸首看到尾椎 → 画
    14: 3.0,     # 两个河谷同时看清 → 书页
    15: 1.8,
    16: 2.0,
    17: 2.2,
    18: 2.6,
}
PREV_CUT = 0.0                   # 整集里第三幕尾巴裁掉的秒数（episode/build/build.py 的 CUT）
TAIL = 6.0                       # 最后一句说完：入夜的河谷整幅停住（不收暗，第五幕从这里接）
RATE, BASE = 0.232, 0.35         # 没有录音时：每字（含标点）多少秒


def silences(p):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(p), '-af', 'silencedetect=noise=-34dB:d=0.10', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return st, en


def art():
    """原画转成 jpg；两张透明层裁小；泉神合成到空石的底图上；找出星点和灯火的位置（js/spots-data.js）。"""
    from PIL import Image
    import numpy as np, cv2
    e4 = EP / 'images/act04-red-shawl'
    src = {f'n{k:02d}': e4 / f'{k:02d}.png' for k in range(1, 18)}
    src.update(n11b=e4 / '11-noleaf.png', p11=EP / 'images/act03-red-shawl/11.png', d11=EP / 'images/act02-red-shawl/11.png',
               k04=EP.parent / 'ep01-destiny/images/act05-red-shawl/04.png',
               b01=EP / 'images/act01-red-shawl/01.png', b02=EP / 'images/act01-red-shawl/02.png', b04=EP / 'images/act01-red-shawl/04.png', b05=EP / 'images/act01-red-shawl/05.png')
    for k, p in src.items():
        dst = OUT / f'img/{k}.jpg'
        if dst.exists(): continue
        pic = Image.open(p).convert('RGB'); assert pic.size == (1672, 941), (k, pic.size)
        pic.save(dst, quality=90, optimize=True, progressive=True, subsampling=0)
    lay = {}
    for name, fn in (('leaf', '11-leaf.png'), ('refl', '13-reflection.png')):          # 透明层：按不透明的范围裁小，记下左上角
        im = Image.open(e4 / fn); assert im.size == (1672, 941) and im.mode == 'RGBA'
        al = np.array(im)[..., 3]; ys, xs = np.where(al > 4)
        box = (max(xs.min() - 4, 0), max(ys.min() - 4, 0), min(xs.max() + 5, 1672), min(ys.max() + 5, 941))
        im.crop(box).save(OUT / f'img/{name}.png', optimize=True); lay[name] = [int(box[0]), int(box[1]), int(box[2] - box[0]), int(box[3] - box[1])]
    # 泉神：N05 和 N06 是分别画的，人物以外的苔、水纹也有细微不同。把 N05 的人物那一块（软边）贴到 N06 上，
    # 这样 10 → 11 换画时岩石、瀑布、水光一个像素都不动，只有她不见了。
    a5 = np.array(Image.open(e4 / '05.png').convert('RGB')).astype(np.float32); a6 = np.array(Image.open(e4 / '06.png').convert('RGB')).astype(np.float32)
    m = np.zeros((941, 1672), np.float32); cv2.ellipse(m, (345, 470), (190, 255), 0, 0, 360, 1.0, -1); m = cv2.GaussianBlur(m, (0, 0), 28)[..., None]
    Image.fromarray(np.clip(a6 * (1 - m) + a5 * m, 0, 255).astype(np.uint8)).save(OUT / 'img/n05c.jpg', quality=90, optimize=True, progressive=True, subsampling=0)
    # 星点和灯火：在原画上找亮点，程序加的闪烁正好落在画里的星和灯上
    def peaks(k, kind, box, cap):
        a = np.array(Image.open(src[k]).convert('RGB')).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
        v = a.max(2); bl = cv2.blur(v, (25, 25)); loc = cv2.dilate(v, np.ones((9, 9), np.uint8))
        if kind == 's': ok = (v >= 205) & (v == loc) & (bl < 120) & (cv2.blur(b, (25, 25)) > cv2.blur(r, (25, 25)))
        else: ok = (r >= 235) & (g >= 175) & (b < 170) & (v == loc) & (bl < 150)
        x0, y0, x1, y1 = box; ys, xs = np.where(ok[y0:y1, x0:x1]); pts = sorted(zip(v[y0:y1, x0:x1][ys, xs] - bl[y0:y1, x0:x1][ys, xs], xs + x0, ys + y0), reverse=True)
        out = []
        for _, x, y in pts:
            if all((x - q[0]) ** 2 + (y - q[1]) ** 2 > 22 ** 2 for q in out): out.append([int(x), int(y)])
            if len(out) >= cap: break
        return out
    SP = {'n02': {'s': peaks('n02', 's', (0, 0, 1672, 520), 90)}, 'n03': {'s': peaks('n03', 's', (150, 0, 1672, 420), 60)},
          'n08': {'s': peaks('n08', 's', (300, 0, 1672, 330), 80)}, 'n09': {'s': peaks('n09', 's', (0, 0, 1672, 470), 110)},
          'n10': {'s': peaks('n10', 's', (0, 0, 1672, 330), 30), 'w': peaks('n10', 'w', (560, 380, 1672, 900), 80)},
          'n17': {'s': peaks('n17', 's', (0, 0, 1672, 300), 80), 'w': peaks('n17', 'w', (0, 330, 1672, 760), 90)}}
    (OUT / 'js/spots-data.js').write_text('/* build/build.py 生成，别手改 */\nwindow.SPOTS = ' + json.dumps(SP) + ';\nwindow.LAYERS = ' + json.dumps(lay) + ';\n', encoding='utf-8')
    print('图层', lay, '亮点', {k: {a: len(b) for a, b in v.items()} for k, v in SP.items()})


def main():
    import script_stats as S
    lines = S.acts('ep02')[3][1]
    assert len(lines) == N == len(CUES), len(lines)
    nar = json.loads((EP / 'narration/act04.json').read_text(encoding='utf-8'))
    for i, (l, c) in enumerate(zip(lines, CUES)):
        assert c.replace('|', '').replace('/', '') == l == nar[i]['subtitle'], f'第 {i+1} 句字幕和文稿不一致'
        for part in c.split('|'):
            rows = part.split('/')
            assert len(rows) <= 2 and all(sum(0.5 if ord(ch) < 128 else 1 for ch in r) <= 16 for r in rows), part
    voiced = all((HERE / 'voice0' / f'n{i+1:02d}.wav').exists() for i in range(N))
    (HERE / 'voice').mkdir(exist_ok=True)
    shots, t, report = [], LEAD, []
    for i in range(N):
        p = HERE / 'voice0' / f'n{i+1:02d}.wav'
        if voiced:
            with wave.open(str(p)) as w:
                d = w.getnframes() / w.getframerate()
            st, en = silences(p)
            en = en + [d] * (len(st) - len(en))
        else:
            d, st, en = BASE + RATE * len(lines[i]), [], []
        lead = max(0.0, en[0] - 0.15) if st and st[0] < 0.05 else 0.0     # 录音开头的静音：字幕晚一点出
        tail = st[-1] + 0.3 if st and st[-1] > d - 0.9 else d             # 录音结尾的静音：字幕不用等它
        vend = st[-1] if st and st[-1] > d - 0.9 else d
        mids = [(a + b) / 2 for a, b in zip(st, en) if a > lead + 0.3 and b < vend - 0.2]
        parts = CUES[i].split('|')
        n_ch = [len(x.replace('/', '')) for x in parts]
        cuts, acc = [], 0
        for k in range(len(parts) - 1):
            acc += n_ch[k]
            est = lead + (vend - lead) * acc / sum(n_ch)
            if CUTS[i][k] is not None:
                cuts.append(CUTS[i][k]); report.append(f'  第 {i+1:02d} 句 切点 {CUTS[i][k]:.2f}（手写）')
                continue
            best = min(mids, key=lambda m: abs(m - est)) if mids else None
            if best is not None and abs(best - est) <= 0.7 and (not cuts or best > cuts[-1] + 0.4):
                cuts.append(round(best, 2)); report.append(f'  第 {i+1:02d} 句 切点 {best:.2f}（停顿；按字数估 {est:.2f}）「{parts[k][-4:]}｜{parts[k+1][:4]}」')
            else:
                cuts.append(round(est, 2)); report.append(f'  第 {i+1:02d} 句 切点 ~{est:.2f}（没有停顿，按字数估的）「{parts[k][-4:]}｜{parts[k+1][:4]}」')
        if voiced:                                # 加停顿：在切点（录音自己的停顿正中）插静音，写到 build/voice/
            st_ = STRETCH.get(i + 1, {})
            with wave.open(str(p)) as w:
                par = w.getparams(); raw = w.readframes(w.getnframes())
            fb, pieces, last, acc, nc = par.sampwidth * par.nchannels, [], 0, 0.0, []
            for k, c in enumerate(cuts):
                if k in st_:
                    pos = int(c * par.framerate) * fb
                    pieces += [raw[last:pos], b'\0' * (int(st_[k] * par.framerate) * fb)]; last = pos
                    acc += st_[k]; nc.append(round(c + acc - 0.1, 2))      # 字幕和画面在加长的停顿快结束时换
                else: nc.append(round(c + acc, 2))
            pieces.append(raw[last:])
            with wave.open(str(HERE / 'voice' / f'n{i+1:02d}.wav'), 'wb') as w:
                w.setparams(par); w.writeframes(b''.join(pieces))
            cuts = nc; d += acc; tail += acc
        if i: t += GAPS.get(i + 1, GAP)
        n0 = t; t += d
        edges = [lead] + cuts + [min(d + 0.2, tail + 0.25)]
        assert len(edges) == len(parts) + 1 and edges == sorted(edges), (i + 1, edges)
        cues = [{'t0': round(n0 + edges[k], 2), 't1': round(n0 + edges[k + 1], 2), 'text': parts[k].replace('/', '\n')} for k in range(len(parts))]
        shots.append({'n0': round(n0, 2), 'n1': round(n0 + d, 2), 's0': round(n0 + lead + 0.15, 2), 's1': round(n0 + min(d, tail - 0.3), 2), 'cues': cues})
    dur = round(t + TAIL, 2)

    (OUT / 'audio').mkdir(exist_ok=True)
    audio = ''
    if voiced:
        args = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-t', str(dur), '-i', 'anullsrc=r=44100:cl=stereo']
        flt, mix = [], '[0:a]'
        for i in range(N):
            args += ['-i', str(HERE / 'voice' / f'n{i+1:02d}.wav')]
            flt.append(f'[{i+1}:a]aresample=44100,adelay={int(shots[i]["n0"]*1000)}:all=1[a{i}]'); mix += f'[a{i}]'
        flt.append(f'{mix}amix=inputs={N+1}:normalize=0:duration=first,alimiter=limit=0.95[o]')
        args += ['-filter_complex', ';'.join(flt), '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '128k', str(OUT / 'audio/act04.mp3')]
        subprocess.run(args, check=True)
        audio = 'audio/act04.mp3?v=' + str(int(dur * 100))
    tl = {'dur': dur, 'tail': TAIL, 'audio': audio, 'provisional': not voiced, 'shots': shots}
    (OUT / 'js/timeline.js').write_text('/* build/build.py 生成，别手改 */\nwindow.TIMELINE = ' + json.dumps(tl, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')
    art()

    from fontTools import subset
    page = re.sub(r'<[^>]+>', '', (OUT / 'index.html').read_text(encoding='utf-8'))
    chars = ''.join(sorted(set(''.join(lines) + page + '播放暂停重播横屏退出进度 ,.?!，。？、：；“”「」/0123456789:°≈→·\'')))
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']
    f = subset.load_font(str(FONT), opt)
    ss = subset.Subsetter(opt); ss.populate(text=chars); ss.subset(f)
    subset.save_font(f, str(OUT / 'font/kai-subset.woff2'), opt)
    print('总长', dur, '秒（' + ('真实录音' if voiced else '按字数估的暂定时间，没有声音') + '）')
    for i, s in enumerate(shots):
        print(f'  第 {i+1:02d} 句  {s["n0"]:6.2f} – {s["n1"]:6.2f}   人声 {s["s0"]:6.2f} – {s["s1"]:6.2f}')
    print('\n'.join(report))


if __name__ == '__main__':
    main()
