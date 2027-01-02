#!/usr/bin/env python3
"""英文版的一幕：英文配音、英文字幕、英文时间表；画面沿用中文版那一幕（不改那边任何文件）。

用法：  ~/.venvs/storybook/bin/python tools/en_version/build.py <英文版目录> [--publish]
        例：… build.py episodes/ep01-destiny/preview/act03-red-shawl-en --publish

英文版目录里要有：
  build/en.json            {"src": "../act03-red-shawl", "audio": "act03-en.mp3", "title": "…", "note": "…",
                            "swaps": {"scenes.js": [["中文版里的一段", "换成的英文"], …], "paper-data.js": […]}}
  build/narration-en.json  英文稿（tools/en_version/translate.py 出的；每句的 segments 和中文字幕条数一一对应）
  build/voice/af_heart/nNN.mp3   Kokoro 配的，一句一个（segments 全空的句子不配）
出：index.html、js/timeline.js、js/engine.js 和 swaps 里列的 js（从中文版拷来把中文字换成英文）、audio/、font/kai-subset.woff2；
    其余 js、css、img 等是指向中文版的链接。

排时间：英文一般比中文短。每句录音在标点的停顿处切开，每一块放到中文版同一条字幕出现的时刻，
所以画面的时刻和全长都和中文版一样（n0 n1 s0 s1 照抄中文版；英文实际起止记在 e0 e1）。
没有标点的分段交界不切开，那几条字幕的时刻按字符数估。英文比中文留的时间长时往后顺延并打印提醒。
"""
import json, os, re, subprocess, sys
from pathlib import Path
import numpy as np

SR = 24000
WRAP = 44            # 字幕一行最多多少个英文字符（最多两行）
MAXWAIT = 1.8        # 句子中间为了等画面，最多多停这么久
MINGAP = 0.22
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
ENGINE = [("'暂停' : '播放'", "'Pause' : 'Play'"), ("on ? '退出' : '横屏'", "on ? 'Exit' : 'Landscape'"), ("fsb.textContent = '退出'", "fsb.textContent = 'Exit'")]
CJK = r'[\u4e00-\u9fff]'


def swap(src, dst, name, pairs):
    s = (src / 'js' / name).read_text(encoding='utf-8')
    for a, b in pairs:
        assert s.count(a) == 1, (name, a, s.count(a))
        s = s.replace(a, b)
    code = re.sub(r'/\*.*?\*/', '', s, flags=re.S)
    code = '\n'.join(re.sub(r'(^|\s)//.*$', '', ln) for ln in code.split('\n'))
    left = re.findall(r"'[^'\n]*" + CJK + r"[^'\n]*'|\"[^\"\n]*" + CJK + r"[^\"\n]*\"", code)
    assert not left, (name, '还有没换的中文字', left[:8])
    p = dst / 'js' / name
    if p.is_symlink(): p.unlink()
    p.write_text('/* tools/en_version/build.py 从中文版 ' + name + ' 生成（中文字换成英文），别手改 */\n' + s, encoding='utf-8')


def pcm(path):
    raw = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', str(path), '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768


def quiet(x, thr=0.012, mind=0.09):
    win = int(SR * 0.01); n = len(x) // win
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
    assert len(a) <= WRAP + 5 and len(b) <= WRAP + 5, s
    return a + '\n' + b


def link(dst, rel):
    if dst.is_symlink() or dst.exists():
        if dst.is_symlink(): dst.unlink()
        else: return
    dst.symlink_to(rel)


def main():
    OUT = Path(sys.argv[1]).resolve(); B = OUT / 'build'
    cfg = json.loads((B / 'en.json').read_text(encoding='utf-8'))
    SRC = (OUT / cfg['src']).resolve(); rel = cfg['src']
    for d in ('js', 'audio', 'font'): (OUT / d).mkdir(exist_ok=True)
    en = json.loads((B / 'narration-en.json').read_text(encoding='utf-8'))['lines']
    zs_ = (SRC / 'js/timeline.js').read_text(encoding='utf-8')
    zt = json.loads(zs_[zs_.index('{'):zs_.rindex('}') + 1])
    dur = zt['dur']; assert len(en) == len(zt['shots'])
    track = np.zeros(int(dur * SR) + SR, dtype=np.float32)
    shots, t_free, late, spoken = [], 0.0, [], 0.0
    remap = []                                    # (中文起, 中文止, 英文起, 英文止)：给 marks 换算用
    for i, (ln, zs) in enumerate(zip(en, zt['shots'])):
        segs = ln['segments']; zc = zs['cues']
        assert len(segs) == len(zc), (i + 1, '分段数和中文字幕条数不一样')
        sh = {k: v for k, v in zs.items() if k != 'cues'}
        if not ''.join(segs).strip():             # 这一句英文版不出声、不出字幕（画面照旧）
            sh['cues'] = [{'t0': c['t0'], 't1': c['t0'], 'text': ''} for c in zc]; shots.append(sh); continue
        x = pcm(B / f'voice/af_heart/n{i+1:02d}.mp3')
        q = quiet(x); L = len(x) / SR
        a0 = max(0.0, q[0][1] - 0.03) if q and q[0][0] < 0.02 else 0.0
        a1 = min(L, q[-1][0] + 0.06) if q and q[-1][1] > L - 0.02 else L
        ws = np.cumsum([len(s) for s in segs]); est = [a0 + (a1 - a0) * w / ws[-1] for w in ws[:-1]]
        cuts = []
        for j, e in enumerate(est):
            near = [(a, b) for a, b in q if a > a0 + 0.2 and b < a1 - 0.2 and abs((a + b) / 2 - e) < 0.8]
            hard = segs[j].rstrip()[-1] in ',:;?.!"' and near
            c = min(near, key=lambda ab: abs((ab[0] + ab[1]) / 2 - e)) if hard else None
            if c and cuts and cuts[-1] and c[0] <= cuts[-1][1]: c = None       # 两个交界找到了同一个停顿
            cuts.append(c)
        blocks, start, first = [], a0, 0
        for j, c in enumerate(cuts):
            if c:
                blocks.append((start, c[0] + 0.05, first, j)); start, first = c[1] - 0.04, j + 1
        blocks.append((start, a1, first, len(segs) - 1))
        cues, e0, e1 = [None] * len(segs), None, None
        for (b0, b1, j0, j1) in blocks:
            want = zc[j0]['t0']
            if e0 is None:
                at = max(want, t_free + MINGAP)
                if at - want > 0.4: late.append((i + 1, round(at - want, 2)))
            else:
                at = max(min(max(want, t_free + MINGAP), t_free + MAXWAIT), t_free + MINGAP)
            piece = x[int(b0 * SR):int(b1 * SR)].copy()
            f = int(SR * 0.008); piece[:f] *= np.linspace(0, 1, f); piece[-f:] *= np.linspace(1, 0, f)
            p = int(at * SR); assert p + len(piece) < len(track), (i + 1, '超出全长')
            track[p:p + len(piece)] += piece
            end = at + (b1 - b0); spoken += b1 - b0
            if e0 is None: e0 = at
            e1 = end; t_free = end
            inner = np.cumsum([0] + [len(segs[j]) for j in range(j0, j1 + 1)])
            for k, j in enumerate(range(j0, j1 + 1)):
                cues[j] = [at + (b1 - b0) * inner[k] / inner[-1], at + (b1 - b0) * inner[k + 1] / inner[-1]]
        for j in range(len(segs)):
            zend = zc[j + 1]['t0'] if j + 1 < len(segs) else zs.get('s1', zs['n1'])
            remap.append((zc[j]['t0'], zend, cues[j][0], cues[j][1]))
            if j + 1 < len(segs): cues[j][1] = max(cues[j][1], min(cues[j + 1][0], cues[j][1] + 0.6))
            else: cues[j][1] += 0.5
        sh['e0'], sh['e1'] = round(e0, 2), round(e1, 2)
        sh['cues'] = [{'t0': round(c[0], 2), 't1': round(c[1], 2), 'text': wrap(s)} for c, s in zip(cues, segs)]
        shots.append(sh)
    assert t_free < dur - 0.2, ('最后一句说完已经超出全长', t_free, dur)
    marks = {}
    for k, t in (zt.get('marks') or {}).items():
        hit = [r for r in remap if r[0] <= t < r[1]]
        marks[k] = round(hit[0][2] + (t - hit[0][0]) / (hit[0][1] - hit[0][0]) * (hit[0][3] - hit[0][2]), 2) if hit else t
    raw = B / 'voice/_mix.raw'
    (np.clip(track[:int(dur * SR)], -1, 1) * 32767).astype(np.int16).tofile(raw)
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', str(raw),
                    '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '128k', str(OUT / 'audio' / cfg['audio'])], check=True)
    raw.unlink()
    tl = dict(zt); tl.update({'audio': 'audio/' + cfg['audio'] + '?v=' + str(int(spoken * 100)), 'lang': 'en', 'marks': marks, 'shots': shots})
    tl.pop('audioVoice', None)
    if cfg.get('ambient'):                        # 中文版的环境声（相对中文版目录的 wav）：旁白 + 环境声另出一个文件，默认放它；?amb=0 只放旁白
        mixn = cfg['audio'].replace('.mp3', '-mix.mp3')
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(OUT / 'audio' / cfg['audio']), '-i', str(SRC / cfg['ambient']), '-filter_complex',
                        '[0:a]aresample=44100[v];[1:a]aresample=44100,pan=stereo|c0=c0|c1=c0[am];[v][am]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.95[o]',
                        '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '128k', str(OUT / 'audio' / mixn)], check=True)
        tl['audioVoice'] = tl['audio']; tl['audio'] = 'audio/' + mixn + '?v=' + str(int(spoken * 100))
    if 'marks' not in zt: tl.pop('marks')
    (OUT / 'js/timeline.js').write_text('window.TIMELINE = ' + json.dumps(tl, ensure_ascii=False, indent=1) + ';\n' +
        ('if (/[?&]amb=0/.test(location.search) && window.TIMELINE.audioVoice) window.TIMELINE.audio = window.TIMELINE.audioVoice;\n' if tl.get('audioVoice') else ''), encoding='utf-8')

    # 脚本：换字的生成，别的链接到中文版
    swaps = dict(cfg.get('swaps') or {}); swaps['engine.js'] = ENGINE + swaps.get('engine.js', [])
    for f in sorted(os.listdir(SRC / 'js')):
        if f == 'timeline.js' or not f.endswith('.js'): continue
        if f in swaps: swap(SRC, OUT, f, swaps[f])
        else: link(OUT / 'js' / f, f'../{rel}/js/{f}')
    for d in sorted(os.listdir(SRC)):
        if d in ('js', 'audio', 'font', 'build', '__pycache__') or not (SRC / d).is_dir(): continue
        link(OUT / d, f'{rel}/{d}')

    # 页面：照中文版的结构，把字换成英文
    h = (SRC / 'index.html').read_text(encoding='utf-8')
    h = h.replace('lang="zh-CN"', 'lang="en"')
    h = re.sub(r'<title>.*?</title>', '<title>' + cfg['title'] + '</title>', h, flags=re.S)
    h = re.sub(r'<p id="note">.*?</p>', '<p id="note">' + cfg['note'] + '</p>', h, flags=re.S)
    for a, b in (('aria-label="播放"', 'aria-label="Play"'), ('>播放<', '>Play<'), ('>重播<', '>Replay<'), ('aria-label="进度"', 'aria-label="Progress"'), ('>横屏<', '>Landscape<')):
        assert a in h, a; h = h.replace(a, b)
    assert not re.search(CJK, h), re.findall(CJK + '+', h)
    (OUT / 'index.html').write_text(h, encoding='utf-8')

    from fontTools import subset
    extra = ''.join(ch for f in os.listdir(OUT / 'js') for ch in set((OUT / 'js' / f).read_text(encoding='utf-8')) if ord(ch) > 126 and not re.match(CJK, ch) and ch.isprintable())
    chars = ''.join(sorted(set(''.join(chr(c) for c in range(32, 127)) + h + extra + '·°≈→’‘“”…')))
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']
    f = subset.load_font(str(FONT), opt)
    ss = subset.Subsetter(opt); ss.populate(text=chars); ss.subset(f)
    subset.save_font(f, str(OUT / 'font/kai-subset.woff2'), opt)

    zsp = sum(s.get('s1', s['n1']) - s.get('s0', s['n0']) for s in zt['shots'])
    print(f'{OUT.name}：全长 {dur} 秒（同中文版）；英文说话 {spoken:.0f} 秒，中文约 {zsp:.0f} 秒；marks {marks}')
    if late: print('  英文比中文留的时间长、往后顺延了的句子（句号, 晚了几秒）：', late)
    if '--publish' in sys.argv:
        ep = OUT.parent.parent.name
        dst = Path.home() / 'luciacosmos/static/storybook' / ep / OUT.name
        dst.mkdir(parents=True, exist_ok=True)
        for e in sorted(os.listdir(OUT)):
            if e in ('build', 'README.md', '__pycache__'): continue
            subprocess.run(['cp', '-rfL', str(OUT / e), str(dst) + '/'], check=True)
        print(f'  https://sandbox.luciacosmos.com/static/storybook/{ep}/{OUT.name}/index.html')


if __name__ == '__main__':
    main()
