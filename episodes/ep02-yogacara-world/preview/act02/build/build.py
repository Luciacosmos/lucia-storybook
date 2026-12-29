#!/usr/bin/env python3
"""第二集第二幕 · 我思，故我在：整幕试片的素材和时间表。

用法：  python build/build.py          （在 preview/act02/ 里跑；要用装了 pillow fonttools brotli 的 python）

有 build/voice/n01–n24.wav（第 15、18 句是 narration/fix1 里重配的）（家里 Qwen3-TTS 配的旁白）就按真实录音排时间；没有就按字数估一份暂定时间表
（provisional=true，没有声音），先看画面用。
出：audio/act02.mp3、js/timeline.js、img/*.jpg、font/kai-subset.woff2。系统里要有 ffmpeg。
"""
import json, re, subprocess, sys, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
EP = OUT.parent.parent
ROOT = EP.parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
N = 24

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿第二幕一字不差。每行含标点最多 16 字、最多两行。
# 换画的地方都落在分条处（见 js/scenes.js 的 C(k, j)）。
CUES = [
    "在上一集中，|我们曾经讲到牛顿|和那颗从树上落下的苹果。",
    "一颗苹果从树上落向大地，|月亮在遥远的夜空中/环绕着地球运行。",
    "两个看似毫不相干的自然现象，|却可以通过同一个物理定律/得到解释。",
    "随着近代科学的发展，|一个可以通过数学加以描述、|通过自然规律加以解释的宇宙，|逐渐展现在人类的面前。",
    "然而，在这个可以被观察、/被计算的宇宙之中，|还有一个十分特别的存在。",
    "那就是正在观察这个宇宙的/我们自己。",
    "我们可以计算一颗苹果/从树上落下所需要的时间，|可以测量它的重量、|大小，|以及它在空间中的位置。",
    "可是，|当我们注视着这颗苹果时，|心中所生起的好奇、喜悦，|以及由它所唤起的/某一段童年的记忆，|又存在于什么地方呢？",
    "在牛顿之前，|17世纪的法国哲学家、/数学家笛卡尔，|曾经对人的心灵/与物质世界的关系，|进行过深入的思考。",
    "他试图寻找一种/即使经过最彻底的怀疑，|依然可以确定无疑的知识。",
    "我们所看到的、所听到的，|是否完全可信？",
    "梦境中的世界，|有时候也会如同/醒着的时候一样真实。",
    "我们会在梦中行走、|交谈，|与久别的亲人重逢，|也会因为遭遇危险/而感到恐惧。",
    "在梦还没有醒来的时候，|我们往往并不知道/自己正在做梦。",
    "那么，|此刻的我，|又如何能够确定，|自己没有身处/一场梦境之中呢？",
    "眼前的桌椅、|手中的书本、|窗外的树木，|甚至是自己的身体，|是否也有可能出现在/一场梦境之中？",
    "然而，笛卡尔发现，|即使他可以怀疑/自己所感知的一切，|却无法怀疑一个事实。",
    "那就是，|此刻，|他正在怀疑。",
    "而怀疑本身，|就是一种思维活动。",
    "只要他正在思维，|就意味着，|作为一个正在思维的存在，|他必然存在着。",
    "这就是笛卡尔/那句著名的哲学命题。",
    "我思，故我在。",
    "在对整个世界的怀疑之中，|笛卡尔找到了/一个可以确定的起点。",
    "那个正在思维的「我」。",
]
CUTS = [[None] * (c.count('|')) for c in CUES]      # 句中切点离停顿远的，在这里手写（秒，从这一句录音开头算）
LEAD = 2.5                       # 开头：接第一幕最后的苹果树（不暗场），开口前约 2.5 秒
GAP = 0.3
GAPS = {                         # 第 k 句之前留多久
    2: 1.7,      # 苹果落下 → 草地上的苹果
    3: 1.3,      # → 牛顿的手稿
    4: 1.5,      # → 书房
    5: 1.6,
    6: 1.2,      # → 她的正面
    7: 2.3,      # 脸停一下 → 纸上
    8: 1.6,      # → 手里的苹果
    9: 3.0,      # 问句说完停一下 → 烛火
    10: 1.4,
    11: 1.5,
    12: 2.6,     # 杯子停一下 → 他睡着了
    13: 3.6,     # 暗处浮出梦
    14: 1.3,
    15: 2.0,     # → 回到房间
    16: 1.8,
    17: 2.4,
    18: 1.7,
    19: 1.5,
    20: 1.5,
    21: 2.2,
    22: 1.4,
    23: 3.4,     # 「我思，故我在」写完停约 3 秒
    24: 1.7,
}
TAIL = 5.6                       # 最后一句说完：他的脸化成她的脸，再到她手里的苹果停住（不收暗，第三幕从这里接）
RF = {'y0': (505, 511), 'y1': (632, 648), 'd': 18}   # 06 水杯：水面以下往左挪多少（见 refract）
WFONT = '/usr/share/fonts/opentype/urw-base35/Z003-MediumItalic.otf'
WTEXT = 'Cogito, ergo sum'        # 纸上写哪种文字 Lucia 还没定（出片后问她）；先照分镜的建议写拉丁文原句
RATE, BASE = 0.232, 0.35         # 没有录音时：每字（含标点）多少秒


def silences(p):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(p), '-af', 'silencedetect=noise=-34dB:d=0.10', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return st, en


def refract(pic):
    """06 窗下的小桌：原画里水下那一截木棍和水上的几乎连成一条直线，看不出「折断」。
    这里只把杯子里、水面以下的那一块往左挪一点（杯壁和杯底处挪动量收到零），水面以上和杯子以外一个像素都不动。"""
    import numpy as np, cv2
    from PIL import Image
    a = np.asarray(pic); h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    def sm(lo, hi, v): t = np.clip((v - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)
    k = np.clip((yy - 507) / 138, 0, 1)                      # 杯壁是斜的：水面处内壁约 374–535，杯底约 385–521
    u = (xx - (374 + 11 * k)) / ((535 - 14 * k) - (374 + 11 * k))
    wx = sm(0, 0.08, u) * (1 - sm(0.5, 1, u))
    wy = sm(*RF['y0'], yy) * (1 - sm(*RF['y1'], yy))
    out = cv2.remap(a, xx + RF['d'] * wx * wy, yy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    return Image.fromarray(out)


def write_data():
    """10 纸上的那一行字：用 Z003（仿 Zapf Chancery 的斜体）转成路径，播放器里一个字母一个字母露出来。"""
    from fontTools.ttLib import TTFont
    from fontTools.pens.svgPathPen import SVGPathPen
    f = TTFont(WFONT); gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f['head'].unitsPerEm
    x, out = 0, []
    for ch in WTEXT:
        g = cmap[ord(ch)]; adv = f['hmtx'][g][0]
        if ch != ' ':
            pen = SVGPathPen(gs); gs[g].draw(pen)
            out.append({'x': x, 'w': adv, 'd': pen.getCommands(), 'c': ch})
        x += adv
    (OUT / 'js/write-data.js').write_text('/* build/build.py 生成，别手改 */\nwindow.WRITE = ' + json.dumps({'upm': upm, 'w': x, 'text': WTEXT, 'glyphs': out}, ensure_ascii=False) + ';\n', encoding='utf-8')


def main():
    import script_stats as S
    lines = S.acts('ep02')[1][1]
    assert len(lines) == N == len(CUES), len(lines)
    nar = json.loads((EP / 'narration/act02.json').read_text(encoding='utf-8'))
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
        args += ['-filter_complex', ';'.join(flt), '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '128k', str(OUT / 'audio/act02.mp3')]
        subprocess.run(args, check=True)
        audio = 'audio/act02.mp3?v=' + str(int(dur * 100))
    tl = {'dur': dur, 'tail': TAIL, 'audio': audio, 'provisional': not voiced, 'shots': shots}
    (OUT / 'js/timeline.js').write_text('/* build/build.py 生成，别手改 */\nwindow.TIMELINE = ' + json.dumps(tl, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')

    from PIL import Image
    e1, e2, e2a = ROOT / 'episodes/ep01-destiny/images', EP / 'images/act02-red-shawl', EP / 'images/act01-red-shawl'
    src = {f'n{k:02d}': e2 / f'{k:02d}.png' for k in range(1, 12)}
    src.update({'b02a': e1 / 'act02-red-shawl/02a.png', 'b02b': e1 / 'act02-red-shawl/02b.png', 'ms': e1 / 'act02-newton-manuscript.png',
                'b01a': e1 / 'act02-red-shawl/01a.png', 'b03': e1 / 'act02-red-shawl/03.png', 'p05': e1 / 'act01-red-shawl/05.png',
                'd12': e1 / 'act04-red-shawl/12.png', 'wall': e2a / '09.png'})
    for nm, p in src.items():
        dst = OUT / f'img/{nm}.jpg'
        if dst.exists(): continue
        pic = Image.open(p).convert('RGB')
        assert pic.size == (1672, 941), (nm, pic.size)
        if nm == 'n06': pic = refract(pic)
        pic.save(dst, quality=90, optimize=True, progressive=True, subsampling=0)
    write_data()

    from fontTools import subset
    page = re.sub(r'<[^>]+>', '', (OUT / 'index.html').read_text(encoding='utf-8'))
    chars = ''.join(sorted(set(''.join(lines) + page + '时间重量大小位置' + '播放暂停重播横屏退出进度 ,.?!，。？、：；“”「」/0123456789:°≈→·\'')))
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
