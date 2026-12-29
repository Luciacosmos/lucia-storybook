#!/usr/bin/env python3
"""第一幕第二版 · 英文版试片：英文配音、英文字幕、英文时间表，画面沿用 ../act01-v2（不改那边任何文件）。

用法：  ~/.venvs/storybook/bin/python build/build.py          （在 act01-v2-en/ 里跑）

读：build/narration-en.json（GPT 翻的十二句，每句的分段数和中文字幕分条一一对应；segments 可以手改）
    build/voice/af_heart/n01–n12.mp3（服务器上 Kokoro 配的；改了英文句子要重配，见 README）
    ../act01/js/timeline.js（中文版时间表）
出：audio/act01-en.mp3、js/timeline.js、js/scenes.js、js/engine.js、js/paper-data.js、font/kai-subset.woff2

排时间的办法：英文比中文短。每句录音在标点的停顿处切开，每一段放到「中文版同一条字幕出现的时刻」，
所以每幅画出现的时刻、全片长度都和中文版一样；英文句子中间的停顿比原录音长一点。
js/scenes.js、engine.js、paper-data.js 是从 ../act01-v2/js 拷来再把里面的中文字换成英文生成的，别手改。
要装：numpy fonttools brotli；系统里要有 ffmpeg。
"""
import json, re, subprocess, sys
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
ZH = OUT.parent / 'act01-v2'
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
SR = 24000
WRAP = 44            # 字幕一行最多多少个英文字符（最多两行）
MAXWAIT = 1.8        # 句子中间为了等画面，最多多停这么久；再多就让画面提前
MINGAP = 0.22        # 两段之间至少隔这么久

# 画面里的字：中文 → 英文（每条必须正好换到一处，换不到就报错，免得中文版改了这里不知道）
SCENES = [
    ("'font-size': 44, fill: '#e9d7a6', 'letter-spacing': 6, text: '占星世界观 · 第一集'",
     "'font-size': 40, fill: '#e9d7a6', 'letter-spacing': 2, text: 'The Astrological Worldview · Episode 1'"),
    ("'font-size': 76, fill: '#f6e6b8', 'letter-spacing': 4, text: '命运真的可以'",
     "'font-size': 66, fill: '#f6e6b8', 'letter-spacing': 1, text: 'Can Destiny Really Be'"),
    ("'font-size': 76, fill: '#f6e6b8', 'letter-spacing': 4, text: '被计算和预测吗？'",
     "'font-size': 66, fill: '#f6e6b8', 'letter-spacing': 1, text: 'Calculated and Predicted?'"),
    ("'font-size': 40, fill: INK, 'letter-spacing': 4, text: txt", "'font-size': 38, fill: INK, 'letter-spacing': 1, text: txt"),
    ("tag('十年后', 164)", "tag('Ten years later', 300)"),
    ("tag('二十年后', 206)", "tag('Twenty years later', 350)"),
    ("'letter-spacing': 6, text: '示意'", "'letter-spacing': 2, text: 'illustrative'"),
]
ENGINE = [("'暂停' : '播放'", "'Pause' : 'Play'"), ("on ? '退出' : '横屏'", "on ? 'Exit' : 'Landscape'"), ("fsb.textContent = '退出'", "fsb.textContent = 'Exit'")]
PAPER = [('"t":"规律"', '"t":"Laws"'), ('"t":"未来"', '"t":"The future"')]


def swap(name, pairs):
    s = (ZH / 'js' / name).read_text(encoding='utf-8')
    for a, b in pairs:
        assert s.count(a) == 1, (name, a, s.count(a))
        s = s.replace(a, b)
    left = re.findall(r"'[^'\n]*[\u4e00-\u9fff][^'\n]*'", re.sub(r'//.*|/\*.*?\*/', '', s, flags=re.S))
    assert not left, (name, '还有没换的中文字', left)
    (OUT / 'js' / name).write_text('/* build/build.py 从 ../act01-v2/js/' + name + ' 生成（中文字换成英文），别手改 */\n' + s, encoding='utf-8')


def pcm(path):
    raw = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', str(path), '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768


def quiet(x, thr=0.012, mind=0.09):
    """安静的区间 [(起, 止)]（秒）"""
    win = int(SR * 0.01)
    n = len(x) // win
    e = np.sqrt((x[:n * win].reshape(n, win) ** 2).mean(axis=1)) < thr
    out, i = [], 0
    while i < n:
        if e[i]:
            j = i
            while j < n and e[j]: j += 1
            if (j - i) * 0.01 >= mind: out.append((i * 0.01, j * 0.01))
            i = j
        else: i += 1
    return out


def wrap(s):
    if len(s) <= WRAP: return s
    sp = [m.start() for m in re.finditer(' ', s)]
    k = min(sp, key=lambda i: abs(i - len(s) / 2))
    a, b = s[:k], s[k + 1:]
    assert len(a) <= WRAP + 4 and len(b) <= WRAP + 4, s
    return a + '\n' + b


def main():
    for d in ('js', 'audio', 'font'): (OUT / d).mkdir(exist_ok=True)
    en = json.loads((HERE / 'narration-en.json').read_text(encoding='utf-8'))['lines']
    zt = json.loads(re.search(r'window\.TIMELINE = (\{.*\});', (OUT.parent / 'act01/js/timeline.js').read_text(encoding='utf-8'), re.S).group(1))
    dur = zt['dur']
    track = np.zeros(int(dur * SR) + SR, dtype=np.float32)
    shots, t_free = [], 0.0
    for i, (ln, zs) in enumerate(zip(en, zt['shots'])):
        segs = ln['segments']
        assert len(segs) == len(zs['cues']), (i + 1, '分段数和中文字幕条数不一样')
        x = pcm(HERE / f'voice/af_heart/n{i+1:02d}.mp3')
        q = quiet(x); L = len(x) / SR
        a0 = q[0][1] - 0.03 if q and q[0][0] < 0.02 else 0.0                     # 去掉录音头尾的静音
        a1 = q[-1][0] + 0.06 if q and q[-1][1] > L - 0.02 else L
        ws = np.cumsum([len(s) for s in segs]); est = [a0 + (a1 - a0) * w / ws[-1] for w in ws[:-1]]
        # 每个分段交界：这一段以标点结尾、附近又有停顿 → 可以在这里切开；否则连着说
        cuts = []
        for j, e in enumerate(est):
            near = [(a, b) for a, b in q if a > a0 + 0.2 and b < a1 - 0.2 and abs((a + b) / 2 - e) < 0.8]
            hard = segs[j].rstrip()[-1] in ',:;?.!' and near
            cuts.append(min(near, key=lambda ab: abs((ab[0] + ab[1]) / 2 - e)) if hard else None)
        # 切成几块；每块包含一条或几条字幕
        blocks, start, first = [], a0, 0
        for j, c in enumerate(cuts):
            if c:
                blocks.append((start, c[0] + 0.05, first, j)); start, first = c[1] - 0.04, j + 1
        blocks.append((start, a1, first, len(segs) - 1))
        cues, n0, n1 = [None] * len(segs), None, None
        for (b0, b1, j0, j1) in blocks:
            want = zs['cues'][j0]['t0']
            at = max(want, t_free + MINGAP) if n0 is None else min(max(want, t_free + MINGAP), t_free + MAXWAIT)
            at = max(at, t_free + (MINGAP if n0 is not None else 0))
            piece = x[int(b0 * SR):int(b1 * SR)].copy()
            f = int(SR * 0.008); piece[:f] *= np.linspace(0, 1, f); piece[-f:] *= np.linspace(1, 0, f)
            p = int(at * SR); track[p:p + len(piece)] += piece
            end = at + (b1 - b0)
            if n0 is None: n0 = at
            n1 = end; t_free = end
            # 块里的每条字幕：第一条从块开头出，后面的按字符数估
            inner = np.cumsum([0] + [len(segs[j]) for j in range(j0, j1 + 1)])
            for k, j in enumerate(range(j0, j1 + 1)):
                cues[j] = [at + (b1 - b0) * inner[k] / inner[-1], at + (b1 - b0) * inner[k + 1] / inner[-1]]
        for j in range(len(segs)):
            if j + 1 < len(segs): cues[j][1] = max(cues[j][1], min(cues[j + 1][0], cues[j][1] + 0.6))   # 说完多留一会儿，别一闪而过
            else: cues[j][1] += 0.5
        shots.append({'n0': round(n0, 2), 'n1': round(n1, 2), 'c0': zs['c0'], 'c1': zs['c1'],
                      'cues': [{'t0': round(c[0], 2), 't1': round(c[1], 2), 'text': wrap(s)} for c, s in zip(cues, segs)]})
        assert n1 < (zt['shots'][i + 1]['n0'] if i + 1 < len(en) else dur) - 0.3, (i + 1, '这一句英文比中文留的时间还长', n1)
    wav = HERE / 'voice/_mix.raw'
    (np.clip(track[:int(dur * SR)], -1, 1) * 32767).astype(np.int16).tofile(wav)
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', str(wav),
                    '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '128k', str(OUT / 'audio/act01-en.mp3')], check=True)
    wav.unlink()
    tl = {'dur': dur, 'audio': 'audio/act01-en.mp3?v=' + str(int(sum(s['n1'] for s in shots) * 100)), 'provisional': False, 'lang': 'en', 'shots': shots}
    (OUT / 'js/timeline.js').write_text('window.TIMELINE = ' + json.dumps(tl, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')

    swap('scenes.js', SCENES); swap('engine.js', ENGINE); swap('paper-data.js', PAPER)

    from fontTools import subset
    page = re.sub(r'<[^>]+>', '', (OUT / 'index.html').read_text(encoding='utf-8'))
    chars = ''.join(sorted(set(''.join(chr(c) for c in range(32, 127)) + page + '·°≈→’‘“”—–')))
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']
    f = subset.load_font(str(FONT), opt)
    ss = subset.Subsetter(opt); ss.populate(text=chars); ss.subset(f)
    subset.save_font(f, str(OUT / 'font/kai-subset.woff2'), opt)

    print('总长', dur, '秒（和中文版一样）')
    for i, (s, z) in enumerate(zip(shots, zt['shots'])):
        print(f'  第 {i+1:02d} 句  英 {s["n0"]:6.2f}–{s["n1"]:6.2f}   中 {z["n0"]:6.2f}–{z["n1"]:6.2f}   字幕 ' +
              ' '.join(f'{c["t0"]:.1f}({zc["t0"]:.1f})' for c, zc in zip(s['cues'], z['cues'])))


if __name__ == '__main__':
    main()
