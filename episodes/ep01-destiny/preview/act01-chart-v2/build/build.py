#!/usr/bin/env python3
"""第一幕预览的素材和时间表。

用法：  python build.py [旁白 wav 文件夹]

- 不给文件夹：按字数估每句时长，出「暂定时间」的时间表（没有声音）。
- 给文件夹（里面是 n01.wav … n12.wav）：按真实录音排时间，拼成 audio/act01.mp3。
每次都会重出：img/starry.jpg、img/paper.png、font/kai-subset.woff2、js/timeline.js。
要装：pillow numpy fonttools brotli；系统里要有 ffmpeg。
"""
import json, re, subprocess, sys, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
EP = OUT.parent.parent
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'

# 字幕分条（「|」分条，「/」换行）；拼起来必须和旁白原文一字不差
CUES = [
    "很多人最初走近占星学，/或许都是出于对命运的好奇。",
    "我将来会遇到怎样的人？|我的事业会走向何方？|什么时候会遇到爱情？|未来的人生中，/又会有哪些意想不到的转折？",
    "占星学有一个非常奇妙的地方，|那就是，虽然未来尚未到来，/未来的星空却已经可以被计算。",
    "只要知道一个人的出生时间和地点，|我们就可以描绘出/他来到这个世界那一刻的星图。",
    "我们甚至可以知道，/十年、二十年之后，|木星将运行到哪里，|土星又将与他的本命星图/形成怎样的相位。",
    "天上的星辰，/似乎有着自己的时间表。",
    "那么，如果天体的运行|与我们的生命经验之间/存在某种对应关系，|是不是意味着，我们的人生/也有一张可以被计算出来的时间表？",
    "是不是在我们出生的那一刻，/命运的故事就已经写好了，|只是我们还没有读到后面的章节？",
    "这种对于命运的想象，|其实包含着一个/我们很少认真思考的前提：|如果一个事物的发展具有规律，|那么，只要我们掌握了这个规律，|就应该能够预测它的未来。",
    "但是，事情真的如此吗？",
    "要探讨这个问题，/我们不妨先暂时离开占星学，|回到过去几百年间，/人类探索宇宙的历程之中。",
    "去看一看，随着科学的发展，|人类对于规律、确定性/与未来的认识，|究竟发生了怎样的变化。",
]
LEAD = 1.8                      # 开头黑场淡入
GAP = {1: 1.3, 8: 1.6, 10: 1.7}  # 第 N 句说完后的停顿（默认 1.0）
TAIL = 4.0                      # 结尾定格
EXTRA = "命运真的可以被计算和预测吗？占星世界观第一集幕试片十年后二十年后示意播放暂停重播全屏·｜《》（）空格键左右快退进秒度条可以拖动/0123456789:"


# 字幕每行含标点最多 16 字、最多两行（MOBILE.md / ANIMATION.md）。句中停顿太短、自动找不到的切点写在这里：
# (第几句从 0 数, 第几个切点): 录音里的秒数
CUT_AT = {(6, 0): 2.73}   # 「…天体的运行｜与我们的生命经验…」，「运行」后的小停顿


def narration():
    sb = (EP / 'storyboard-act01.md').read_text(encoding='utf-8')
    lines = re.findall(r'^旁白｜(.+)$', sb, re.M)
    assert len(lines) == 12
    for i, (l, c) in enumerate(zip(lines, CUES)):
        assert c.replace('|', '').replace('/', '') == l, f'第 {i+1} 句字幕和旁白原文不一致'
    return lines


def weight(s):
    w = 0.0
    for ch in s:
        w += {'，': 1.5, '、': 1.2, '：': 1.6, '。': 1.0, '？': 1.0, '/': 0, '\n': 0}.get(ch, 1.0)
    return w


def silences(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(path), '-af', 'silencedetect=noise=-34dB:d=0.13', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return list(zip(st, en))


def main():
    lines = narration()
    wavdir = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    durs, sil = [], []
    for i, l in enumerate(lines):
        if wavdir:
            p = wavdir / f'n{i+1:02d}.wav'
            with wave.open(str(p)) as w:
                durs.append(w.getnframes() / w.getframerate())
            sil.append(silences(p))
        else:
            durs.append(round(weight(l) * 0.215 + 0.3, 2)); sil.append([])
    t = LEAD
    shots = []
    for i, l in enumerate(lines):
        n0, n1 = t, t + durs[i]
        parts = CUES[i].split('|')
        ws = [weight(p) for p in parts]
        cuts, acc = [], 0
        for w in ws[:-1]:
            acc += w
            est = durs[i] * acc / sum(ws)
            near = [((a + b) / 2) for a, b in sil[i] if 0.25 < a and b < durs[i] - 0.25 and abs((a + b) / 2 - est) < 0.9]
            cuts.append(CUT_AT.get((i, len(cuts)), min(near, key=lambda x: abs(x - est)) if near else est))
        lead = max(0.0, sil[i][0][1] - 0.15) if sil[i] and sil[i][0][0] < 0.05 else 0.0   # 录音开头的静音：字幕晚一点出
        edges = [lead] + cuts + [durs[i]]
        cues = [{'t0': round(n0 + edges[k], 2), 't1': round(n0 + edges[k + 1] + (0.25 if k == len(parts) - 1 else 0), 2),
                 'text': parts[k].replace('/', '\n')} for k in range(len(parts))]
        shots.append({'n0': round(n0, 2), 'n1': round(n1, 2), 'cues': cues})
        t = n1 + (GAP.get(i + 1, 1.0) if i < 11 else TAIL)
    dur = round(t, 2)
    for i, s in enumerate(shots):
        s['c0'] = 0 if i == 0 else round((shots[i - 1]['n1'] + s['n0']) / 2, 2)
        s['c1'] = dur if i == 11 else round((s['n1'] + shots[i + 1]['n0']) / 2, 2)
    tl = {'dur': dur, 'audio': None, 'provisional': wavdir is None, 'shots': shots}

    (OUT / 'js').mkdir(exist_ok=True); (OUT / 'img').mkdir(exist_ok=True)
    (OUT / 'font').mkdir(exist_ok=True); (OUT / 'audio').mkdir(exist_ok=True)
    if wavdir:
        # 一条静音 + 每句旁白按时间排好 → mp3
        args = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-t', str(dur), '-i', 'anullsrc=r=44100:cl=stereo']
        flt, mix = [], '[0:a]'
        for i in range(12):
            args += ['-i', str(wavdir / f'n{i+1:02d}.wav')]
            flt.append(f'[{i+1}:a]aresample=44100,adelay={int(shots[i]["n0"]*1000)}:all=1[a{i}]'); mix += f'[a{i}]'
        flt.append(f'{mix}amix=inputs=13:normalize=0:duration=first,alimiter=limit=0.95[o]')
        args += ['-filter_complex', ';'.join(flt), '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '128k', str(OUT / 'audio/act01.mp3')]
        subprocess.run(args, check=True)
        tl['audio'] = 'audio/act01.mp3?v=' + str(int(dur * 100))
    (OUT / 'js/timeline.js').write_text('window.TIMELINE = ' + json.dumps(tl, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')

    from PIL import Image, ImageFilter
    import numpy as np
    im = Image.open(EP / 'images/01-starry-book.png').convert('RGB')
    im.save(OUT / 'img/starry.jpg', quality=90, optimize=True, progressive=True)
    rs = np.random.RandomState(5)
    n = rs.normal(0, 1, (256, 256))
    fib = Image.fromarray(((rs.rand(256, 256) > 0.992) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))
    g = np.clip(243 + n * 6 - np.asarray(fib).astype(float) * 0.5, 190, 255).astype('uint8')
    Image.fromarray(np.dstack([g, g - 2, g - 8]).astype('uint8')).filter(ImageFilter.GaussianBlur(0.5)).save(OUT / 'img/paper.png', optimize=True)

    from fontTools import subset
    chars = ''.join(sorted(set(''.join(lines) + EXTRA + ' ,.?!，。？、：')))
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']
    f = subset.load_font(str(FONT), opt)
    ss = subset.Subsetter(opt); ss.populate(text=chars); ss.subset(f)
    subset.save_font(f, str(OUT / 'font/kai-subset.woff2'), opt)
    print('总长', dur, '秒；', '真实录音' if wavdir else '暂定时间（按字数估）')
    for i, s in enumerate(shots):
        print(f'  画面 {i+1:02d}  {s["c0"]:6.2f} – {s["c1"]:6.2f}   旁白 {s["n0"]:6.2f} – {s["n1"]:6.2f}')


if __name__ == '__main__':
    main()
