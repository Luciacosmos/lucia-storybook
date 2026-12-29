#!/usr/bin/env python3
"""第二集第三幕 · 心灵与身体：整幕试片的素材和时间表。

用法：  python build/build.py          （在 preview/act03/ 里跑；要用装了 pillow fonttools brotli 的 python）

有 build/voice/n01–n26.wav（原录音，没有重配）（家里 Qwen3-TTS 配的旁白）就按真实录音排时间；没有就按字数估一份暂定时间表
（provisional=true，没有声音），先看画面用。
出：audio/act03.mp3、js/timeline.js、img/*.jpg、font/kai-subset.woff2。系统里要有 ffmpeg。
"""
import json, re, subprocess, sys, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
EP = OUT.parent.parent
ROOT = EP.parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
N = 26

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿第二幕一字不差。每行含标点最多 16 字、最多两行。
# 换画的地方都落在分条处（见 js/scenes.js 的 C(k, j)）。
CUES = [
    "在笛卡尔的哲学体系中，|心灵与物质是两种/在本质上有所不同的实体。",
    "物质的本质是「广延」。",
    "也就是说，|物质在空间中有所延展，|具有长度、|宽度|与深度，|可以被测量、被划分。",
    "一颗苹果可以被切成两半，|也可以被切成/许多更小的部分。|无论怎样分割，|每一小块苹果/依然占据着一定的空间。",
    "而心灵的本质则是「思维」。",
    "我们会怀疑、理解、/想象、感受，|也会渴望与选择。",
    "当我们闭上眼睛的时候，|依然可以在心中/想象出一颗苹果。|我们甚至可以想象一片/从未去过的果园，|回忆许多年前，|某一个秋日的午后，|与家人一起采摘苹果的情景。",
    "可是，|这一片在我们心中浮现的果园，|究竟占据了多大的空间呢？",
    "我们可以将一颗苹果切成两半，|却很难用同样的方式，|将一个念头切成两半。",
    "我们可以测量/一棵苹果树的高度，|却无法用一把尺子，|去测量一段记忆的宽度，|或者一种悲伤的体积。",
    "然而，|尽管心灵与物质/具有如此不同的性质，|在我们的日常生命经验中，|心灵与身体却又是/如此紧密地联系在一起。",
    "当我们切苹果时，|不小心割伤了手指，|心中便会生起疼痛的感受。",
    "当我们回忆起/一位已经离世的亲人，|眼眶里可能会渐渐涌出泪水。",
    "当我们感到恐惧的时候，|心跳会加快，|手心会出汗。",
    "甚至，|仅仅因为心中生起了/一个想要拿起苹果的念头，|我们的手臂便伸了出去。",
    "这就带来了/一个十分有趣的哲学问题。",
    "一个不具有空间广延的念头，|究竟是如何使一只具有重量、/占据空间的手臂|运动起来的呢？",
    "反过来，|一个发生在物质身体上的变化，|又是如何成为心灵所经验到的/疼痛、快乐与悲伤的呢？",
    "笛卡尔自己也曾经形容，|心灵与身体的关系，|远比一个水手/与他所驾驶的船之间的关系|更加紧密。",
    "当船身受到损伤时，|水手可以通过观察，|知道船的某个地方破损了。",
    "可是，|当我们的身体受到伤害的时候，|我们会直接感受到疼痛。",
    "在实际的生命经验中，|心灵与身体/如此紧密地结合在一起，|仿佛构成了/一个不可分割的整体。",
    "尽管如此，|笛卡尔依然认为，|心灵与物质在本质上|是两种可以彼此独立存在的实体。",
    "这就是后来人们所说的/「心物二元论」。",
    "而两种本质如此不同的实体，|究竟是如何相互作用的，|也成为了近代西方哲学中/一个著名的问题。",
    "身心问题/（Mind-Body Problem）。",
]
CUTS = [[None] * (c.count('|')) for c in CUES]      # 句中切点离停顿远的，在这里手写（秒，从这一句录音开头算）
LEAD = 1.0                       # 开头：接第二幕最后她手里的苹果（不暗场；第二幕末尾已经留了 5.6 秒）
GAP = 0.3
GAPS = {                         # 第 k 句之前留多久
    2: 1.0,
    3: 1.5,      # → 书页
    4: 1.2,
    5: 2.4,      # 小块停一下 → 窗边
    6: 1.2,
    7: 1.5,
    8: 1.8,
    9: 2.2,      # 问句说完停一下 → 书页上的剖面
    10: 1.5,
    11: 2.6,     # 记忆停一下 → 切苹果
    12: 1.3,
    13: 2.2,     # 疼 → 果园
    14: 1.8,     # 泪光停一下 → 夜路
    15: 2.6,     # → 回到午后
    16: 2.0,     # 第一次伸手，停
    17: 2.4,     # 指尖停一下 → 再看一次
    18: 2.8,     # 第二次伸手后停顿（制作检查定的）
    19: 3.0,     # 问句说完 → 河湾
    20: 1.5,
    21: 1.6,
    22: 1.4,
    23: 3.0,     # 整个姿势留一会儿 → 笛卡尔
    24: 1.5,
    25: 2.2,     # → 指尖
    26: 2.6,     # 镜头正在往后退
}
PREV_CUT = 1.0                   # 整集里第二幕尾巴裁掉的秒数（episode/build/build.py 的 CUT['act02']）
TAIL = 5.0                       # 最后一句说完：退到窗外河湾的整幅，停住（不收暗，第四幕从这里接）
RATE, BASE = 0.232, 0.35         # 没有录音时：每字（含标点）多少秒


def silences(p):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(p), '-af', 'silencedetect=noise=-34dB:d=0.10', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return st, en


def main():
    import script_stats as S
    lines = S.acts('ep02')[2][1]
    assert len(lines) == N == len(CUES), len(lines)
    nar = json.loads((EP / 'narration/act03.json').read_text(encoding='utf-8'))
    for i, (l, c) in enumerate(zip(lines, CUES)):
        assert c.replace('|', '').replace('/', '') == l == nar[i]['subtitle'], f'第 {i+1} 句字幕和文稿不一致'
        for part in c.split('|'):
            rows = part.split('/')
            assert len(rows) <= 2 and all(sum(0.5 if ord(ch) < 128 else 1 for ch in r) <= 16 for r in rows), part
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
        args += ['-filter_complex', ';'.join(flt), '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '128k', str(OUT / 'audio/act03.mp3')]
        subprocess.run(args, check=True)
        audio = 'audio/act03.mp3?v=' + str(int(dur * 100))
    prev = float(re.search(r'"dur": ([\d.]+)', (OUT.parent / 'act02/js/timeline.js').read_text(encoding='utf-8')).group(1))   # 第二幕多长：月光的明暗接着上一幕的相位
    tl = {'dur': dur, 'prev': prev - PREV_CUT, 'tail': TAIL, 'audio': audio, 'provisional': not voiced, 'shots': shots}
    (OUT / 'js/timeline.js').write_text('/* build/build.py 生成，别手改 */\nwindow.TIMELINE = ' + json.dumps(tl, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')

    from PIL import Image
    e3 = EP / 'images/act03-red-shawl'      # 十四张新原画；旧画 a02 a03 a05 a11 直接用第二幕做好的 jpg（img/ 里已有），书页 p01.jpg 由 build/p01_raster.py 出
    for k in range(1, 15):
        dst = OUT / f'img/n{k:02d}.jpg'
        if dst.exists(): continue
        pic = Image.open(e3 / f'{k:02d}.png').convert('RGB')
        assert pic.size == (1672, 941), (k, pic.size)
        pic.save(dst, quality=90, optimize=True, progressive=True, subsampling=0)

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
