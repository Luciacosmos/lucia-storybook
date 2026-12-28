#!/usr/bin/env python3
"""第二幕 · 红披肩女子绘本版：整幕试片的素材和时间表。

用法：  python build/build.py          （在 act02-red-shawl/ 里跑）

读 build/voice/n01–n23.wav（家里 Qwen3-TTS 配的第二幕旁白，原样使用；n04 是重配过「系统地」的那条），
出：audio/act02.mp3、js/timeline.js、img/*.jpg（十张原画，像素不缩放，只是换成 jpg）、font/kai-subset.woff2。
要装：pillow fonttools brotli；系统里要有 ffmpeg。
"""
import json, re, subprocess, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
EP = OUT.parent.parent
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
IMGS = ['01a', '02a', '02b', '03', '04', '05', '06', '07', '08', '09', '10']

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿第二节一字不差。每行含标点最多 16 字、最多两行
CUES = [
    "十七世纪，/牛顿力学的建立，|为人类打开了/一扇认识宇宙的大门。",
    "一颗从树上落下的苹果，|一轮悬挂在夜空中的明月，|看起来是两种/毫不相干的自然现象。",
    "然而，牛顿发现，|地上物体的运动|与天上星辰的运行，|竟然可以用同样的物理规律来解释。",
    "人类第一次能够/如此系统地用数学语言，|描绘一个/从大地延伸到星空的世界。",
    "这是一件多么令人振奋的事情。",
    "我们可以计算抛出去的球/将沿着怎样的轨迹运动，|可以计算行星的运行周期，|甚至可以在一次日食/还没有发生之前，|就知道月亮的阴影将在何时/掠过地球上的某个地方。",
    "那些曾经显得神秘莫测的/自然现象，|开始在人类面前/展现出清晰的数学秩序。",
    "科学的成功，/也催生了一种宏大的想象。",
    "既然自然界的运动遵循规律，|那么，只要我们掌握了/足够多的信息，|拥有足够强大的计算能力，|是不是最终就能够/预测宇宙中发生的一切？",
    "法国数学家拉普拉斯|曾经提出过一个著名的思想实验。",
    "假设宇宙中存在一个/拥有无限计算能力的智慧体，|它知道每一个粒子的/位置和运动状态，|也知道支配它们运动的/全部规律。",
    "那么，对它而言，|过去与未来/都将清晰地呈现在眼前。",
    "这个设想后来被称为/“拉普拉斯妖”。",
    "在这样的宇宙观中，|宇宙就像一座/无比精密的钟表。|无数齿轮彼此咬合，|一个齿轮的转动，/带动着另一个齿轮的转动。",
    "现在由过去决定，/未来又蕴藏在现在之中。",
    "未来之所以对我们而言/还是未知的，|仅仅是因为我们还不具备/足够的知识和计算能力。",
    "这种机械决定论的思想，|不仅影响了人类/对于自然界的认识，|也深刻地影响了我们/思考各种事物的方式。",
    "我们习惯于寻找/事物背后的原因，|试图通过掌握规律/来预测结果，|并进一步控制事物的发展。",
    "如果将这种思维方式/延伸到人的生命，|就很容易产生一种想法：|人生或许也像/行星的运行轨迹一样，|是一条早已确定的道路。",
    "何时相遇，何时离别；|何时获得，何时失去。|所有尚未发生的事情，|似乎都已经静静地/等待在时间的某个地方。",
    "我们所缺少的，|不过是一种/能够读懂命运的计算方法。",
    "然而，有意思的是，|随着科学的进一步发展，|人类并没有因此走向/一个越来越确定的宇宙观。",
    "相反，/科学逐渐帮助我们认识到，|规律性、确定性/与可预测性，|可能并不是同一回事。",
]
# 句中切点（各条录音里的秒数，取停顿正中；带 ~ 的那两处录音里没有停顿，是按字数估的）
CUTS = [
    [3.62], [2.89, 5.68], [2.51, 4.30, 6.42], [4.38], [],
    [5.48, 8.25, 11.79], [4.00], [], [3.46, 7.10, 9.84], [2.71],
    [5.40, 9.20], [2.29], [], [2.30, 6.19, 8.97], [],
    [3.86], [2.65, 5.86], [3.86, 7.33], [3.99, 6.49, 10.30], [3.07, 5.75, 7.97],
    [1.95], [2.68, 5.00], [3.61, 7.29],
]
# 画面要对的词在录音里的秒数（scenes.js 用 M('名字') 取）
MARKS = {
    'sky':    (3, 4.30),    # 「与天上星辰的运行」：02a 切到 02b（~ 估的）
    'meet':   (20, 0.47), 'part': (20, 1.86), 'gain': (20, 3.26), 'lose': (20, 4.52),
}
LEAD = 1.2                                   # 开头先看 1.2 秒画面
GAP_SAME, GAP_NEW = 0.25, 0.80               # 同一幅画里两句之间 / 换画时，前一条录音结束到后一条录音开始
NEW_PIC = {3, 4, 6, 8, 10, 14, 17, 19, 22}   # 这些句子开头换画
TAIL = 2.4                                   # 最后一句说完后定格多久


def main():
    sec = re.split(r'^## ', (EP / 'script.md').read_text(encoding='utf-8'), flags=re.M)[2]
    lines = [l.strip() for l in sec.split('\n')[1:] if l.strip()]
    assert len(lines) == 23 == len(CUES) == len(CUTS)
    for i, (l, c) in enumerate(zip(lines, CUES)):
        assert c.replace('|', '').replace('/', '') == l, f'第 {i+1} 句字幕和文稿不一致'
        for part in c.split('|'):
            rows = part.split('/')
            assert len(rows) <= 2 and all(len(r) <= 16 for r in rows), part
    shots, t = [], LEAD
    for i in range(23):
        p = HERE / 'voice' / f'n{i+1:02d}.wav'
        with wave.open(str(p)) as w:
            d = w.getnframes() / w.getframerate()
        r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(p), '-af', 'silencedetect=noise=-34dB:d=0.13', '-f', 'null', '-'],
                           capture_output=True, text=True).stderr
        en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
        st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
        lead = max(0.0, en[0] - 0.15) if st and st[0] < 0.05 else 0.0     # 录音开头的静音：字幕晚一点出
        tail = st[-1] + 0.3 if st and st[-1] > d - 0.9 else d             # 录音结尾的静音：字幕不用等它
        if i: t += GAP_NEW if (i + 1) in NEW_PIC else GAP_SAME
        n0 = t; t += d
        parts = CUES[i].split('|')
        edges = [lead] + CUTS[i] + [min(d + 0.2, tail + 0.25)]
        assert len(edges) == len(parts) + 1 and edges == sorted(edges), i + 1
        cues = [{'t0': round(n0 + edges[k], 2), 't1': round(n0 + edges[k + 1], 2), 'text': parts[k].replace('/', '\n')} for k in range(len(parts))]
        shots.append({'n0': round(n0, 2), 'n1': round(n0 + d, 2), 's0': round(n0 + lead + 0.15, 2), 's1': round(n0 + min(d, tail - 0.3), 2), 'cues': cues})
    dur = round(t + TAIL, 2)
    marks = {k: round(shots[v[0] - 1]['n0'] + v[1], 2) for k, v in MARKS.items()}

    args = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-t', str(dur), '-i', 'anullsrc=r=44100:cl=stereo']
    flt, mix = [], '[0:a]'
    for i in range(23):
        args += ['-i', str(HERE / 'voice' / f'n{i+1:02d}.wav')]
        flt.append(f'[{i+1}:a]aresample=44100,adelay={int(shots[i]["n0"]*1000)}:all=1[a{i}]'); mix += f'[a{i}]'
    flt.append(f'{mix}amix=inputs=24:normalize=0:duration=first,alimiter=limit=0.95[o]')
    args += ['-filter_complex', ';'.join(flt), '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '128k', str(OUT / 'audio/act02.mp3')]
    subprocess.run(args, check=True)
    tl = {'dur': dur, 'audio': 'audio/act02.mp3?v=' + str(int(dur * 100)), 'provisional': False, 'marks': marks, 'shots': shots}
    (OUT / 'js/timeline.js').write_text('/* build/build.py 生成，别手改 */\nwindow.TIMELINE = ' + json.dumps(tl, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')

    from PIL import Image
    for nm in IMGS:
        dst = OUT / f'img/{nm}.jpg'
        if dst.exists(): continue
        im = Image.open(EP / f'images/act02-red-shawl/{nm}.png').convert('RGB')
        assert im.size == (1672, 941)
        im.save(dst, quality=90, optimize=True, progressive=True, subsampling=0)

    from fontTools import subset
    page = re.sub(r'<[^>]+>', '', (OUT / 'index.html').read_text(encoding='utf-8'))
    chars = ''.join(sorted(set(''.join(lines) + page + '播放暂停重播横屏退出进度 ,.?!，。？、：；“”/0123456789:')))
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']
    f = subset.load_font(str(FONT), opt)
    ss = subset.Subsetter(opt); ss.populate(text=chars); ss.subset(f)
    subset.save_font(f, str(OUT / 'font/kai-subset.woff2'), opt)
    print('总长', dur, '秒（真实录音）  marks', marks)
    for i, s in enumerate(shots):
        print(f'  第 {i+1:02d} 句  {s["n0"]:6.2f} – {s["n1"]:6.2f}' + ('   ← 换画' if (i + 1) in NEW_PIC else ''))


if __name__ == '__main__':
    main()
