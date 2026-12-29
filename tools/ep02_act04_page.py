# -*- coding: utf-8 -*-
"""第二集第四幕的工作台页面。分镜和要图单是 ChatGPT 手写的源稿（第二版）：
  episodes/ep02-yogacara-world/storyboard-act04.md、art-requests/act04.md
**这里只读它们，绝不重写。** 由 build_pages.py 调用：check() 核对旁白和画面并估时间；publish() 出审阅页。
换画的时刻是按字数在真实录音长度里估的，不是时间表；做整幕时以录音里的停顿为准。"""
import os, re, json, html, wave
T = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(T, '..'))
EP2 = os.path.join(ROOT, 'episodes/ep02-yogacara-world')
SB, AR = os.path.join(EP2, 'storyboard-act04.md'), os.path.join(EP2, 'art-requests/act04.md')
CK = os.path.join(EP2, 'storyboard-act04-check.md')
WAVS = '/srv/lucia-exchange/to-seat/tts/2026-12-29-storybook-ep02-act04'
DUR = os.path.join(EP2, 'narration/act04-durations.json')
IMG = os.path.join(EP2, 'images/act04-red-shawl')
# 分镜标题里写的旧画 → 原画库编号
OLD = {'第三幕 11': 'E02-A03-11', '第二幕 11': 'E02-A02-11', '第一集 02-07': 'E01-A02-07', '第一集 05-04': 'E01-A05-04',
       '第一幕 01＋星图': 'E02-A01-01', '第一幕 04': 'E02-A01-04', '第一幕 05': 'E02-A01-05', '第一幕 02': 'E02-A01-02'}
# 「承接上画」的画面换在哪几个字上（都取自分镜「镜头」一栏里引的原话）
CUE = {2: '进一步移向', 3: '理解整个宇宙', 5: '近代机械论', 7: '物质及其运动', 8: '因果规律', 10: '灵性与内在目的', 11: '意识、情感',
       12: '人类的主观世界', 15: '浩瀚与神秘', 18: '生命的无常', 21: '月亮', 22: '树叶本身', 24: '外在的客观世界', 27: '很少意识到',
       30: '为什么', 32: '又为什么'}
GAP, GAP_SEC, LEAD, NF, NP = 0.45, 1.2, 1.5, 34, 18
TLJS = os.path.join(EP2, 'preview/act04/js/timeline.js')
REAL = {2: 1, 3: 4, 5: 1, 7: 4, 8: 6, 10: 2, 11: 4, 12: 5, 15: 1, 18: 1, 21: 1, 22: 2, 24: 2, 27: 1, 30: 1, 32: 1}   # 画面 → 这一段的第几条字幕

def parse():
    md = open(SB, encoding='utf-8').read()
    head, _, rest = md.partition('\n## 一｜')
    frames, sec = [], None
    for blk in re.split(r'\n(?=##+ )', '## 一｜' + rest):
        if not blk.startswith('###'): sec = re.match(r'## (.+)', blk).group(1).strip(); continue
        m = re.match(r'### 【画面 (\d+)】(.+) · (.+?)\s*\n', blk); assert m, blk[:40]
        f = dict(n=int(m.group(1)), title=m.group(2).strip(), art=m.group(3).strip(), sec=sec)
        f['arts'] = f['art'].split('、')
        for k, v in re.findall(r'^(地点|景别|画面|镜头)｜(.*?)\s*$', blk, re.M): f[k] = v
        m = re.search(r'^旁白 (\d+)｜(.*?)\s*$', blk, re.M); f['p'] = int(m.group(1))
        f['own'] = None if m.group(2).startswith('承接上画') else m.group(2).replace('**', '')
        frames.append(f)
    return md, head, frames
def art_requests():
    md = open(AR, encoding='utf-8').read(); out = {}
    for m in re.finditer(r'### (N\d+) · (\d+\.png)｜(.+?)（画面 (.+?)）\n\n(.+?)\n', md):
        out[m.group(1)] = dict(file=m.group(2), title=m.group(3), frames=[int(x) for x in m.group(4).split('、')], text=m.group(5))
    return md, out
def durations():
    if os.path.isdir(WAVS):
        d = {}
        for i in range(1, NP + 1):
            w = wave.open(os.path.join(WAVS, f'n{i:02d}.wav')); d[f'n{i:02d}'] = round(w.getnframes() / w.getframerate(), 2); w.close()
        json.dump(d, open(DUR, 'w'), indent=1)
    return json.load(open(DUR))

def check(paras):
    """核对：34 个画面、18 段旁白逐字、每段只起一次、承接的画面都找得到换画的字、要图单里的画面号和分镜一致。"""
    md, head, F = parse(); _, N = art_requests()
    narr = json.load(open(os.path.join(EP2, 'narration/act04.json'), encoding='utf-8')); dur = durations()
    assert [f['n'] for f in F] == list(range(1, NF + 1)), '画面编号不连续'
    own = [f for f in F if f['own']]
    assert [f['own'] for f in own] == paras, [f['n'] for f, p in zip(own, paras) if f['own'] != p]
    assert [f['p'] for f in own] == list(range(1, NP + 1))
    assert [x['subtitle'] for x in narr] == paras, '分句表和文稿不一致'
    sec = None
    for f in F:
        k = f['p']; txt = paras[k - 1]; d = dur[f'n{k:02d}']
        if f['own']:
            t = LEAD if k == 1 else f_end + (GAP_SEC if f['sec'] != sec else GAP)
            f['cue'] = None; f['t0'] = p_t0 = t; f_end = t + d; sec = f['sec']
        else:
            c = CUE[f['n']]; assert txt.count(c) == 1, (f['n'], c)
            f['cue'] = c; f['t0'] = p_t0 + d * txt.index(c) / len(txt)
    total = f_end + 4.0   # 末帧留 4 秒给幕间
    real = os.path.exists(TLJS)
    if real:                                    # 有试片了：用它的真实时间表。REAL = 试片里实际换画的字幕条（有几处比分镜提前，见制作准备）
        js = open(TLJS, encoding='utf-8').read(); TLD = json.loads(js[js.index('{'):js.rindex('}') + 1]); total = TLD['dur']
        for f in F:
            sh = TLD['shots'][f['p'] - 1]
            f['t0'] = sh['n0'] if f['own'] else sh['cues'][REAL[f['n']]]['t0']
    for a, b in zip(F, F[1:] + [dict(t0=total)]): a['len'] = b['t0'] - a['t0']
    F[0]['len'] += F[0]['t0']; F[0]['t0'] = 0
    arts = {}
    for f in F:
        for a in f['arts']: arts.setdefault(a, []).append(f['n'])
    assert set(arts) == set(N) | set(OLD), set(arts) ^ (set(N) | set(OLD))
    for k, v in N.items(): assert v['frames'] == arts[k], (k, v['frames'], arts[k])
    runs = []                                   # 同一幅画连续停留
    for f in F:
        if runs and runs[-1][0] == f['art']: runs[-1][1].append(f)
        else: runs.append([f['art'], [f]])
    for art, fs in runs:
        s = sum(x['len'] for x in fs)
        for x in fs: x['run'] = (s, [y['n'] for y in fs])
    print(f'第四幕（手写源稿，没有改动）：{len(F)} 个画面，{len(own)} 段旁白逐字核对通过，承接 {len(F) - len(own)} 个；'
          f'新画 {len(N)} 张，旧画 {len(OLD)} 张用 {sum(len(arts[a]) for a in OLD)} 次；录音合计 {sum(dur.values()):.0f} 秒，全幕 {total:.1f} 秒' + ('（试片的真实时间表）' if real else '（估）'))
    if os.environ.get('ACT04_TABLE'):
        for f in F: print(f'{f["n"]:02d} {f["art"]:<14} n{f["p"]:02d} t0 {f["t0"]:6.1f} len {f["len"]:4.1f}  {f["cue"] or ""}')
    return dict(md=md, head=head, F=F, N=N, dur=dur, total=total, arts=arts, paras=paras)

def publish(D, page, conv, inline, O2):
    F, N = D['F'], D['N']
    have = {k for k, v in N.items() if os.path.exists(os.path.join(IMG, v['file']))}
    def mmss(t): return f'{int(t // 60)}:{t % 60:04.1f}'
    def one(a, cls):
        if a in OLD: return f'<div class="{cls}" style="background-image:url(../art-library/thumbs/{OLD[a]}.jpg);background-size:100%"></div>'
        if a in have: return f'<div class="{cls}" style="background-image:url(../art-library/thumbs/E02-A04-{a[1:]}.jpg);background-size:100%"></div>'
        return f'<div class="{cls} todo"><b>{a}</b><span>待画：{html.escape(N[a]["title"])}</span></div>'
    def thumb(f, cls='th'): return one(f['arts'][0], cls) if cls == 'th' else ''.join(one(a, cls) for a in f['arts'])
    def flag(f):
        out = []
        if f['len'] < 2.6: out.append('<span class="k new">偏短</span>')
        s, ns = f['run']
        if s > 9.5 and ns[0] == f['n']: out.append(f'<span class="k ask">同一幅连着 {s:.0f} 秒</span>')
        return ''.join(out)
    kind = lambda a: ('old', '旧画 · 复用') if a in OLD else ('new', '新增原画 · ' + ('已交付' if a in have else '待画'))
    b = ['<h1>第二集 · 第四幕｜当心灵与世界分离</h1><p class="sub">《唯识学对占星学的启发（一）· 上》　分镜与要图单审阅页 · <b>分镜和要图单由 ChatGPT 编写（第二版），这一页照两份源稿原样排出来，没有改动；十七张原画和三张配套图已交付，<a href="act04/index.html">看第四幕试片</a> · <a href="episode/index.html">前四幕连续</a></b></p>',
         '<p class="legend"><span class="k old">旧画 · 复用</span><span class="k new">新增原画</span><span class="k ask">制作上要留意</span></p>',
         '<p>页内：<a href="#strip">连续画面</a> · <a href="#map">配音和画面对照</a> · <a href="#frames">逐个画面</a> · <a href="#new">十七张新画</a>　｜　<a href="storyboard-act04-check.html"><b>制作准备和原画验收</b></a> · <a href="art-requests-act04.html">要图单全文</a></p>',
         conv(D['head'].split('\n', 1)[1], SB),
         '<h2 id="strip">连续画面（按顺序，左右滑动）</h2><p class="sm">小图是整幅的，没有照取景裁。秒数取自试片的时间表（真实配音）。</p><div class="strip">']
    for f in F: b.append(f'<a href="#f{f["n"]}" class="cell">{thumb(f)}<i>{f["n"]:02d} {html.escape(f["title"])} · {f["art"]}<br>约 {f["len"]:.1f} 秒</i></a>')
    b.append(f'</div><h2 id="map">配音和画面对照（18 段录音 ↔ 34 个画面）</h2><p class="sm">18 段都是 2026-12-29 已配好的原录音，逐字和文稿、分镜核对过，一段只起一次，句尾都完整，不用重配。「承接上画」的 16 个画面不另起旁白，换在表里那几个字上。全幕 {mmss(D["total"])}（录音 {sum(D["dur"].values()):.0f} 秒 + 句间停顿 + 三处加的停顿）。有几处比分镜提前换画，见制作准备。</p>'
             '<div class="tw"><table><tr><th>画面</th><th>素材</th><th>录音</th><th>旁白（承接的写换画的字）</th><th>起点</th><th>停留</th><th></th></tr>')
    for f in F:
        if f['own']: txt = html.escape(f['own']); rec = f'n{f["p"]:02d}（{D["dur"]["n%02d" % f["p"]]:.1f} 秒）'
        else: txt = f'<span class="sm">（接 n{f["p"]:02d}）换在「{f["cue"]}」</span>'; rec = '〃'
        b.append(f'<tr><td><a href="#f{f["n"]}">{f["n"]:02d}</a></td><td>{f["art"]}</td><td>{rec}</td><td>{txt}</td><td>{mmss(f["t0"])}</td><td>{f["len"]:.1f} 秒</td><td>{flag(f)}</td></tr>')
    b.append('</table></div><h2 id="frames">逐个画面</h2>')
    sec = None
    for f in F:
        if f['sec'] != sec: sec = f['sec']; b.append(f'<h3 class="secT">{html.escape(sec)}</h3>')
        tags = ''.join(f'<span class="k {c}">{a}：{lab}</span>' for a in f['arts'] for c, lab in [kind(a)])
        b.append(f'<section id="f{f["n"]}"><h3>【画面 {f["n"]:02d}】{html.escape(f["title"])} · {f["art"]}　<small>约 {f["len"]:.1f} 秒</small></h3>{tags}{flag(f)}{thumb(f, "big")}')
        for a in f['arts']:
            if a in N: b.append(f'<p class="q"><b>要图单 {a}《{html.escape(N[a]["title"])}》｜</b>{inline(N[a]["text"], AR)}</p>')
        b += [f'<p class="q"><b>{k}｜</b>{inline(f[k], SB)}</p>' for k in ('地点', '景别', '画面', '镜头') if k in f]
        if f['own']: b.append(f'<p class="n"><b>旁白 {f["p"]}｜</b>{html.escape(f["own"])}　<small>n{f["p"]:02d}</small></p>')
        else: b.append(f'<p class="n"><b>承接旁白 {f["p"]}｜</b>换在「{f["cue"]}」</p>')
        b.append('</section>')
    b.append('<h2 id="new">十七张新画</h2><div class="tw"><table><tr><th>编号</th><th>文件</th><th>画名</th><th>用在画面</th><th>估计上屏</th><th>状态</th></tr>')
    for k in sorted(N):
        fs = [f for f in F if k in f['arts']]
        b.append(f'<tr><td><b>{k}</b></td><td><code>{N[k]["file"]}</code></td><td>{html.escape(N[k]["title"])}</td><td>{"、".join("%02d" % f["n"] for f in fs)}</td><td>{sum(f["len"] / len(f["arts"]) for f in fs):.0f} 秒</td><td>{"已交付" if k in have else "待画"}</td></tr>')
    b.append('</table></div><h3>复用的旧画</h3><div class="tw"><table><tr><th>素材</th><th>原画库编号</th><th>用在画面</th><th>估计上屏</th></tr>')
    for k in OLD:
        fs = [f for f in F if k in f['arts']]
        b.append(f'<tr><td><b>{k}</b></td><td>{OLD[k]}</td><td>{"、".join("%02d" % f["n"] for f in fs)}</td><td>{sum(f["len"] for f in fs):.0f} 秒</td></tr>')
    b.append('</table></div>')
    page(O2 + '/storyboard-act04.html', '第二集第四幕 · 分镜与要图单审阅', '\n'.join(b))
    if os.path.exists(CK): page(O2 + '/storyboard-act04-check.html', '第二集第四幕 · 制作准备', conv(open(CK, encoding='utf-8').read(), CK))
