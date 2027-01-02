#!/usr/bin/env python3
"""《通过星图，重新观看生命》序幕 + 第一幕 至 第八幕：把八段试片接成全片。（从 ../act00-07/build/build.py 加上第八幕改来的）

用法：  ~/.venvs/storybook/bin/python build/build.py      （在 preview/act00-08/ 里跑；--no-audio 不出声音）
先要在 ../act00-01/、../act02/、../act03/、../act04/、../act05/、../act06/、../act07/、../act08/ 里各跑过一次 build（要它们的 js/timeline.js、img/、build/voice/）。
这里不定任何镜头和时刻：字幕、换画、镜头都照那两段，只把第二幕、第三幕的时间整体往后挪。
要改镜头或停顿，去那两段改、跑它们的 build，再回来跑这个。
出：js/timeline.js（合起来的时间表）、js/scenes-a.js、-b.js、-c.js、-d.js、-e.js、-f.js、-g.js（拷来的镜头表）、img/、audio/mix.mp3、audio/voice.mp3、font/。
"""
import importlib.util, json, re, shutil, subprocess, sys, wave
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
P1, P2, P3, P4, P5, P6, P7, P8 = OUT.parent / 'act00-01', OUT.parent / 'act02', OUT.parent / 'act03', OUT.parent / 'act04', OUT.parent / 'act05', OUT.parent / 'act06', OUT.parent / 'act07', OUT.parent / 'act08'
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
OVER = 1.0          # 第二幕开头有 1 秒和第一幕结尾是同一个画面（雾里的楼），叠在一起：第一幕说完到第二幕开口约 7.6 秒


def tl(p):
    s = (p / 'js/timeline.js').read_text(encoding='utf-8')
    return json.loads(s[s.index('{'):s.rindex('};') + 1])


def mod(p):
    sp = importlib.util.spec_from_file_location('amb_' + p.parent.parent.name.replace('-', '_'), p)
    m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m


def rd(p):
    with wave.open(str(p)) as w:
        assert w.getframerate() == 22050 and w.getnchannels() == 1
        return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64) / 32767


def main():
    t1, t2, t3, t4, t5, t6, t7, t8 = tl(P1), tl(P2), tl(P3), tl(P4), tl(P5), tl(P6), tl(P7), tl(P8)
    OFF = round(t1['dur'] - OVER, 2); OFF3 = round(OFF + t2['dur'] - t3['over'], 2); OFF4 = round(OFF3 + t3['dur'] - t4['over'], 2); OFF5 = round(OFF4 + t4['dur'] - t5['over'], 2); OFF6 = round(OFF5 + t5['dur'] - t6['over'], 2); OFF7 = round(OFF6 + t6['dur'] - t7['over'], 2); OFF8 = round(OFF7 + t7['dur'] - t8['over'], 2); dur = round(OFF8 + t8['dur'], 2)   # 第三幕开头和第二幕结尾的空办公室重叠 t3['over'] 秒
    sh = lambda v: round(v + OFF, 2); sh3 = lambda v: round(v + OFF3, 2); sh4 = lambda v: round(v + OFF4, 2); sh5 = lambda v: round(v + OFF5, 2); sh6 = lambda v: round(v + OFF6, 2); sh7 = lambda v: round(v + OFF7, 2); sh8 = lambda v: round(v + OFF8, 2)
    shots2 = [{'n0': sh(s['n0']), 'n1': sh(s['n1']), 's0': sh(s['s0']), 's1': sh(s['s1']),
               'cues': [{'t0': sh(c['t0']), 't1': sh(c['t1']), 'text': c['text']} for c in s['cues']]} for s in t2['shots']]
    shots3 = [{'n0': sh3(s['n0']), 'n1': sh3(s['n1']), 's0': sh3(s['s0']), 's1': sh3(s['s1']),
               'cues': [{'t0': sh3(c['t0']), 't1': sh3(c['t1']), 'text': c['text']} for c in s['cues']]} for s in t3['shots']]
    shots4 = [{'n0': sh4(s['n0']), 'n1': sh4(s['n1']), 's0': sh4(s['s0']), 's1': sh4(s['s1']),
               'cues': [{'t0': sh4(c['t0']), 't1': sh4(c['t1']), 'text': c['text']} for c in s['cues']]} for s in t4['shots']]
    assert not (set(t1['marks']) | set(t2['marks']) | set(t3['marks'])) & set(t4['marks'])
    shots5 = [{'n0': sh5(s['n0']), 'n1': sh5(s['n1']), 's0': sh5(s['s0']), 's1': sh5(s['s1']),
               'cues': [{'t0': sh5(c['t0']), 't1': sh5(c['t1']), 'text': c['text']} for c in s['cues']]} for s in t5['shots']]
    assert not (set(t1['marks']) | set(t2['marks']) | set(t3['marks']) | set(t4['marks'])) & set(t5['marks'])
    shots6 = [{'n0': sh6(s['n0']), 'n1': sh6(s['n1']), 's0': sh6(s['s0']), 's1': sh6(s['s1']),
               'cues': [{'t0': sh6(c['t0']), 't1': sh6(c['t1']), 'text': c['text']} for c in s['cues']]} for s in t6['shots']]
    assert not (set(t1['marks']) | set(t2['marks']) | set(t3['marks']) | set(t4['marks']) | set(t5['marks'])) & set(t6['marks'])
    shots7 = [{'n0': sh7(s['n0']), 'n1': sh7(s['n1']), 's0': sh7(s['s0']), 's1': sh7(s['s1']),
               'cues': [{'t0': sh7(c['t0']), 't1': sh7(c['t1']), 'text': c['text']} for c in s['cues']]} for s in t7['shots']]
    assert not (set(t1['marks']) | set(t2['marks']) | set(t3['marks']) | set(t4['marks']) | set(t5['marks']) | set(t6['marks'])) & set(t7['marks'])
    shots8 = [{'n0': sh8(s['n0']), 'n1': sh8(s['n1']), 's0': sh8(s['s0']), 's1': sh8(s['s1']),
               'cues': [{'t0': sh8(c['t0']), 't1': sh8(c['t1']), 'text': c['text']} for c in s['cues']]} for s in t8['shots']]
    assert not (set(t1['marks']) | set(t2['marks']) | set(t3['marks']) | set(t4['marks']) | set(t5['marks']) | set(t6['marks']) | set(t7['marks'])) & set(t8['marks'])
    assert not set(t1['marks']) & set(t2['marks']) and not (set(t1['marks']) | set(t2['marks'])) & set(t3['marks'])
    marks = dict(t1['marks']); marks.update({k: sh(v) for k, v in t2['marks'].items()}); marks.update({k: sh3(v) for k, v in t3['marks'].items()}); marks.update({k: sh4(v) for k, v in t4['marks'].items()}); marks.update({k: sh5(v) for k, v in t5['marks'].items()}); marks.update({k: sh6(v) for k, v in t6['marks'].items()}); marks.update({k: sh7(v) for k, v in t7['marks'].items()}); marks.update({k: sh8(v) for k, v in t8['marks'].items()})
    shots = t1['shots'] + shots2 + shots3 + shots4 + shots5 + shots6 + shots7 + shots8
    ver = str(int(dur * 100))
    allt = {'dur': dur, 'tail': t8['tail'], 'off8': OFF8, 'act8': shots8[0]['n0'], 'off7': OFF7, 'act7': shots7[0]['n0'], 'off': OFF, 'off3': OFF3, 'off4': OFF4, 'off5': OFF5, 'off6': OFF6, 'act5': shots5[0]['n0'], 'act6': shots6[0]['n0'], 'act3': shots3[0]['n0'], 'act4': shots4[0]['n0'], 'audio': 'audio/mix.mp3?v=' + ver, 'audioVoice': 'audio/voice.mp3?v=' + ver, 'provisional': False,
            'act1': t1['act1'], 'act2': shots2[0]['n0'], 'marks': marks, 'shots': shots}
    (OUT / 'js').mkdir(exist_ok=True)
    (OUT / 'js/timeline.js').write_text('/* build/build.py 生成，别手改 */\nwindow.TL_PARTS = ' + json.dumps([t1, t2, t3, t4, t5, t6, t7, t8], ensure_ascii=False) +
                                        ';\nwindow.TL_ALL = ' + json.dumps(allt, ensure_ascii=False, indent=1) +
                                        ';\nif (/[?&]amb=0/.test(location.search)) window.TL_ALL.audio = window.TL_ALL.audioVoice;\nwindow.TIMELINE = window.TL_ALL;\n', encoding='utf-8')
    # 镜头表：原样拷来，前后各加一行（让它读自己那一段的时间表，再把画法登记出来）
    for k, (p, nm) in enumerate(((P1, 'scenes-a.js'), (P2, 'scenes-b.js'), (P3, 'scenes-c.js'), (P4, 'scenes-d.js'), (P5, 'scenes-e.js'), (P6, 'scenes-f.js'), (P7, 'scenes-g.js'), (P8, 'scenes-h.js'))):
        src = (p / 'js/scenes.js').read_text(encoding='utf-8')
        (OUT / 'js' / nm).write_text(f'/* build 从 ../{p.name}/js/scenes.js 拷来的，别改这里 */\nwindow.TIMELINE = window.TL_PARTS[{k}];\n' + src +
                                     '\n(window.SB_PARTS = window.SB_PARTS || []).push({ build: window.SB.build, render: window.SB.render });\n', encoding='utf-8')
    for f in ('js/engine.js', 'js/boot.js', 'js/data.js', 'css/player.css'):
        (OUT / f).parent.mkdir(exist_ok=True); shutil.copyfile(P1 / f, OUT / f)
    (OUT / 'img').mkdir(exist_ok=True)
    for p in (P1, P2, P3, P4, P5, P6, P7, P8):
        for f in sorted(list((p / 'img').glob('*.jpg')) + list((p / 'img').glob('*.png'))):
            d = OUT / 'img' / f.name
            if d.exists() and p is not P1: assert d.read_bytes() == f.read_bytes(), f'两段里的 {f.name} 不一样'
            shutil.copyfile(f, d)

    if '--no-audio' not in sys.argv:
        (OUT / 'audio').mkdir(exist_ok=True)
        v1 = [(q['s0'], q['s1']) for q in t1['shots']]; v2 = [(q['s0'], q['s1']) for q in t2['shots']]; v3 = [(q['s0'], q['s1']) for q in t3['shots']]; v4 = [(q['s0'], q['s1']) for q in t4['shots']]; v5 = [(q['s0'], q['s1']) for q in t5['shots']]; v6 = [(q['s0'], q['s1']) for q in t6['shots']]; v7 = [(q['s0'], q['s1']) for q in t7['shots']]; v8 = [(q['s0'], q['s1']) for q in t8['shots']]
        # 环境声：第一幕那段多做 9 秒（雾里的车流和低音带进第二幕开头，慢慢收掉），第二幕那段去掉自己开头的低音和车流
        EXT = 9.0
        mod(P1 / 'build/ambient.py').make(t1['dur'] + EXT, t1['marks'], v1 + [(a + OFF, b + OFF) for a, b in v2[:2]], HERE / 'amb1.wav')
        mod(P2 / 'build/ambient.py').make(t2['dur'], t2['marks'], v2, HERE / 'amb2.wav', joined=True)
        SR = 22050; a1, a2 = rd(HERE / 'amb1.wav'), rd(HERE / 'amb2.wav'); n = int(dur * SR); T = np.arange(n) / SR
        x = np.zeros(n); m = min(n, len(a1)); tw = t1['marks']['tower']                       # 多做的这几秒让低音比原来长、也更响：从「雾里的楼」起压到四成半，再在第二幕开头收掉
        x[:m] = a1[:m] * (1 - 0.55 * np.clip((T[:m] - tw) / 3.0, 0, 1)) * np.clip((OFF + OVER + EXT - 0.5 - T[:m]) / (EXT - 1.5), 0, 1)
        i = int(OFF * SR); m = min(n - i, len(a2)); x[i:i + m] += a2[:m]
        # 第三幕：和第二幕结尾重叠的那几秒里，前面的收掉、后面的进来
        EXT3 = 5.0                                                                                # 第三幕那段多做 5 秒：傍晚的低音和风带进第四幕开头，再慢慢收掉
        d34 = OFF4 - OFF3
        mod(P3 / 'build/ambient.py').make(t3['dur'] + EXT3, t3['marks'], v3 + [(a + d34, b + d34) for a, b in v4[:1]], HERE / 'amb3.wav', joined=True); a3 = rd(HERE / 'amb3.wav')
        a3 *= np.clip((t3['dur'] + EXT3 - 0.3 - np.arange(len(a3)) / SR) / (EXT3 - 1.0), 0, 1)
        a3 *= 1 - 0.45 * np.clip((np.arange(len(a3)) / SR - (t3['dur'] - 6.0)) / 3.0, 0, 1)        # 多做的几秒让结尾的低音变响，压到五成半
        x *= np.clip((OFF3 + t3['over'] - T) / (t3['over'] - 0.5), 0, 1)
        i = int(OFF3 * SR); m = min(n - i, len(a3)); x[i:i + m] += a3[:m]
        EXT4 = 5.0                                                                                # 第四幕那段多做 5 秒：上班路的鸟、树叶和暖音带进第五幕开头，再慢慢收掉
        d45 = OFF5 - OFF4
        mod(P4 / 'build/ambient.py').make(t4['dur'] + EXT4, t4['marks'], v4 + [(a + d45, b + d45) for a, b in v5[:1]], HERE / 'amb4.wav', joined=True); a4 = rd(HERE / 'amb4.wav')
        a4 *= np.clip((t4['dur'] + EXT4 - 0.3 - np.arange(len(a4)) / SR) / (EXT4 - 1.0), 0, 1)
        a4 *= 1 - 0.45 * np.clip((np.arange(len(a4)) / SR - (t4['dur'] - 6.0)) / 3.0, 0, 1)
        i = int(OFF4 * SR); m = min(n - i, len(a4)); x[i:i + m] += a4[:m]
        EXT5 = 5.0                                                                                # 第五幕那段多做 5 秒：纸面上的长音带进第六幕开头，再慢慢收掉
        d56 = OFF6 - OFF5
        mod(P5 / 'build/ambient.py').make(t5['dur'] + EXT5, t5['marks'], v5 + [(a + d56, b + d56) for a, b in v6[:1]], HERE / 'amb5.wav', joined=True); a5 = rd(HERE / 'amb5.wav')
        a5 *= np.clip((t5['dur'] + EXT5 - 0.3 - np.arange(len(a5)) / SR) / (EXT5 - 1.0), 0, 1)
        a5 *= 1 - 0.45 * np.clip((np.arange(len(a5)) / SR - (t5['dur'] - 6.0)) / 3.0, 0, 1)
        i = int(OFF5 * SR); m = min(n - i, len(a5)); x[i:i + m] += a5[:m]
        EXT6 = 5.0                                                                                # 第六幕那段多做 5 秒：纸面上的两个长音带进第七幕开头，再慢慢收掉
        d67 = OFF7 - OFF6
        mod(P6 / 'build/ambient.py').make(t6['dur'] + EXT6, t6['marks'], v6 + [(a + d67, b + d67) for a, b in v7[:1]], HERE / 'amb6.wav', joined=True); a6 = rd(HERE / 'amb6.wav')
        a6 *= np.clip((t6['dur'] + EXT6 - 0.3 - np.arange(len(a6)) / SR) / (EXT6 - 1.0), 0, 1)
        a6 *= 1 - 0.45 * np.clip((np.arange(len(a6)) / SR - (t6['dur'] - 6.0)) / 3.0, 0, 1)
        i = int(OFF6 * SR); m = min(n - i, len(a6)); x[i:i + m] += a6[:m]
        EXT7 = 5.0                                                                                # 第七幕那段多做 5 秒：夜窗底下的长音带进第八幕开头，圆收拢时慢慢收掉
        d78 = OFF8 - OFF7
        mod(P7 / 'build/ambient.py').make(t7['dur'] + EXT7, t7['marks'], v7 + [(a + d78, b + d78) for a, b in v8[:1]], HERE / 'amb7.wav', joined=True); a7 = rd(HERE / 'amb7.wav')
        a7 *= np.clip((t7['dur'] + EXT7 - 0.3 - np.arange(len(a7)) / SR) / (EXT7 - 1.0), 0, 1)
        a7 *= 1 - 0.45 * np.clip((np.arange(len(a7)) / SR - (t7['dur'] - 6.0)) / 3.0, 0, 1)
        i = int(OFF7 * SR); m = min(n - i, len(a7)); x[i:i + m] += a7[:m]
        mod(P8 / 'build/ambient.py').make(t8['dur'], t8['marks'], v8, HERE / 'amb8.wav', joined=True); a8 = rd(HERE / 'amb8.wav')
        i = int(OFF8 * SR); m = min(n - i, len(a8)); x[i:i + m] += a8[:m]
        with wave.open(str(HERE / 'ambient.wav'), 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -0.5, 0.5) * 32767).astype(np.int16).tobytes())
        wavs = [P1 / 'build/voice' / f'n{i+1:02d}.wav' for i in range(len(t1['shots']))] + [P2 / 'build/voice' / f'n{i+1:02d}.wav' for i in range(len(t2['shots']))] + [P3 / 'build/voice' / f'n{i+1:02d}.wav' for i in range(len(t3['shots']))] + [P4 / 'build/voice' / f'n{i+1:02d}.wav' for i in range(len(t4['shots']))] + [P5 / 'build/voice' / f'n{i+1:02d}.wav' for i in range(len(t5['shots']))] + [P6 / 'build/voice' / f'n{i+1:02d}.wav' for i in range(len(t6['shots']))] + [P7 / 'build/voice' / f'n{i+1:02d}.wav' for i in range(len(t7['shots']))] + [P8 / 'build/voice' / f'n{i+1:02d}.wav' for i in range(len(t8['shots']))]
        assert all(f.exists() for f in wavs), '先在 ../act00-01/ 到 ../act08/ 里各跑一次 build'
        base = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-t', str(dur), '-i', 'anullsrc=r=44100:cl=stereo']
        flt, mix, N = [], '[0:a]', len(wavs)
        for i, f in enumerate(wavs):
            base += ['-i', str(f)]
            flt.append(f'[{i+1}:a]aresample=44100,adelay={int(shots[i]["n0"]*1000)}:all=1[a{i}]'); mix += f'[a{i}]'
        v = ';'.join(flt + [f'{mix}amix=inputs={N+1}:normalize=0:duration=first[v]'])
        enc = ['-c:a', 'libmp3lame', '-b:a', '128k']
        subprocess.run(base + ['-filter_complex', v + ';[v]alimiter=limit=0.95[o]', '-map', '[o]'] + enc + [str(OUT / 'audio/voice.mp3')], check=True)
        subprocess.run(base + ['-i', str(HERE / 'ambient.wav'), '-filter_complex',
                               v + f';[{N+1}:a]aresample=44100,pan=stereo|c0=c0|c1=c0[am];[v][am]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.95[o]',
                               '-map', '[o]'] + enc + [str(OUT / 'audio/mix.mp3')], check=True)

    from fontTools import subset
    page = re.sub(r'<[^>]+>', '', (OUT / 'index.html').read_text(encoding='utf-8'))
    chars = ''.join(sorted(set(''.join(c['text'] for s in shots for c in s['cues']) + page + '播放暂停重播横屏退出进度 ,.?!，。？、：；“”「」《》/0123456789')))
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']
    f = subset.load_font(str(FONT), opt)
    ss = subset.Subsetter(opt); ss.populate(text=chars); ss.subset(f)
    (OUT / 'font').mkdir(exist_ok=True); subset.save_font(f, str(OUT / 'font/kai-subset.woff2'), opt)
    print('总长', dur, '秒 =', f'{int(dur)//60}:{int(dur)%60:02d}', '；第八幕接在', OFF8, '，旁白从', allt['act8'], '；第七幕最后一句说完', shots7[-1]['s1'], '，接在', OFF7)


if __name__ == '__main__':
    main()
