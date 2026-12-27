#!/usr/bin/env python3
"""第七幕 · 我们应该如何理解命运？（红披肩女子绘本版）：整幕试片的素材和时间表。

用法：  python build/build.py          （在 act07-red-shawl/ 里跑）

读 build/voice/n01–n14.wav（家里 Qwen3-TTS 配的第七幕旁白，14 句句尾都量过，没有重配的），
出：audio/act07.mp3、js/timeline.js、js/paper-data.js（画笔段落的画稿）、img/*.jpg、font/kai-subset.woff2。
要装：pillow fonttools brotli；系统里要有 ffmpeg。
"""
import json, re, subprocess, sys, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
OUT = HERE.parent
EP = OUT.parent.parent
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
N = 14

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿第七节一字不差。每行含标点最多 16 字、最多两行。
CUES = [
    "几百年前，|牛顿让我们看见了一个/可以用数学语言来描述的宇宙。",
    "几百年后的今天，|科学又让我们看见了这个宇宙/更加丰富和复杂的一面。",
    "我们发现，|规律之中可以包含不确定性，|确定性的系统也可以/产生难以预测的结果。|而一个生命的发展，|更不是仅仅通过/认识它的初始状态，|就能够被我们/完整地推演出来的。",
    "这让我们不得不/重新审视一个问题。",
    "当我们尝试理解自己的命运时，|究竟是把生命看作一颗/按照既定轨道运行的行星，|还是一颗正在大地上/生根、发芽的种子？",
    "这其实是两种非常不同的/认识生命的方式。",
    "前一种方式，|使我们倾向于相信，|未来已经包含在过去之中，|只要找到正确的计算方法，|我们就能够提前知道/人生中将要发生的一切。",
    "后一种方式，|则让我们看到，|生命虽然具有/自身的规律与倾向，|却也在与周围世界的/不断互动中，|逐渐形成自己的模样。",
    "当然，现代物理学并没有/告诉我们人的命运究竟是什么，|也没有证明占星学所研究的/天体与生命之间的对应关系。",
    "但是，它至少使我们/有理由重新审视|那种将整个生命视为/可以被精确计算的思维方式。",
    "如果我们不再执着于|从星图中寻找一份/预先写好的人生剧本，|我们是否反而能够发现，|星图中还有一些/过去未曾注意到的东西？",
    "那么，星图究竟在描述什么？",
    "我们又能够通过星图/认识生命的哪些规律？",
    "这是我们将在下一集/继续探讨的问题。",
]
CUTS = [[None] * (c.count('|')) for c in CUES]
CUTS[2][2], CUTS[2][3] = 9.28, 11.29      # 第 3 句：「……的结果。」「……的发展，」后面的停顿离按字数估的位置远，手写
LEAD = 2.4                       # 开头：从暗处亮起，先看天上的金色弧线
GAP = 0.3
GAPS = {
    2: 1.4,      # → 02 第五幕的长景
    3: 2.0,      # → 纸上（三件事）
    4: 2.6,      # → 04 黄昏，她和嫩芽
    5: 1.4,      # 这一句短，说完留一秒
    6: 1.6,      # 镜头落在嫩芽上，停一下再拉开
    7: 2.4,      # → 纸上（两种方式）
    8: 1.6,
    9: 3.0,      # 两半并排留两秒 → 09 书房
    10: 1.2,
    11: 2.6,     # 墙上的齿轮影子停一秒 → 11 纸上的叶影
    12: 3.0,     # → 12 回到开场的山坡
    13: 1.4,
    14: 2.0,
}
STRETCH = {}
STAY, CARD = 4.5, 9.0            # 最后一句说完：星空安静停 4.5 秒，再缓缓收暗；然后片尾字卡（淡入、停、淡出）共 9 秒
TAIL = STAY + 3.0 + CARD


def silences(p):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(p), '-af', 'silencedetect=noise=-34dB:d=0.10', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return st, en


def main():
    sec = re.split(r'^## ', (EP / 'script.md').read_text(encoding='utf-8'), flags=re.M)[7]
    assert sec.startswith('七、'), sec[:20]
    lines = [l.strip() for l in sec.split('\n')[1:] if l.strip()]
    assert len(lines) == N == len(CUES), len(lines)
    nar = json.loads((EP / 'narration/act07.json').read_text(encoding='utf-8'))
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
    args += ['-filter_complex', ';'.join(flt), '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '128k', str(OUT / 'audio/act07.mp3')]
    subprocess.run(args, check=True)
    tl = {'dur': dur, 'stay': STAY, 'card': CARD, 'audio': 'audio/act07.mp3?v=' + str(int(dur * 100)), 'provisional': False, 'marks': {}, 'shots': shots}
    (OUT / 'js/timeline.js').write_text('/* build/build.py 生成，别手改 */\nwindow.TIMELINE = ' + json.dumps(tl, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')

    import paper
    paper.build(OUT / 'js/paper-data.js')

    from PIL import Image
    im = EP / 'images'
    src = {k: im / f'act07-red-shawl/{k}.png' for k in ('01', '02', '03')}
    src.update({'a03': im / 'act02-red-shawl/03.png', 'e03': im / 'act05-red-shawl/03.png', 'b05': im / 'act02-red-shawl/05.png'})
    for nm, p in src.items():
        dst = OUT / f'img/{nm}.jpg'
        if dst.exists(): continue
        pic = Image.open(p).convert('RGB')
        assert pic.size == (1672, 941), (nm, pic.size)
        pic.save(dst, quality=90, optimize=True, progressive=True, subsampling=0)
    pen = OUT / 'img/pen-tip.png'
    if not pen.exists():
        pp = Image.open(Path.home() / 'handdrawn-video/assets/pen-tip.png'); pp.resize((404, 506), Image.LANCZOS).save(pen, optimize=True)

    from fontTools import subset
    page = re.sub(r'<[^>]+>', '', (OUT / 'index.html').read_text(encoding='utf-8'))
    chars = ''.join(sorted(set(''.join(lines) + page + paper.LABELS + '下一集星图究竟在描述什么？' + '播放暂停重播横屏退出进度 ,.?!，。？、：；“”/0123456789:°≈→·\'')))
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
