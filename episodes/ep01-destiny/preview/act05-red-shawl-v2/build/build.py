#!/usr/bin/env python3
"""第五幕 · 上帝掷的是灌了铅的骰子（红披肩女子绘本版）v2：提灯一镜换成近景 06a → 远景 06 → 回到 06a 的苹果。其余同 act05-red-shawl。

用法：  python build/build.py          （在 act05-red-shawl-v2/ 里跑）

读 build/voice/n01–n21.wav（家里 Qwen3-TTS 配的第五幕旁白；n04 是 narration/fix1 里重配的那条；「他说：」和引语配成一条 n02），
出：audio/act05.mp3、js/timeline.js、js/paper-data.js（画笔段落的画稿）、img/*.jpg、font/kai-subset.woff2。
要装：pillow fonttools brotli；系统里要有 ffmpeg。
"""
import json, re, subprocess, sys, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
OUT = HERE.parent
EP = OUT.parent.parent
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
N = 21

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿第五节一字不差。每行含标点最多 16 字、最多两行（英文那一句除外）。
CUES = [
    "混沌理论的先驱之一，|美国物理学家约瑟夫·福特，|曾经用一句非常有意思的话/回应爱因斯坦。",
    "他说：|“上帝与宇宙掷骰子，|但他掷的是灌了铅的骰子。”",
    "God plays dice with the universe,/but they're loaded dice.",
    "什么是灌了铅的骰子呢？",
    "我们来看一个普通的骰子。",
    "如果它的重量分布是均匀的，|那么在理想的投掷条件下，|六个点数出现的机会/是相等的。",
    "可是，如果我们悄悄在/骰子的某个部位灌入了铅，|它内部的重量分布/就会发生变化。",
    "我们仍然无法简单地断定，|下一次一定会掷出几点。",
    "但是，某些点数出现的机会|可能变得比其他点数更大。",
    "骰子仍然在翻滚，|结果仍然具有不确定性，|但在这种不确定性之中，|却存在着某种结构与倾向。",
    "福特接着谈到，/物理学的重要任务，|是去认识这些骰子是/按照怎样的规律被加重的，|以及我们如何利用这些规律。",
    "灌铅的骰子当然只是一个比喻，|并不是混沌理论本身的/数学模型。",
    "但我非常喜欢这个比喻。",
    "因为它让我们看到，|在完全确定与毫无规律之间，|还存在着更加丰富的可能性。",
    "回顾过去几百年科学的发展，|我们会发现，/人类认识宇宙的思维方式，|正在经历一种/非常深刻的变化。",
    "我们曾经习惯于将世界/拆解成一个个精密的零件，|希望通过认识每一个零件，|最终掌握整个世界的运行。",
    "后来，我们逐渐发现，|认识事物本身还不够，|我们还需要认识/事物之间的关系，|认识它们如何彼此影响，|如何在互动中产生新的变化。",
    "我们不仅研究确定性的规律，|也研究概率、|混沌、|复杂性与动态演化。",
    "曾经，我们相信，|只要知识足够丰富，|未知便会越来越少，|世界也会越来越容易被预测。",
    "然而，科学的发展，|一方面扩展着/人类认识世界的能力，|另一方面，也让我们/越来越清楚地看见|预测本身的条件与边界。",
    "科学的进步，|不仅在于我们知道了更多，|也在于我们更加深刻地认识到，|有些事情为什么难以知道。",
]
CUTS = [[None] * (c.count('|')) for c in CUES]
LEAD = 3.2                       # 开头：第四幕结尾的河面亮起，叠化到爱因斯坦的书桌
GAP = 0.3
GAPS = {
    2: 1.2,      # → 02 手心里的骰子
    3: 0.7, 4: 1.0,
    5: 1.8,      # → 纸上
    6: 0.6,
    7: 1.5,      # → 灌铅
    8: 1.6,      # → 翻滚
    9: 0.6, 10: 0.7,
    11: 1.6,     # → 掷很多次
    12: 2.0,     # → 07 书桌
    13: 0.7,
    14: 1.8,     # → 08 长景
    15: 1.2,
    16: 1.8,     # → 09 拆开的钟
    17: 2.0,     # → 10 鸟群
    18: 1.8,     # → 11 快切
    19: 3.0,     # 回到鸟群多看一眼，天色暗下来 → 12 提灯
    20: 1.2, 21: 1.2,
}
# 句中多留的停顿：{第几句: {第几个切点（从 0 数）: 多留几秒}}。只在录音自己的停顿处加静音，不动一个字。
# 第 18 句「概率、混沌、复杂性」念得快，三幅回顾的画各只有一秒，所以在两个顿号后面各多留一点。
STRETCH = {18: {1: 0.8, 2: 1.0}}
TAIL = 10.5                      # 最后一句说完：回到近景 06a，灯光落在草里那颗苹果上，停住，收暗（接第六幕）


def silences(p):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(p), '-af', 'silencedetect=noise=-34dB:d=0.10', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return st, en


def main():
    sec = re.split(r'^## ', (EP / 'script.md').read_text(encoding='utf-8'), flags=re.M)[5]
    assert sec.startswith('五、'), sec[:20]
    lines = [l.strip() for l in sec.split('\n')[1:] if l.strip()]
    assert len(lines) == 22 and lines[1] == '他说：'
    lines[1:3] = [lines[1] + lines[2]]
    assert len(lines) == N == len(CUES), len(lines)
    for i, (l, c) in enumerate(zip(lines, CUES)):
        assert c.replace('|', '').replace('/', ' ' if i == 2 else '') == l, f'第 {i+1} 句字幕和文稿不一致'
        for part in c.split('|'):
            rows = part.split('/')
            assert len(rows) <= 2 and (i == 2 or all(len(r) <= 16 for r in rows)), part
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
    args += ['-filter_complex', ';'.join(flt), '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '128k', str(OUT / 'audio/act05.mp3')]
    subprocess.run(args, check=True)
    tl = {'dur': dur, 'audio': 'audio/act05.mp3?v=' + str(int(dur * 100)), 'provisional': False, 'marks': {}, 'shots': shots}
    (OUT / 'js/timeline.js').write_text('/* build/build.py 生成，别手改 */\nwindow.TIMELINE = ' + json.dumps(tl, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')

    import paper
    counts = paper.build(OUT / 'js/paper-data.js')

    from PIL import Image
    im = EP / 'images'
    src = {f'0{k}': im / f'act05-red-shawl/0{k}.png' for k in range(1, 7)}
    src['06a'] = im / 'act05-red-shawl/06a.png'
    src.update({'e08': im / 'act03-red-shawl/08.png', 'r14': im / 'act04-red-shawl/14.png', 'g07': im / 'act02-red-shawl/07.png',
                's10': im / 'act03-red-shawl/10.png', 'p06': im / 'act04-red-shawl/06.png'})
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
    chars = ''.join(sorted(set(''.join(lines) + page + '播放暂停重播横屏退出进度 ,.?!，。？、：；“”/0123456789:°≈→·\'')))
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']
    f = subset.load_font(str(FONT), opt)
    ss = subset.Subsetter(opt); ss.populate(text=chars); ss.subset(f)
    subset.save_font(f, str(OUT / 'font/kai-subset.woff2'), opt)
    print('总长', dur, '秒（真实录音）；掷 150 次的结果', counts)
    for i, s in enumerate(shots):
        print(f'  第 {i+1:02d} 句  {s["n0"]:6.2f} – {s["n1"]:6.2f}   人声 {s["s0"]:6.2f} – {s["s1"]:6.2f}')
    print('\n'.join(report))


if __name__ == '__main__':
    main()
