#!/usr/bin/env python3
"""第三幕 · 红披肩女子绘本版：整幕试片的素材和时间表。

用法：  python build/build.py          （在 act03-red-shawl/ 里跑）

读 build/voice/n01–n18.wav（家里 Qwen3-TTS 配的第三幕旁白，原样使用；n08 是 narration/fix1 里重配过句尾的那条），
出：audio/act03.mp3、js/timeline.js、img/01–10.jpg（十张原画，像素不缩放，只是换成 jpg；01 = 第二幕的 10）、font/kai-subset.woff2。
要装：pillow fonttools brotli；系统里要有 ffmpeg。
"""
import json, re, subprocess, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
EP = OUT.parent.parent
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
N = 18

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿第三节一字不差。每行含标点最多 16 字、最多两行。
# 04（第 6 句）和 08（第 12–13 句）全用单行：两行字幕会压到时间标签和骰子。
CUES = [
    "到了二十世纪初，/人类探索的目光|开始深入到/肉眼无法看见的微观世界。",
    "在那里，科学家发现，|自然界似乎并不总是/按照人们所熟悉的方式，|向我们交代它的未来。",
    "在量子力学中，/有些规律所描述的，|是各种可能结果/出现的概率，|而不是某一次具体测量/必然会得到什么结果。",
    "我们来看一个例子。",
    "假设我们面前/有一块放射性物质，|其中包含着大量的原子。",
    "科学家可以根据它的半衰期，|相当准确地预测经过一段时间之后，|大约有多少原子会发生衰变。",
    "但是，如果我们将目光/集中在其中一个原子上，|问题就变得不一样了。",
    "它究竟会在什么时候/发生衰变呢？",
    "是在下一秒，还是在明天？",
    "对于这一个原子，|标准的量子力学/并不会给我们一个确切的时刻。",
    "大自然似乎向我们/展示了整体的规律，|却没有提前交代/每一个个别的结果。",
    "对此，爱因斯坦|曾经表达过自己的不满。",
    "他说：“上帝不掷骰子。”",
    "他不满意以概率作为/对自然界最根本的解释。|他相信，/在这些看似不确定的现象背后，|应该还有更加深层的规律/等待人类发现。",
    "关于量子世界的不确定性/究竟意味着什么，|直到今天，物理学家和哲学家/仍然存在不同的理解。",
    "但是，量子力学至少拓宽了/我们对于自然规律的认识。",
    "原来，规律也可以通过概率来表达。",
    "原来，/我们可以对某种现象的整体规律|有着非常精确的认识，|却并不因此知道/每一次具体发生的事情。",
]
# 句中切点（各条录音里的秒数）。None = 让程序找：按字数估一个位置，取离它最近的停顿正中；0.7 秒内没有停顿就用估的（打印时标 ~）。
# 听着不对就在这里写死秒数。
CUTS = [[None] * (c.count('|')) for c in CUES]
LEAD = 1.6                       # 开头先看 1.6 秒画面
GAP = 0.3                        # 同一幅画里两句之间：前一条录音结束到后一条录音开始
GAPS = {                         # 这些句子之前多停一会儿（换画，或给问句留呼吸）
    2: 1.5,      # 01 苹果 → 02 微光（长叠化）
    3: 0.6,
    4: 1.4,      # → 03 实验室
    5: 0.5,
    6: 1.6,      # → 04 半衰期：先看清 400 个金点
    7: 3.4,      # 04 多留一会儿：两个半衰期走完再停一拍；→ 05
    8: 1.3,      # → 06 等待
    9: 1.0,      # 问句之间
    10: 2.2,     # 问完停一停；→ 07 直接切
    11: 0.6,
    12: 1.6,     # → 08 爱因斯坦
    13: 0.5,
    14: 1.8,     # → 09 帷幕
    15: 0.8,
    16: 1.8,     # → 10 光点之海
    17: 0.7, 18: 0.7,
}
TAIL = 4.2                       # 最后一句说完：移向远处云层、定格、收暗


def silences(p):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(p), '-af', 'silencedetect=noise=-34dB:d=0.10', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return st, en


def main():
    sec = re.split(r'^## ', (EP / 'script.md').read_text(encoding='utf-8'), flags=re.M)[3]
    assert sec.startswith('三、'), sec[:20]
    lines = [l.strip() for l in sec.split('\n')[1:] if l.strip()]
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
    args += ['-filter_complex', ';'.join(flt), '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '128k', str(OUT / 'audio/act03.mp3')]
    subprocess.run(args, check=True)
    tl = {'dur': dur, 'audio': 'audio/act03.mp3?v=' + str(int(dur * 100)), 'provisional': False, 'marks': {}, 'shots': shots}
    (OUT / 'js/timeline.js').write_text('/* build/build.py 生成，别手改 */\nwindow.TIMELINE = ' + json.dumps(tl, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')

    from PIL import Image
    src = {'01': EP / 'images/act02-red-shawl/10.png'}
    for k in range(2, 11): src[f'{k:02d}'] = EP / f'images/act03-red-shawl/{k:02d}.png'
    for nm, p in src.items():
        dst = OUT / f'img/{nm}.jpg'
        if dst.exists(): continue
        im = Image.open(p).convert('RGB')
        assert im.size == (1672, 941)
        im.save(dst, quality=90, optimize=True, progressive=True, subsampling=0)

    from fontTools import subset
    page = re.sub(r'<[^>]+>', '', (OUT / 'index.html').read_text(encoding='utf-8'))
    chars = ''.join(sorted(set(''.join(lines) + page + '开始个半衰期约未已变播放暂停重播横屏退出进度 ,.?!，。？、：；“”/0123456789:')))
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
