#!/usr/bin/env python3
"""第四幕 · 红披肩女子绘本版（有配音）：整幕试片的素材和时间表。

用法：  python build/build.py          （在 act04-red-shawl-voiced/ 里跑）

读 build/voice/n01–n33.wav（家里 Qwen3-TTS 配的第四幕旁白；文稿第四节 34 段，最后两段「但是，混沌理论至少提醒了我们：」+ 下一段配成一条 n33），
出：audio/act04.mp3、js/timeline.js、img/*.jpg（十四张原画，像素不缩放，只是换成 jpg）、font/kai-subset.woff2。
要装：pillow fonttools brotli；系统里要有 ffmpeg。
"""
import json, re, subprocess, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
EP = OUT.parent.parent
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
N = 33

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿第四节一字不差。每行含标点最多 16 字、最多两行。
CUES = [
    "到了二十世纪六十年代，|一位研究天气的科学家，|又为人类认识宇宙/打开了另一扇窗。",
    "他就是美国气象学家/爱德华·洛伦兹。",
    "当时，洛伦兹正在使用计算机/模拟天气的变化。",
    "有一次，他想从之前计算过程的/某个地方重新开始。|于是，他将上一次计算结果中的/几项数字进行四舍五入，|再输入计算机。",
    "这些数字与原来的数据/只有极其微小的差异。",
    "按照常理，这么一点点差别，|似乎不足以改变/整个天气系统的发展。",
    "然而，当计算机继续运行之后，|洛伦兹惊讶地发现，|两次模拟出来的天气变化，|竟然逐渐走向了/截然不同的方向。",
    "这项发现，后来成为/混沌理论发展的重要起点。",
    "我们可以通过/一个简单的双摆实验|来理解这种现象。",
    "想象一下，/面前有两个完全相同的双摆。",
    "我们让它们从/几乎完全相同的位置开始运动。",
    "最初，它们仿佛是彼此的镜像，|一起摆动，一起转向。",
    "渐渐地，/两者之间开始出现差异。|原本相似的轨迹越走越远，|最终呈现出/完全不同的运动形态。",
    "然而，在整个过程中，|这两个双摆/都没有违反任何物理规律。",
    "它们始终遵循着/相同的运动方程。",
    "这就是混沌现象/令人着迷的地方。",
    "规律依然存在，|但结果却可能难以预测。",
    "一丝微小的差异，|在时间中不断积累、放大，|最终可能形成/一幅全然不同的景象。",
    "这也是我们熟悉的/蝴蝶效应所表达的思想。",
    "我们可以提前许多年/计算一次日食，|却很难准确地预测/几个月之后，|某个地方究竟会不会下雨。",
    "这并不是因为日食有规律，|而天气没有规律。",
    "而是因为不同的自然系统，|具有不同的可预测性。",
    "混沌理论的发现，/并没有否定牛顿力学。|恰恰相反，一些混沌现象|就存在于完全遵循/经典力学规律的系统之中。",
    "它真正挑战的是/人们曾经抱有的一种信念：|只要知道了/支配事物运动的规律，|就能够准确地预测/事物未来的发展。",
    "现在，不妨再回过头来/看看我们自己的人生。",
    "也许有一天，|你因为比平时/晚出门了几分钟，|在街上遇到了/一个原本不会遇到的人。",
    "你们闲聊了几句，|他向你推荐了一本书。",
    "你没有想到，几年之后，|这本书竟然改变了/你理解世界的方式，|甚至使你走上了一条/从未设想过的职业道路。",
    "回望过去，我们常常会发现，|生命中一些意义深远的转折，|最初竟然来自/一些毫不起眼的小事情。",
    "一次偶然的相遇，|一场漫不经心的谈话，|一个临时改变的决定。",
    "当它们发生时，我们并不知道，|它们将在人生的长河中/激起怎样的涟漪。",
    "人的生命当然远比/一个双摆更加复杂。|我们不能因此简单地断言，|人生就是一个混沌系统。",
    "但是，混沌理论至少提醒了我们：|知道事物运行的规律，|与知道事物未来的具体模样，|是两件不同的事情。",
]
# 句中切点（各条录音里的秒数）。None = 让程序找：按字数估一个位置，取离它最近的停顿正中；0.7 秒内没有停顿就用估的（打印时标 ~）。
CUTS = [[None] * (c.count('|')) for c in CUES]
LEAD = 3.0                       # 开头先看 3 秒光海
GAP = 0.3
GAPS = {                         # 这些句子之前多停一会儿（换画，或留呼吸）
    2: 0.5, 3: 0.6,
    4: 1.6,      # → 03 纸
    5: 0.5, 6: 0.5,
    7: 1.5,      # 数字 → 两条曲线
    8: 1.2,
    9: 1.8,      # → 05 钟表宇宙
    10: 1.6,     # → 06 双摆
    11: 0.5,
    12: 1.0,     # 放手
    13: 0.8, 14: 1.0, 15: 0.4, 16: 1.0, 17: 0.5, 18: 0.8,
    19: 2.0,     # 两条轨迹多看一眼；→ 08 窗边
    20: 1.0, 21: 0.7, 22: 0.5,
    23: 1.5,     # → 双摆
    24: 1.4,     # → 钟表宇宙
    25: 2.0,     # → 09 门边
    26: 2.6,     # → 10 开窗
    27: 4.0,     # 11b 相遇多留一会儿；→ 12
    28: 1.8,     # → 13 书桌
    29: 2.0,     # → 14 河面
    30: 1.0, 31: 1.2,
    32: 1.8,     # → 双摆
    33: 1.4,     # → 河面
}
TAIL = 5.0                       # 最后一句说完：顺着河往远处看、收暗


def silences(p):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(p), '-af', 'silencedetect=noise=-34dB:d=0.10', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return st, en


def main():
    sec = re.split(r'^## ', (EP / 'script.md').read_text(encoding='utf-8'), flags=re.M)[4]
    assert sec.startswith('四、'), sec[:20]
    lines = [l.strip() for l in sec.split('\n')[1:] if l.strip()]
    assert len(lines) == 34 and lines[32].endswith('：')
    lines[32:34] = [lines[32] + lines[33]]
    assert len(lines) == N == len(CUES), len(lines)
    for i, (l, c) in enumerate(zip(lines, CUES)):
        assert c.replace('|', '').replace('/', '') == l, f'第 {i+1} 句字幕和文稿不一致'
        for part in c.split('|'):
            rows = part.split('/')
            assert len(rows) <= 2 and all(len(r) <= 16 for r in rows), part
    shots, t, report = [], LEAD, []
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
        args += ['-i', str(HERE / 'voice' / f'n{i+1:02d}.wav')]
        flt.append(f'[{i+1}:a]aresample=44100,adelay={int(shots[i]["n0"]*1000)}:all=1[a{i}]'); mix += f'[a{i}]'
    flt.append(f'{mix}amix=inputs={N+1}:normalize=0:duration=first,alimiter=limit=0.95[o]')
    args += ['-filter_complex', ';'.join(flt), '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '128k', str(OUT / 'audio/act04.mp3')]
    subprocess.run(args, check=True)
    tl = {'dur': dur, 'audio': 'audio/act04.mp3?v=' + str(int(dur * 100)), 'provisional': False, 'marks': {}, 'shots': shots}
    (OUT / 'js/timeline.js').write_text('/* build/build.py 生成，别手改 */\nwindow.TIMELINE = ' + json.dumps(tl, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')

    from PIL import Image
    src = {p.stem: p for p in sorted((EP / 'images/act04-red-shawl').glob('*.png'))}
    assert len(src) == 14, len(src)
    for nm, p in src.items():
        dst = OUT / f'img/{nm}.jpg'
        if dst.exists(): continue
        im = Image.open(p).convert('RGB')
        assert im.size == (1672, 941)
        im.save(dst, quality=90, optimize=True, progressive=True, subsampling=0)

    from fontTools import subset
    page = re.sub(r'<[^>]+>', '', (OUT / 'index.html').read_text(encoding='utf-8'))
    chars = ''.join(sorted(set(''.join(lines) + page + '原来的数四舍五入后相差只两次模拟时间假如她早几分钟出门……播放暂停重播横屏退出进度 ,.?!，。？、：；“”/0123456789:°≈→·')))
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
