#!/usr/bin/env python3
"""第二集第六幕 · 我们生活在怎样的经验世界之中？：整幕试片的素材、时间表和环境声。

用法：  ~/.venvs/storybook/bin/python build/build.py          （在 preview/act06/ 里跑）
        ~/.venvs/storybook/bin/python build/build.py --times  （只算时间表，打印每条字幕的时刻）

旁白：to-seat/tts/2026-12-29-storybook-ep02-act06/n01–n31.wav（家里 Qwen3-TTS）。五句换用重配的：
  第 1、2 句用 narration/fix1/；第 5、28 句用 narration/fix2/（「地」读音纠正）；第 3 句用 narration/fix5/（同上）。
出：audio/act06.mp3（旁白 + 环境声）、audio/act06-voice.mp3（只有旁白，网址加 ?amb=0 用它）、js/timeline.js、js/data.js、img/*、font/kai-subset.woff2。
画图素材在 build/art.py（原画转成网页用的图、分层、修补）。
"""
import json, re, shutil, subprocess, sys, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
EP = OUT.parent.parent
ROOT = EP.parent.parent
sys.path.insert(0, str(ROOT / 'tools')); sys.path.insert(0, str(HERE))
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
TTS = Path('/srv/lucia-exchange/to-seat/tts/2026-12-29-storybook-ep02-act06')
N = 31
FIX = {1: 'fix1', 2: 'fix1', 3: 'fix5', 5: 'fix2', 15: 'fix6', 28: 'fix2'}

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿第六幕一字不差。每行含标点最多 16 字、最多两行。
CUES = [
    "从唯识学的角度来看，|每一个众生都生活在|由自身的业力、|习气以及诸多因缘|共同显现的境界之中。",
    "我们可以将之称为|「业力境界」。",
    "这里所说的业力，|可以先简单地理解为，|众生过去的身、语、意等活动|所留下的、|能够影响未来经验的/潜在力量。",
    "我们过去的所思、所言、所行，|虽然已经成为过去，|却依然可能在种种因缘的/作用下，|影响着我们当下的身心状态，|以及未来所经历的种种境遇。",
    "生命经验就这样|不断地延续与展开。",
    "那么，|唯识学所说的这个境界，|究竟包括些什么呢？",
    "《成唯识论》中|有这样一段话：",
    "阿赖耶识因缘力故/自体生时，|内变为种及有根身，|外变为器。",
    "这里的「有根身」，|指的是我们具有感知能力的/身体。|「器」，|指的是器世间，|也就是众生所依存的/环境世界。",
    "换句话说，|在唯识学的理论中，|心识所变现的境界，|既包括我们通常所说的/内在世界，|也包括我们所经验的/外在世界。",
    "我们的思想、情感、欲望、|认知与习性，|我们的身体，|以及我们所经验的|人、事、物与环境，|都包含在这个经验世界之中。",
    "当然，|每一个众生都有/各自相续的心识，|也都在彼此影响之中。",
    "唯识学还通过/共业与别业等概念，|解释不同的众生|为什么既能生活在/一个共同的世界之中，|又各自经历着/不同的生命境遇。",
    "因此，|这里的心识显现，|并不意味着外在世界|是由个人的主观意愿/所创造的，|也不意味着所有遭遇|都由个人过去的业力/所决定。",
    "当我们最初接触佛学中|有关业力与习气的教导时，|或许很容易联想到，|一个人的本命星图，|反映了他过去所积累的/业力与习性。",
    "然而，|如果我们依然习惯于|将心识安置在/一个人的内在世界之中，|那么，|我们对于业力的理解，|可能仍然受到了/原有世界观的影响。",
    "仿佛每一个人|都带着自己的业力与习性，|走进了一个早已存在于/自己之外的世界。",
    "而唯识学却让我们/有机会重新思考，|这个我们所经验的世界，|与我们的心识之间，|究竟有着怎样的关系。",
    "原来，|当我们谈论心识的时候，|我们所需要观察的，|可以是如此广阔的/一个世界。",
    "能经验的主体|与所经验的对象，|虽然在功能上可以加以区分，|却可以放在/同一个心识过程中|加以考察。",
    "现在，|让我们回想一下，|那个曾经站在苹果树下，|观察着一颗苹果|从树上落下的人。",
    "我们可以研究苹果，|也可以研究那个/正在观察苹果的人。",
    "而现在，|我们还可以将目光转向|这一整个正在发生的经验。",
    "一棵树，|一颗正在落下的苹果，|一个仰起头来的人，|以及在他的心中|悄然生起的那个疑问。",
    "当我们将这一切/放在一起观察的时候，|我们对于心灵与世界的理解，|是否也会随之发生变化呢？",
    "还记得上一集中，|那颗小小的苹果种子吗？",
    "我们曾经说过，|一棵苹果树最终会长成/怎样的模样，|既与种子自身所携带的/生命潜能有关，|也与它所生长的土壤、|所获得的阳光与雨水，|以及它所经历的种种因缘/有关。",
    "在这个比喻之中，|我们很自然地|将种子与它所生长的环境|区分开来。",
    "那么，|当我们试图用一张星图|去理解一个人的生命时，|又应该如何理解这张星图|与他的生命环境之间的关系呢？",
    "一张星图所象征的，|究竟只是那颗种子，|还是也包含了它生命中的|阳光、雨水与土壤？",
    "让我们在下一集中，|继续探索这个问题。",
]
CUTS = [[None] * (c.count('|')) for c in CUES]      # 句中切点离停顿远的，在这里手写（秒，从这一句录音开头算）
# 在录音自己的停顿处加静音：{句: {第几个切点（从 0 数）: 加几秒}}。录音不变速。
STRETCH = {
    1: {0: 0.8, 2: 0.8},     # 「来看，」之后：长椅；「业力、」之后：花丛
    3: {1: 0.5, 3: 0.5},     # 三只手、会议桌：快速回想
    4: {1: 1.0},             # 「成为过去，」之后：果园
    9: {0: 0.8, 1: 2.2, 2: 0.6},   # 「有根身」之后落叶；「身体。」之后水滴在无声里落下，触掌时说「器」
    11: {2: 1.2},            # 「我们的身体，」之后：肩臂和门把
    20: {1: 0.6},            # 「对象，」之后
    22: {0: 0.8},            # 「研究苹果，」之后
    27: {3: 0.6, 4: 0.6},    # 土壤、阳光与雨水
}
LEAD = 2.5                       # 开头：接第五幕末帧（河景整幅，不暗场）
GAP = 0.3
GAPS = {                         # 第 k 句之前留多久
    2: 1.7, 3: 3.2, 4: 1.8, 5: 2.0, 6: 3.0, 7: 1.2, 8: 1.0, 9: 2.6, 10: 2.4, 11: 2.6,
    12: 3.2, 13: 1.8, 14: 2.3, 15: 3.6, 16: 1.6, 17: 2.0, 18: 2.0, 19: 2.2,
    20: 3.6, 21: 2.6, 22: 2.4, 23: 1.6, 24: 1.8, 25: 1.6,
    26: 3.6, 27: 1.6, 28: 1.8, 29: 2.6, 30: 2.2, 31: 2.8,
}
TAIL = 41.0                      # 最后一句说完：续落、捡起、天地之间、收暗、字卡（无旁白）
PREV_CUT = 2.0                   # 整集里第五幕尾巴裁掉的秒数（episode/build/build.py 的 CUT 要一样）


def silences(p, noise=-34, d=0.10):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(p), '-af', f'silencedetect=noise={noise}dB:d={d}', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return st, en


def prep_voice():
    v0 = HERE / 'voice0'; v0.mkdir(exist_ok=True)
    for i in range(1, N + 1):
        src = TTS / f'n{i:02d}.wav'
        if i in FIX:
            f = EP / f'narration/{FIX[i]}/act06-n{i:02d}.wav'
            if f.exists(): src = f
            else: print(f'！第 {i} 句的重配录音还没到（{f}），先用原录音')
        assert src.exists(), src
        shutil.copyfile(src, v0 / f'n{i:02d}.wav')


def timing():
    import script_stats as S
    lines = S.acts('ep02')[5][1]
    assert len(lines) == N == len(CUES), len(lines)
    nar = json.loads((EP / 'narration/act06.json').read_text(encoding='utf-8'))
    for i, (l, c) in enumerate(zip(lines, CUES)):
        assert c.replace('|', '').replace('/', '') == l == nar[i]['subtitle'], f'第 {i+1} 句字幕和文稿不一致'
        for part in c.split('|'):
            rows = part.split('/')
            assert len(rows) <= 2 and all(sum(0.5 if ord(ch) < 128 else 1 for ch in r) <= 16 for r in rows), part
    prep_voice()
    (HERE / 'voice').mkdir(exist_ok=True)
    shots, t, report = [], LEAD, []
    for i in range(N):
        p = HERE / 'voice0' / f'n{i+1:02d}.wav'
        with wave.open(str(p)) as w:
            d = w.getnframes() / w.getframerate()
        st, en = silences(p)
        en = en + [d] * (len(st) - len(en))
        lead = max(0.0, en[0] - 0.15) if st and st[0] < 0.05 else 0.0
        tail = st[-1] + 0.3 if st and st[-1] > d - 0.9 else d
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
        st_ = STRETCH.get(i + 1, {})
        with wave.open(str(p)) as w:
            par = w.getparams(); raw = w.readframes(w.getnframes())
        fb, pieces, last, acc, nc = par.sampwidth * par.nchannels, [], 0, 0.0, []
        for k, c in enumerate(cuts):
            if k in st_:
                pos = int(c * par.framerate) * fb
                pieces += [raw[last:pos], b'\0' * (int(st_[k] * par.framerate) * fb)]; last = pos
                acc += st_[k]; nc.append(round(c + acc - 0.1, 2))
            else: nc.append(round(c + acc, 2))
        pieces.append(raw[last:])
        with wave.open(str(HERE / 'voice' / f'n{i+1:02d}.wav'), 'wb') as w:
            w.setparams(par); w.writeframes(b''.join(pieces))
        cuts = nc; d += acc; tail += acc
        if i: t += GAPS.get(i + 1, GAP)
        n0 = t; t += d
        edges = [lead] + cuts + [min(d + 0.2, tail + 0.25)]
        assert len(edges) == len(parts) + 1 and edges == sorted(edges), (i + 1, edges)
        cues = [{'t0': round(n0 + edges[k], 2), 't1': round(n0 + edges[k + 1], 2), 'text': parts[k].replace('/', '\n')} for k in range(len(parts))]
        shots.append({'n0': round(n0, 2), 'n1': round(n0 + d, 2), 's0': round(n0 + lead + 0.15, 2), 's1': round(n0 + min(d, tail - 0.3), 2), 'cues': cues,
                      'gap': st_})
    dur = round(t + TAIL, 2)
    return lines, shots, dur, report


def marks(shots, dur):
    """换画的时刻：画面（js/scenes.js）和环境声用同一份。"""
    L = lambda k: shots[k - 1]
    C = lambda k, j: shots[k - 1]['cues'][j]['t0']
    E = L(31)['s1']                                   # 最后一句说完
    M = {
        # 一｜一条河流，许多个世界
        't02': C(1, 1) - 0.5, 't03': C(1, 3) - 0.6, 't04': C(1, 4) + 0.3, 't05': L(2)['s0'] + 0.1,
        # 二｜已经过去的，如何延续至今
        't06a': L(3)['s0'] - 1.0, 't06b': C(3, 1) + 0.1, 't06c': C(3, 2) - 0.1, 't07a': C(3, 3) + 0.2, 't07b': C(3, 4) - 0.1, 't07c': L(3)['s1'] - 1.5,
        't08a': L(4)['s0'] - 0.9, 't08b': C(4, 1) + 1.2, 't09a': C(4, 2) + 0.9, 't09b': C(4, 4) - 0.2,
        't10': L(5)['s0'] - 1.6,
        # 三｜身体与我们所生活的世界
        't11': L(6)['s0'] - 1.4, 'title': L(7)['s0'] - 0.1, 'sutra': L(8)['s0'] - 0.5, 'mk1': C(8, 1) + 0.9, 'mk2': C(8, 1) + 2.0, 'mk3': C(8, 2) + 1.0,
        't14a': L(9)['s0'] - 1.2, 't14b': C(9, 1) - 0.7, 't15': C(9, 2) - 2.0, 'drop': C(9, 2) + 0.05, 't16': C(9, 3) + 0.1,
        't17': L(10)['s0'] - 1.0, 'inner': C(10, 3), 'outer': C(10, 4),
        't18a': L(11)['s0'] - 1.1, 't18b': C(11, 2) - 0.1, 't18c': C(11, 3) - 0.1, 't18d': C(11, 4) + 1.0,
        # 四｜一场雨中的人间
        't19': L(12)['s0'] - 1.5, 't20': C(12, 2) - 0.2, 't21': L(12)['s1'] + 1.3, 't22': C(13, 2) - 0.2, 't23': C(13, 3) + 1.4,
        't24': C(14, 2) - 1.2, 'help1': C(14, 2) + 0.4, 'help2': C(14, 4) - 0.2, 'help3': C(14, 5) + 0.3,
        # 五｜一个人背着他的世界
        't25': L(15)['s0'] - 1.8, 'chart': C(15, 2) + 0.4, 'sq': C(15, 3) + 0.3, 't26': C(15, 4) + 0.5, 'pull5': L(16)['s0'] - 0.4, 'glass': C(16, 2) + 1.2,
        'pull6': L(17)['s0'] - 0.9, 't29a': L(18)['s0'] - 0.5, 't29b': C(18, 2) + 0.2, 't30': L(19)['s0'] - 0.9,
        # 六｜一整个正在发生的经验
        't31a': L(20)['s0'] - 1.2, 't31b': C(20, 1) - 0.1, 't31c': C(20, 2) - 0.2,
        't32a': L(21)['s0'] - 1.2, 't32b': C(21, 2) - 0.2, 'wind': C(21, 3) - 0.6, 'dropA': C(21, 4) + 0.75,
        't34': C(22, 1) - 0.1, 't35': L(23)['s0'] - 0.8, 't37': L(25)['s0'] - 0.4,
        # 七｜星图里，只有那颗种子吗？
        't38': L(26)['s0'] - 1.3, 't39a': L(27)['s0'] + 1.0, 't39b': C(27, 3) - 0.2, 't39c': C(27, 4) - 0.1, 't39d': C(27, 5) - 0.1,
        't40': L(28)['s0'] - 0.9, 'far40': C(28, 2) + 0.4,
        't41': L(29)['s0'] - 1.3, 'chart2': C(29, 1) - 0.2, 'seed': C(29, 3), 'pull7': C(30, 2) - 0.2,
        # 八｜天刚黑，苹果树下（无旁白）
        't43': E + 2.2, 'resume': E + 5.6, 'landed': E + 5.6 + 0.51, 't44a': E + 9.8, 't44b': E + 13.0, 't44c': E + 16.0, 't45': E + 19.2,
        'pull8': E + 20.4, 'stars': E + 24.5, 'lines': E + 28.0, 'dark': E + 34.6, 'card': E + 35.6,
    }
    M = {k: round(v, 2) for k, v in M.items()}
    order = ['t02', 't03', 't04', 't05', 't06a', 't06b', 't06c', 't07a', 't07b', 't07c', 't08a', 't08b', 't09a', 't09b', 't10', 't11', 'sutra', 't14a', 't14b', 't15', 't16', 't17',
             't18a', 't18b', 't18c', 't18d', 't19', 't20', 't21', 't22', 't23', 't24', 't25', 't26', 'pull6', 't29a', 't29b', 't30', 't31a', 't31b', 't31c', 't32a', 't32b',
             't34', 't35', 't38', 't39a', 't39b', 't39c', 't39d', 't40', 't41', 't43', 't44a', 't44b', 't44c', 't45']
    seq = [0.0] + [M[k] for k in order] + [dur]
    assert seq == sorted(seq), [(k, M[k]) for k in order]
    return M, order


def main():
    lines, shots, dur, report = timing()
    M, order = marks(shots, dur)
    if '--times' in sys.argv:
        for i, s in enumerate(shots):
            print(f'第 {i+1:02d} 句 {s["n0"]:7.2f}–{s["n1"]:7.2f}  ' + '  '.join(f'[{j}]{c["t0"]:.2f} {c["text"][:5]}' for j, c in enumerate(s['cues'])))
    (OUT / 'audio').mkdir(exist_ok=True)
    voice = [(q['s0'], q['s1']) for q in shots]
    base = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-t', str(dur), '-i', 'anullsrc=r=44100:cl=stereo']
    flt, mix = [], '[0:a]'
    for i in range(N):
        base += ['-i', str(HERE / 'voice' / f'n{i+1:02d}.wav')]
        flt.append(f'[{i+1}:a]aresample=44100,adelay={int(shots[i]["n0"]*1000)}:all=1[a{i}]'); mix += f'[a{i}]'
    v = ';'.join(flt + [f'{mix}amix=inputs={N+1}:normalize=0:duration=first[v]'])
    rms = 0
    if '--no-audio' not in sys.argv:
        subprocess.run(base + ['-filter_complex', v + ';[v]alimiter=limit=0.95[o]', '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '128k', str(OUT / 'audio/act06-voice.mp3')], check=True)
        import ambient
        rms = ambient.make(dur, M, voice, HERE / 'ambient.wav')
        subprocess.run(base + ['-i', str(HERE / 'ambient.wav'), '-filter_complex',
                               v + f';[{N+1}:a]aresample=44100,pan=stereo|c0=c0|c1=c0[am];[v][am]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.95[o]',
                               '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '128k', str(OUT / 'audio/act06.mp3')], check=True)
    ver = str(int(dur * 100))
    tl = {'dur': dur, 'tail': TAIL, 'audio': 'audio/act06.mp3?v=' + ver, 'audioVoice': 'audio/act06-voice.mp3?v=' + ver, 'provisional': False, 'marks': M, 'shots': shots}
    (OUT / 'js/timeline.js').write_text('/* build/build.py 生成，别手改 */\nwindow.TIMELINE = ' + json.dumps(tl, ensure_ascii=False, indent=1) +
                                        ';\nif (/[?&]amb=0/.test(location.search)) window.TIMELINE.audio = window.TIMELINE.audioVoice;\n', encoding='utf-8')
    if '--no-art' not in sys.argv:
        import art
        art.make(OUT, EP, ROOT)

    from fontTools import subset
    page = re.sub(r'<[^>]+>', '', (OUT / 'index.html').read_text(encoding='utf-8'))
    chars = ''.join(sorted(set(''.join(lines) + page + '成唯识论卷第二下集：星图中的内在世界与外在世界火星土星四分相种有根身器播放暂停重播横屏退出进度 ,.?!，。？、：；“”「」《》/0123456789:°≈→·\'')))
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']
    f = subset.load_font(str(FONT), opt)
    ss = subset.Subsetter(opt); ss.populate(text=chars); ss.subset(f)
    (OUT / 'font').mkdir(exist_ok=True)
    subset.save_font(f, str(OUT / 'font/kai-subset.woff2'), opt)
    print('总长', dur, '秒 =', f'{int(dur)//60}:{int(dur)%60:02d}', '；环境声均方根', round(rms, 4))
    if '--times' in sys.argv: print('\n'.join(report))
    prev = 0.0
    for k in order + ['end']:
        tt = M.get(k, dur); print(f'  {k:6s} {tt:7.2f}  （上一个画面 {tt - prev:5.2f} 秒）'); prev = tt


if __name__ == '__main__':
    main()
