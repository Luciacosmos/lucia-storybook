#!/usr/bin/env python3
"""第六幕 · 一颗苹果种子的命运（红披肩女子绘本版）：整幕试片的素材和时间表。

用法：  python build/build.py          （在 act06-red-shawl/ 里跑）

读 build/voice/n01–n19.wav（家里 Qwen3-TTS 配的第六幕旁白；n15 是 narration/fix1 里重配的那条），
出：audio/act06.mp3、js/timeline.js、js/paper-data.js（画笔段落的画稿）、img/*.jpg、img/bend/*.jpg（风暴里小树被风压弯的十六档）、font/kai-subset.woff2。
要装：pillow fonttools brotli numpy opencv-python-headless；系统里要有 ffmpeg。
"""
import json, re, subprocess, sys, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
OUT = HERE.parent
EP = OUT.parent.parent
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
N = 19

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿第六节一字不差。每行含标点最多 16 字、最多两行。
CUES = [
    "现在，让我们从浩瀚的宇宙/与微观的世界中收回目光，|看看大自然中/一个非常普通的生命现象。",
    "想象一下，|我们手中有一颗/小小的苹果种子。",
    "虽然它还没有发芽，|但成为一棵苹果树的潜能，|已经蕴藏在这颗种子之中。",
    "在适宜的条件下，|它会长出苹果树的枝叶，|开出苹果花，|并有可能结出苹果。",
    "我们不会期待它/长成一棵松树，|或者开出一朵玫瑰花。",
    "从这个意义上来说，|生命的发展具有某种/内在的规律与倾向。",
    "但是，我们能否/仅凭这颗种子，|就准确地知道它未来/会成为一棵怎样的苹果树呢？",
    "它会长得多高？|枝干会伸向哪个方向？|什么时候开花？|一生会结出多少果实？",
    "甚至，它能否顺利地成长为/一棵成熟的苹果树？",
    "这些问题，|并不能仅仅通过/认识种子来回答。",
    "一颗种子可能落在/肥沃的土地上，|也可能落在贫瘠的山坡上。",
    "它可能拥有/充足的阳光与雨水，|也可能经历/漫长的干旱与严寒。",
    "一阵风暴可能折断它的枝干，|而一位悉心照料它的园丁，|也可能帮助它度过/生命中艰难的时期。",
    "为了寻找阳光，|它可能向着某个方向/伸展枝叶；|为了获得水分，|它的根系可能深入/土地的某个角落。",
    "所以，即使两颗种子的/内在条件极为相似，|经过几十年的生长，|它们也可能成为/两棵姿态截然不同的树。",
    "一棵苹果树最终的模样，|既与种子所携带的/内在潜能有关，|也与它在漫长的生长过程中/所经历的一切有关。",
    "种子蕴藏着/生命发展的可能性，|却并没有预先描绘出/未来每一片叶子的形状。",
    "也许，我们过去对于/命运的某些想象，|忽略了一个非常重要的事实。",
    "我们所面对的，|并不是一件已经制作完成、|只是等待我们/揭开面纱的物品，|而是一个正在时间中/展开的生命过程。",
]
CUTS = [[None] * (c.count('|')) for c in CUES]
LEAD = 4.6                       # 开头：第五幕结尾灯光下的苹果，叠化成清晨的同一颗
GAP = 0.3
GAPS = {
    2: 1.8,      # → 02 手里的种子
    3: 0.9,
    4: 3.0,      # → 纸上（种子对位，纸面滑到位）
    5: 1.2, 6: 1.0,
    7: 3.0,      # → 05 嫩芽（纸上的种子滑到嫩芽的位置）
    8: 1.0, 9: 1.0,
    10: 2.6,     # 金线都淡去，只剩嫩芽，停两秒
    11: 1.8,     # → 07 沃土与山坡
    12: 2.0,     # → 08 小苹果树
    13: 2.6,     # 风暴起来
    14: 2.2,     # → 纸上（剖面）
    15: 2.0,     # → 两颗种子
    16: 1.8,
    17: 2.0,     # → 13 枝头
    18: 2.2,     # → 14 星空下的书
    19: 1.4,
}
STRETCH = {}
TAIL = 7.0                       # 最后一句说完：停在开花的树冠上，花瓣还在落，三秒后收暗


def silences(p):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(p), '-af', 'silencedetect=noise=-34dB:d=0.10', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return st, en


BEND = dict(x=320, y=140, w=1100, h=550, axis=825, root=675, top=205, n=16, dmax=185)   # 也写在 js/scenes.js 的 BEND 里，两边要一致


def bend(png):
    """风暴里小树被风压弯：原画不分层，所以把树周围一块（上面是匀净的天）按「离树根越高挪得越多、离树干越远挪得越少」预先挪好十六档，
    播放时按风的大小换着用。块的四边挪动量为零，叠回原画没有接缝。"""
    import numpy as np, cv2
    B = BEND
    (OUT / 'img/bend').mkdir(parents=True, exist_ok=True)
    if all((OUT / f'img/bend/b{k:02d}.jpg').exists() for k in range(1, B['n'] + 1)): return
    img = cv2.imread(str(png))
    ys, xs = np.mgrid[B['y']:B['y'] + B['h'], B['x']:B['x'] + B['w']].astype(np.float32)
    wy = np.clip((B['root'] - ys) / (B['root'] - B['top']), 0, 1) ** 1.6
    ax = np.abs(xs - (B['axis'] + 30))
    wx = np.where(ax < 400, 1.0, 0.5 + 0.5 * np.cos(np.clip((ax - 400) / 140, 0, 1) * np.pi)).astype(np.float32)
    ey = np.clip((ys - B['y']) / 60, 0, 1)                       # 上边也收到零
    w = wy * wx * ey
    for k in range(1, B['n'] + 1):
        d = B['dmax'] * k / B['n']
        out = cv2.remap(img, xs - d * w, ys - 0.22 * d * w * wy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
        cv2.imwrite(str(OUT / f'img/bend/b{k:02d}.jpg'), out, [cv2.IMWRITE_JPEG_QUALITY, 84])


def main():
    sec = re.split(r'^## ', (EP / 'script.md').read_text(encoding='utf-8'), flags=re.M)[6]
    assert sec.startswith('六、'), sec[:20]
    lines = [l.strip() for l in sec.split('\n')[1:] if l.strip()]
    assert len(lines) == N == len(CUES), len(lines)
    nar = json.loads((EP / 'narration/act06.json').read_text(encoding='utf-8'))
    for i, (l, c) in enumerate(zip(lines, CUES)):
        assert c.replace('|', '').replace('/', '') == l == nar[i]['subtitle'], f'第 {i+1} 句字幕和文稿不一致'
        for part in c.split('|'):
            rows = part.split('/')
            assert len(rows) <= 2 and all(len(r) <= 16 for r in rows), part
    shots, t, report, VP = [], LEAD, [], {}
    for i in range(N):
        p = HERE / 'voice' / f'n{i+1:02d}.wav'
        with wave.open(str(p)) as w:
            d = w.getnframes() / w.getframerate()
        st, en = silences(p)
        en = en + [d] * (len(st) - len(en))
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
        ext = STRETCH.get(i + 1)
        if ext:
            pcs = [0.0] + cuts + [d]; fl = []; lab = ''; add = 0.0; newcuts = []
            for k in range(len(pcs) - 1):
                fl.append(f'[0:a]atrim={pcs[k]}:{pcs[k+1]},asetpts=PTS-STARTPTS[s{k}]'); lab += f'[s{k}]'
                if k < len(cuts):
                    e = ext.get(k, 0.0)
                    if e: fl.append(f'anullsrc=r=24000:cl=mono,atrim=0:{e}[z{k}]'); lab += f'[z{k}]'
                    add += e; newcuts.append(round(cuts[k] + add - (0.2 if e else 0), 2))
            n_in = lab.count('[')
            with wave.open(str(p)) as w: sr = w.getframerate()
            fl = [x.replace('r=24000', f'r={sr}') for x in fl]
            p2 = HERE / 'voice' / f'_n{i+1:02d}_stretched.wav'
            subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(p), '-filter_complex', ';'.join(fl) + f';{lab}concat=n={n_in}:v=0:a=1[o]', '-map', '[o]', str(p2)], check=True)
            cuts = newcuts; d += add; tail += add; vend += add; VP[i] = p2
            report.append(f'  第 {i+1:02d} 句 句中多留 {add:.1f} 秒停顿（STRETCH）')
        if i: t += GAPS.get(i + 1, GAP)
        n0 = t; t += d
        edges = [lead] + cuts + [min(d + 0.2, tail + 0.25)]
        assert len(edges) == len(parts) + 1 and edges == sorted(edges), (i + 1, edges)
        cues = [{'t0': round(n0 + edges[k], 2), 't1': round(n0 + edges[k + 1], 2), 'text': parts[k].replace('/', '\n')} for k in range(len(parts))]
        shots.append({'n0': round(n0, 2), 'n1': round(n0 + d, 2), 's0': round(n0 + lead + 0.15, 2), 's1': round(n0 + min(d, tail - 0.3), 2), 'cues': cues})
    dur = round(t + TAIL, 2)

    (OUT / 'audio').mkdir(exist_ok=True)
    args = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-t', str(dur), '-i', 'anullsrc=r=44100:cl=stereo']
    flt, mix = [], '[0:a]'
    for i in range(N):
        args += ['-i', str(VP.get(i, HERE / 'voice' / f'n{i+1:02d}.wav'))]
        flt.append(f'[{i+1}:a]aresample=44100,adelay={int(shots[i]["n0"]*1000)}:all=1[a{i}]'); mix += f'[a{i}]'
    flt.append(f'{mix}amix=inputs={N+1}:normalize=0:duration=first,alimiter=limit=0.95[o]')
    args += ['-filter_complex', ';'.join(flt), '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '128k', str(OUT / 'audio/act06.mp3')]
    subprocess.run(args, check=True)
    tl = {'dur': dur, 'audio': 'audio/act06.mp3?v=' + str(int(dur * 100)), 'provisional': False, 'marks': {}, 'shots': shots}
    (OUT / 'js/timeline.js').write_text('/* build/build.py 生成，别手改 */\nwindow.TIMELINE = ' + json.dumps(tl, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')

    import paper
    paper.build(OUT / 'js/paper-data.js')

    from PIL import Image
    im = EP / 'images'
    src = {k: im / f'act06-red-shawl/{k}.png' for k in ('01', '02', '03a', '03b', '04', '05', '06', '07', '08', '09')}
    src.update({'n06a': im / 'act05-red-shawl/06a.png', 'b01': im / '01-starry-book.png'})
    for nm, p in src.items():
        dst = OUT / f'img/{nm}.jpg'
        if dst.exists(): continue
        pic = Image.open(p).convert('RGB')
        assert pic.size == (1672, 941), (nm, pic.size)
        pic.save(dst, quality=90, optimize=True, progressive=True, subsampling=0)
    pen = OUT / 'img/pen-tip.png'
    if not pen.exists():
        pp = Image.open(Path.home() / 'handdrawn-video/assets/pen-tip.png'); pp.resize((404, 506), Image.LANCZOS).save(pen, optimize=True)
    bend(im / 'act06-red-shawl/05.png')

    from fontTools import subset
    page = re.sub(r'<[^>]+>', '', (OUT / 'index.html').read_text(encoding='utf-8'))
    chars = ''.join(sorted(set(''.join(lines) + page + '播放暂停重播横屏退出进度 ,.?!，。？、：；“”/0123456789:°≈→·\'')))
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']
    f = subset.load_font(str(FONT), opt)
    ss = subset.Subsetter(opt); ss.populate(text=chars); ss.subset(f)
    subset.save_font(f, str(OUT / 'font/kai-subset.woff2'), opt)
    print('总长', dur, '秒（真实录音）')
    for i, s in enumerate(shots):
        print(f'  第 {i+1:02d} 句  {s["n0"]:6.2f} – {s["n1"]:6.2f}   人声 {s["s0"]:6.2f} – {s["s1"]:6.2f}')
    print('\n'.join(report))


if __name__ == '__main__':
    main()
