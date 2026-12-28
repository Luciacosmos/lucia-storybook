#!/usr/bin/env python3
"""第一集整集：把七幕的试片按顺序接成一集。
不拷贝、不改任何一幕：每一幕仍然用它自己目录里的画面程序，这里只生成
  js/acts.js        —— 各幕的目录、标题、时长、要加载的脚本（从各幕 index.html 读出来）
  audio/ep01.mp3    —— 七幕配音按各幕时间表的时长接成一条（每幕先裁/补到时间表的时长，保证对得上）
换某一幕用哪个版本：改下面 ACTS 里的目录名，重跑本脚本，再跑 publish.sh。"""
import json, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); EP = os.path.dirname(HERE); PV = os.path.dirname(EP)
ACTS = [
    ('act01-v2-ending',        '第一幕', '命运真的可以被计算吗？'),
    ('act02-red-shawl-clock',  '第二幕', '牛顿力学：宇宙是一台精密的机器吗？'),
    ('act03-red-shawl',        '第三幕', '量子力学：上帝究竟掷不掷骰子？'),
    ('act04-red-shawl-voiced', '第四幕', '混沌理论：为什么有规律的世界也难以预测？'),
    ('act05-red-shawl-v2',     '第五幕', '上帝掷的是灌了铅的骰子'),
    ('act06-red-shawl',        '第六幕', '一颗苹果种子的命运'),
    ('act07-red-shawl',        '第七幕', '我们应该如何理解命运？'),
]
out, off, ins, flt = [], 0.0, [], []
for i, (d, no, title) in enumerate(ACTS):
    html = open(os.path.join(PV, d, 'index.html'), encoding='utf-8').read()
    scripts = [s for s in re.findall(r'<script src="([^"]+)"', html) if not s.endswith('boot.js')]
    s = open(os.path.join(PV, d, 'js/timeline.js'), encoding='utf-8').read()
    T = json.loads(s[s.index('{'):s.rindex('}') + 1]); dur = float(T['dur'])
    mp3 = os.path.join(PV, d, T['audio'].split('?')[0])
    m = re.search(r'<div id="stagebox">(.*?)<svg id="stage"', html, re.S)          # 有的幕在画面底下还垫了别的东西（第二幕钟表的画布），一起带上
    out.append({'dir': d, 'no': no, 'title': title, 'dur': dur, 'off': round(off, 3), 'scripts': scripts, 'pre': m.group(1).strip() if m else ''})
    ins += ['-i', mp3]; flt.append('[%d:a]aresample=44100,atrim=0:%.3f,apad=whole_dur=%.3f,asetpts=N/SR/TB[a%d]' % (i, dur, dur, i)); off += dur
total = round(off, 3)
os.makedirs(os.path.join(EP, 'audio'), exist_ok=True)
if '--no-audio' not in sys.argv:
    fc = ';'.join(flt) + ';' + ''.join('[a%d]' % i for i in range(len(ACTS))) + 'concat=n=%d:v=0:a=1[o]' % len(ACTS)
    subprocess.check_call(['ffmpeg', '-loglevel', 'error', '-y'] + ins + ['-filter_complex', fc, '-map', '[o]', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '80k', os.path.join(EP, 'audio/ep01.mp3')])
open(os.path.join(EP, 'js/acts.js'), 'w', encoding='utf-8').write('/* 由 build/build.py 生成，别手改 */\nwindow.EPISODE = ' + json.dumps({'dur': total, 'audio': 'audio/ep01.mp3?v=%d' % round(total * 100), 'acts': out}, ensure_ascii=False, indent=1) + ';\n')
print('全长 %.2f 秒 = %d:%02d' % (total, total // 60, total % 60))
for a in out: print(' ', a['no'], a['dir'], a['dur'], '起点', a['off'])
