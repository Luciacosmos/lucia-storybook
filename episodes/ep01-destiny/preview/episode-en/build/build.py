#!/usr/bin/env python3
"""英文版整集（episode/build/build.py 的副本，只换了各幕目录、标题和音轨名；各幕时长和中文版一样，所以裁剪和取景对位的数字照抄）。
第一集整集：把七幕的试片按顺序接成一集。
不拷贝、不改任何一幕：每一幕仍然用它自己目录里的画面程序，这里只生成
  js/acts.js        —— 各幕的目录、标题、时长、要加载的脚本（从各幕 index.html 读出来）
  audio/ep01-en.mp3    —— 七幕配音按各幕时间表的时长接成一条（每幕先裁/补到时间表的时长，保证对得上）
换某一幕用哪个版本：改下面 ACTS 里的目录名，重跑本脚本，再跑 publish.sh。"""
import json, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); EP = os.path.dirname(HERE); PV = os.path.dirname(EP)
ACTS = [
    ('act01-v2-ending-en',        'Act 1', 'Can Destiny Really Be Calculated?'),
    ('act02-red-shawl-clock-en',  'Act 2', 'Newtonian Mechanics: Is the Universe a Precise Machine?'),
    ('act03-red-shawl-en',        'Act 3', 'Quantum Mechanics: Does God Play Dice?'),
    ('act04-red-shawl-voiced-en', 'Act 4', 'Chaos Theory: Why Is a Lawful World Still Hard to Predict?'),
    ('act05-red-shawl-v2-en',     'Act 5', 'God Plays with Loaded Dice'),
    ('act06-red-shawl-en',        'Act 6', 'The Destiny of an Apple Seed'),
    ('act07-red-shawl-en',        'Act 7', 'How Should We Understand Destiny?'),
]
# 整集里从某一幕的尾巴裁掉几秒（旁白说完后的停顿）；各幕自己的试片不受影响。
CUT = {
    'act05-red-shawl-v2-en': 6.0,     # 第五幕旁白说完后停 10.5 秒（提灯下的苹果，镜头已经停住），加上第六幕开头，一共 15 秒没有声音；整集里少停 6 秒
}
# 取景对位：这一幕第一帧和上一幕最后一帧是同一幅画、但镜头大小位置不一样时，写 [倍数, 中心x, 中心y, 垫的倍数]：
# 把这一幕第一帧放大「倍数」、画面中心挪到 (x, y)（画面宽高的比例）就和上一幕最后一帧重合（2026-12-28 用特征点量的）。
# 播放器让这一幕从对齐的取景开始，6 秒里缓缓回到它自己的镜头；「垫的倍数」是上一幕最后 6 秒先缓推的量（挪动大于放大留出的边时才需要）。
MATCH = {
    'act03-red-shawl-en':        [1.196, 0.500, 0.431, 1.0],     # 草地上的大苹果：第二幕结尾比第三幕开头近两成
    'act04-red-shawl-voiced-en': [1.006, 0.515, 0.485, 1.03],    # 光点之海：差一点点
}
out, off, ins, flt = [], 0.0, [], []
for i, (d, no, title) in enumerate(ACTS):
    html = open(os.path.join(PV, d, 'index.html'), encoding='utf-8').read()
    scripts = [s for s in re.findall(r'<script src="([^"]+)"', html) if not s.endswith('boot.js')]
    s = open(os.path.join(PV, d, 'js/timeline.js'), encoding='utf-8').read()
    T = json.loads(s[s.index('{'):s.rindex('}') + 1]); dur = float(T['dur']); ln = round(dur - CUT.get(d, 0), 3)
    mp3 = os.path.join(PV, d, T['audio'].split('?')[0])
    m = re.search(r'<div id="stagebox">(.*?)<svg id="stage"', html, re.S)          # 有的幕在画面底下还垫了别的东西（第二幕钟表的画布），一起带上
    out.append({'dir': d, 'no': no, 'title': title, 'dur': dur, 'len': ln, 'off': round(off, 3), 'scripts': scripts, 'match': MATCH.get(d), 'pre': m.group(1).strip() if m else ''})
    ins += ['-i', mp3]; flt.append('[%d:a]aresample=44100,atrim=0:%.3f,apad=whole_dur=%.3f,asetpts=N/SR/TB[a%d]' % (i, ln, ln, i)); off += ln
total = round(off, 3)
os.makedirs(os.path.join(EP, 'audio'), exist_ok=True)
if '--no-audio' not in sys.argv:
    fc = ';'.join(flt) + ';' + ''.join('[a%d]' % i for i in range(len(ACTS))) + 'concat=n=%d:v=0:a=1[o]' % len(ACTS)
    subprocess.check_call(['ffmpeg', '-loglevel', 'error', '-y'] + ins + ['-filter_complex', fc, '-map', '[o]', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '80k', os.path.join(EP, 'audio/ep01-en.mp3')])
open(os.path.join(EP, 'js/acts.js'), 'w', encoding='utf-8').write('/* 由 build/build.py 生成，别手改 */\nwindow.EPISODE = ' + json.dumps({'dur': total, 'audio': 'audio/ep01-en.mp3?v=%d' % round(total * 100), 'acts': out}, ensure_ascii=False, indent=1) + ';\n')
print('全长 %.2f 秒 = %d:%02d' % (total, total // 60, total % 60))
for a in out: print(' ', a['no'], a['dir'], a['len'], '起点', a['off'])
