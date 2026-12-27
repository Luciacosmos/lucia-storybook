#!/usr/bin/env python3
"""第二幕 03–05 手稿试片的素材和时间表。

用法：  python build/build.py          （在 act02-manuscript-test/ 里跑）

读 build/voice/n03.wav、n04.wav、n05.wav（家里 Qwen3-TTS 配的第二幕旁白第 3–5 句，原样使用），
出：audio/act02-manuscript.mp3、js/timeline.js、img/manuscript.jpg、font/kai-subset.woff2。
要装：pillow fonttools brotli；系统里要有 ffmpeg。
"""
import json, re, subprocess, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
EP = OUT.parent.parent
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
FIRST = 3                                   # 分镜里的第几个画面起

# 字幕分条（「|」分条，「/」换行）；拼起来必须和旁白原文一字不差。每行含标点最多 16 字、最多两行
CUES = [
    "然而，牛顿发现，|地上物体的运动/与天上星辰的运行，|竟然可以用同样的物理规律来解释。",
    "人类第一次能够/如此系统地用数学语言，|描绘一个/从大地延伸到星空的世界。",
    "这是一件多么令人振奋的事情。",
]
# 每句旁白从第几秒开始（照画面排的：开头 2 秒先看月牙和拉远；句间留出换图的时间）
START = [2.0, 12.9, 21.9]
TAIL = 1.9                                  # 最后一句说完后定格多久
# 句中切点（录音里的秒数，取停顿正中）
CUTS = [[2.51, 6.42], [4.38], []]


def main():
    sb = (EP / 'storyboard-act02.md').read_text(encoding='utf-8')
    lines = re.findall(r'^旁白｜(.+)$', sb, re.M)[FIRST - 1:FIRST + 2]
    for i, (l, c) in enumerate(zip(lines, CUES)):
        assert c.replace('|', '').replace('/', '') == l, f'画面 {FIRST+i:02d} 字幕和旁白原文不一致'
        for part in c.split('|'):
            rows = part.split('/')
            assert len(rows) <= 2 and all(len(r) <= 16 for r in rows), part
    shots, durs = [], []
    for i in range(3):
        p = HERE / 'voice' / f'n{FIRST+i:02d}.wav'
        with wave.open(str(p)) as w:
            d = w.getnframes() / w.getframerate()
        durs.append(d)
        r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(p), '-af', 'silencedetect=noise=-34dB:d=0.13', '-f', 'null', '-'],
                           capture_output=True, text=True).stderr
        en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
        st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
        lead = max(0.0, en[0] - 0.15) if st and st[0] < 0.05 else 0.0     # 录音开头的静音：字幕晚一点出
        tail = st[-1] + 0.3 if st and st[-1] > d - 0.6 else d             # 录音结尾的静音：字幕不用等它
        n0 = START[i]
        parts = CUES[i].split('|')
        edges = [lead] + CUTS[i] + [min(d + 0.25, tail + 0.25)]
        assert len(edges) == len(parts) + 1
        cues = [{'t0': round(n0 + edges[k], 2), 't1': round(n0 + edges[k + 1], 2), 'text': parts[k].replace('/', '\n')} for k in range(len(parts))]
        shots.append({'n0': round(n0, 2), 'n1': round(n0 + d, 2), 'cues': cues})
    for i in range(2):
        assert shots[i]['n1'] < shots[i + 1]['n0'], '两句旁白叠在一起了'
    dur = round(shots[-1]['n1'] + TAIL, 2)
    for i, s in enumerate(shots):
        s['c0'] = 0 if i == 0 else round((shots[i - 1]['n1'] + s['n0']) / 2, 2)
        s['c1'] = dur if i == 2 else round((s['n1'] + shots[i + 1]['n0']) / 2, 2)

    args = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-t', str(dur), '-i', 'anullsrc=r=44100:cl=stereo']
    flt, mix = [], '[0:a]'
    for i in range(3):
        args += ['-i', str(HERE / 'voice' / f'n{FIRST+i:02d}.wav')]
        flt.append(f'[{i+1}:a]aresample=44100,adelay={int(shots[i]["n0"]*1000)}:all=1[a{i}]'); mix += f'[a{i}]'
    flt.append(f'{mix}amix=inputs=4:normalize=0:duration=first,alimiter=limit=0.95[o]')
    args += ['-filter_complex', ';'.join(flt), '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '128k', str(OUT / 'audio/act02-manuscript.mp3')]
    subprocess.run(args, check=True)
    tl = {'dur': dur, 'audio': 'audio/act02-manuscript.mp3?v=' + str(int(dur * 100)) + 'b', 'provisional': False, 'shots': shots}
    (OUT / 'js/timeline.js').write_text('/* build/build.py 生成，别手改 */\nwindow.TIMELINE = ' + json.dumps(tl, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')

    from PIL import Image
    im = Image.open(EP / 'images/act02-newton-manuscript.png').convert('RGB')
    assert im.size == (1672, 941)
    im.save(OUT / 'img/manuscript.jpg', quality=92, optimize=True, progressive=True, subsampling=0)   # 像素没缩放，只是换成 jpg

    from fontTools import subset
    page = re.sub(r'<[^>]+>', '', (OUT / 'index.html').read_text(encoding='utf-8'))
    chars = ''.join(sorted(set(''.join(lines) + page + '播放暂停重播横屏退出进度 ,.?!，。？、：/0123456789:')))
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']
    f = subset.load_font(str(FONT), opt)
    ss = subset.Subsetter(opt); ss.populate(text=chars); ss.subset(f)
    subset.save_font(f, str(OUT / 'font/kai-subset.woff2'), opt)
    print('总长', dur, '秒（真实录音）')
    for i, s in enumerate(shots):
        print(f'  画面 {FIRST+i:02d}  {s["c0"]:6.2f} – {s["c1"]:6.2f}   旁白 {s["n0"]:6.2f} – {s["n1"]:6.2f}')
        for c in s['cues']:
            print(f'      {c["t0"]:6.2f} – {c["t1"]:6.2f}  {c["text"]!r}')


if __name__ == '__main__':
    main()
