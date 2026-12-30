#!/usr/bin/env python3
"""第二集整集：把做好的各幕试片按顺序接成一集（做完一幕接一幕）。
不拷贝、不改任何一幕：每一幕仍然用它自己目录里的画面程序，这里只生成
  js/acts.js        —— 各幕的目录、标题、时长、要加载的脚本（从各幕 index.html 读出来）
  audio/ep02.mp3    —— 各幕配音按各幕时间表的时长接成一条（每幕先裁/补到时间表的时长，保证对得上）
换某一幕用哪个版本：改下面 ACTS 里的目录名，重跑本脚本，再跑 publish.sh。"""
import json, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); EP = os.path.dirname(HERE); PV = os.path.dirname(EP)
ACTS = [
    ('act01', '第一幕', '星图究竟在描述什么？'),
    ('act02', '第二幕', '我思，故我在'),
    ('act03', '第三幕', '心灵与身体'),
    ('act04', '第四幕', '当心灵与世界分离'),
    ('act05', '第五幕', '将目光转向古人的智慧'),
    ('act06', '第六幕', '我们生活在怎样的经验世界之中？'),
]
# 整集里从某一幕的尾巴裁掉几秒（旁白说完后的停顿）；各幕自己的试片不受影响。
CUT = {
    'act05': 2.0,     # 第五幕结尾夜色里的河整幅停住：第六幕开头接着还是这一幅，再循河靠近左岸（幕间无旁白合计约 6 秒）；act06/build/build.py 的 PREV_CUT 要和这里一样
    'act04': 3.0,     # 第四幕结尾入夜的河谷整幅停住：第五幕开头接着还是这一幅，船灯在这里亮起来（幕间无旁白合计约 5.5 秒）；act05/build/build.py 的 PREV_CUT 要和这里一样
    'act03': 1.0,     # 第三幕结尾窗边整幅停住：第四幕开头接着还是这一幅（幕间无旁白合计约 6 秒）
    'act02': 1.0,     # 第二幕结尾她手里的苹果整幅停住：第三幕开头接着还是这一幅（幕间无旁白合计约 6 秒）；act03/build/build.py 的 PREV_CUT 要和这里一样
    'act01': 2.0,     # 第一幕结尾苹果树整幅停住的那两秒：整集里第二幕开头接着就是同一幅，不用停两次
}
# 取景对位（见第一集 episode/build/build.py 的说明）：第二集各幕的交接画面写在分镜里，两边同一组数字，暂时不用。
MATCH = {}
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
    subprocess.check_call(['ffmpeg', '-loglevel', 'error', '-y'] + ins + ['-filter_complex', fc, '-map', '[o]', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '80k', os.path.join(EP, 'audio/ep02.mp3')])
open(os.path.join(EP, 'js/acts.js'), 'w', encoding='utf-8').write('/* 由 build/build.py 生成，别手改 */\nwindow.EPISODE = ' + json.dumps({'dur': total, 'audio': 'audio/ep02.mp3?v=%d' % round(total * 100), 'acts': out}, ensure_ascii=False, indent=1) + ';\n')
print('全长 %.2f 秒 = %d:%02d' % (total, total // 60, total % 60))
for a in out: print(' ', a['no'], a['dir'], a['len'], '起点', a['off'])
