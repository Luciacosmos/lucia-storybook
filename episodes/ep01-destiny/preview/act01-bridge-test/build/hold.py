#!/usr/bin/env python3
"""测试版专用：在「什么时候会遇到爱情？」说完之后留 HOLD 秒不说话，让桥上相遇多停一会儿。
从原版 ../act01 的录音和时间表出发（那边不动），在 CUT 处（两句之间的静音里）插一段静音，
之后所有时间往后顺延。重跑 build.py 以后要再跑一次这个。"""
import json, subprocess
from pathlib import Path
HERE = Path(__file__).resolve().parent.parent; SRC = HERE.parent / 'act01'
CUT, HOLD = 17.85, 3.0
t = (SRC / 'js/timeline.js').read_text(encoding='utf-8')
tl = json.loads(t[t.index('{'):t.rindex('}') + 1])
def sh(o):
    if isinstance(o, list): return [sh(x) for x in o]
    if isinstance(o, dict):
        return {k: (round(v + HOLD, 2) if k in ('t0', 't1', 'c0', 'c1', 'n0', 'n1', 'dur') and isinstance(v, (int, float)) and (v >= 17.82 if k in ('t0', 'c0', 'n0') else v > 17.82) else sh(v)) for k, v in o.items()}
    return o
tl = sh(tl); tl['audio'] = 'audio/act01.mp3?v=hold%d' % int(HOLD * 10); tl['hold'] = {'cut': CUT, 'len': HOLD}
(HERE / 'js/timeline.js').write_text('window.TIMELINE = ' + json.dumps(tl, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')
fc = (f"[0:a]atrim=0:{CUT},asetpts=PTS-STARTPTS[a];[0:a]atrim={CUT},asetpts=PTS-STARTPTS[b];"
      f"anullsrc=r=24000:cl=mono,atrim=0:{HOLD}[s];[a][s][b]concat=n=3:v=0:a=1[o]")
subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(SRC / 'audio/act01.mp3'), '-filter_complex', fc,
                '-map', '[o]', '-ar', '24000', '-ac', '1', '-b:a', '128k', str(HERE / 'audio/act01.mp3')], check=True)
print('dur', tl['dur'], [ (c['t0'], c['t1']) for c in tl['shots'][1]['cues'] ])
