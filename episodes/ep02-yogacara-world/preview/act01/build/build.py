#!/usr/bin/env python3
"""第二集第一幕 · 星图究竟在描述什么？：整幕试片的素材和时间表。

用法：  python build/build.py          （在 preview/act01/ 里跑；要用装了 pillow fonttools brotli 的 python）

有 build/voice/n01–n16.wav（家里 Qwen3-TTS 配的旁白）就按真实录音排时间；没有就按字数估一份暂定时间表
（provisional=true，没有声音），先看画面用。
出：audio/act01.mp3、js/timeline.js、img/*.jpg、font/kai-subset.woff2。系统里要有 ffmpeg。
"""
import json, re, subprocess, sys, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
EP = OUT.parent.parent
ROOT = EP.parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
N = 16

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿第一幕一字不差。每行含标点最多 16 字、最多两行。
# 换画的地方都落在分条处（见 js/scenes.js 的 C(k, j)）。
CUES = [
    "在上一集中，|我们曾经探讨过一个问题。",
    "一个人的命运，|真的可以像天空中/星体的运行轨迹一样，|被计算和预测吗？",
    "我们从牛顿笔下那颗/遵循着物理规律运行的行星，|一直谈到了大地上一颗|正在生根发芽的苹果种子。",
    "在那段探索的最后，|我们留下了一个/尚未回答的问题。",
    "如果我们不再执着于|从星图中寻找一份/预先写好的人生剧本，|那么，当我们重新/展开一张星图的时候，|又能够从中发现些什么呢？",
    "星图究竟在描述什么？",
    "许多人最初接触占星学，|都是从认识自己开始的。",
    "我们通过星图/了解自己的性格、|情感需求、|思维方式，|以及自己与他人相处的方式。",
    "然而，当我们真正进入/星图的世界之后，|就会发现一个/非常有意思的现象，|内在与外在、|主体与客体之间的划分|开始变得模糊。",
    "比如，|一个人的本命星图中，|火星与土星形成四分相。",
    "这个相位既可以表现为|一个人内在的行动欲望|与自我抑制之间的冲突，|也可以表现为他在现实生活中/遭遇他人的阻挠与限制，|甚至还可以表现为|他自己成为限制他人的一方。",
    "我们还可能在他的成长环境中，|在他的父母、伴侣，|或者其他与他有着/重要关系的人身上，|观察到这两颗星体/所象征的特质。",
    "同一个星体配置，|既可以描述我的心理活动，|也可以描述他人的行为，|还可以描述/我与他人之间发生的事情。",
    "甚至有时候，|我们还会在自己的梦境之中，|发现这些星体所象征的情境。",
    "那么，|星图究竟是在描述「我」，|还是在描述/「我所经验的世界」？",
    "这个问题之所以/会令我们感到困惑，|与我们习以为常的一种世界观/有着很大的关系。",
]
CUTS = [[None] * (c.count('|')) for c in CUES]      # 句中切点离停顿远的，在这里手写（秒，从这一句录音开头算）
LEAD = 3.2                       # 开头：从暗处亮起，先看同一座山坡的星空
GAP = 0.3
GAPS = {                         # 第 k 句之前留多久
    2: 1.3,
    3: 1.5,      # → 钟表宇宙
    4: 1.7,      # 嫩芽停一下 → 黄昏
    5: 1.6,      # → 掀起的一页
    6: 2.4,      # → 回到山坡，低头看星图
    7: 3.4,      # 问句说完停约 2.5 秒 → 镜前
    8: 1.1,
    9: 1.8,      # → 夜里的玻璃窗
    10: 2.6,     # 倒影停一下 → 纸上的星图
    11: 2.4,     # 四分相停一下 → 门前
    12: 1.8,     # → 门槛上的孩子
    13: 1.9,
    14: 2.0,     # → 梦里的路
    15: 2.8,     # → 回到玻璃窗
    16: 2.2,
}
TAIL = 9.5                       # 最后一句说完：倒影淡去，镜头找到窗外的苹果，接到苹果树上停住（不收暗，下一幕从这里接）
RATE, BASE = 0.232, 0.35         # 没有录音时：每字（含标点）多少秒


def silences(p):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(p), '-af', 'silencedetect=noise=-34dB:d=0.10', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return st, en


def main():
    import script_stats as S
    lines = S.acts('ep02')[0][1]
    assert len(lines) == N == len(CUES), len(lines)
    nar = json.loads((EP / 'narration/act01.json').read_text(encoding='utf-8'))
    for i, (l, c) in enumerate(zip(lines, CUES)):
        assert c.replace('|', '').replace('/', '') == l == nar[i]['subtitle'], f'第 {i+1} 句字幕和文稿不一致'
        for part in c.split('|'):
            rows = part.split('/')
            assert len(rows) <= 2 and all(len(r) <= 16 for r in rows), part
    voiced = all((HERE / 'voice' / f'n{i+1:02d}.wav').exists() for i in range(N))
    shots, t, report = [], LEAD, []
    for i in range(N):
        p = HERE / 'voice' / f'n{i+1:02d}.wav'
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
        args += ['-filter_complex', ';'.join(flt), '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '128k', str(OUT / 'audio/act01.mp3')]
        subprocess.run(args, check=True)
        audio = 'audio/act01.mp3?v=' + str(int(dur * 100))
    tl = {'dur': dur, 'tail': TAIL, 'audio': audio, 'provisional': not voiced, 'shots': shots}
    (OUT / 'js/timeline.js').write_text('/* build/build.py 生成，别手改 */\nwindow.TIMELINE = ' + json.dumps(tl, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')

    from PIL import Image
    e1, e2 = ROOT / 'episodes/ep01-destiny/images', EP / 'images/act01-red-shawl'
    src = {f'n{k:02d}': e2 / f'{k:02d}.png' for k in range(1, 10)}
    src.update({'a703': e1 / 'act07-red-shawl/03.png', 'open': e1 / '01-starry-book.png', 'b03': e1 / 'act02-red-shawl/03.png',
                'f02': e1 / 'act06-red-shawl/02.png', 'f03a': e1 / 'act06-red-shawl/03a.png', 'a701': e1 / 'act07-red-shawl/01.png',
                'p03': e1 / 'act01-red-shawl/03.png', 'a702': e1 / 'act07-red-shawl/02.png', 'd14': e1 / 'act04-red-shawl/14.png',
                'd13': e1 / 'act04-red-shawl/13.png', 'd12': e1 / 'act04-red-shawl/12.png', 'bridge': e1 / '02-bridge-meeting.png',
                'p04': e1 / 'act01-red-shawl/04.png', 'p01': e1 / 'act01-red-shawl/01.png'})
    for nm, p in src.items():
        dst = OUT / f'img/{nm}.jpg'
        if dst.exists(): continue
        pic = Image.open(p).convert('RGB')
        assert pic.size == (1672, 941), (nm, pic.size)
        pic.save(dst, quality=90, optimize=True, progressive=True, subsampling=0)
    for nm in ('03-reflection',):                     # 透明图层：原样用（05-hand 已停用）（同画布、同原点）
        dst = OUT / f'img/{nm}.png'
        if not dst.exists():
            pic = Image.open(e2 / f'{nm}.png'); assert pic.size == (1672, 941) and pic.mode == 'RGBA', (nm, pic.size, pic.mode)
            pic.save(dst, optimize=True)

    from fontTools import subset
    page = re.sub(r'<[^>]+>', '', (OUT / 'index.html').read_text(encoding='utf-8'))
    chars = ''.join(sorted(set(''.join(lines) + page + '火星土星四分相本命星图示意度' + '播放暂停重播横屏退出进度 ,.?!，。？、：；“”「」/0123456789:°≈→·\'')))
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
