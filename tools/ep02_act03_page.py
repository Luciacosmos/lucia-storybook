# -*- coding: utf-8 -*-
"""第二集第三幕的工作台页面。这一幕的分镜和要图单是 ChatGPT 手写的源稿：
  episodes/ep02-yogacara-world/storyboard-act03.md、art-requests/act03.md
**这里只读它们，绝不重写**（第一、二幕的分镜是 build_pages.py 从 board 文件生成的，这一幕不是）。
由 build_pages.py 调用：check() 核对旁白和画面；publish() 出审阅页。
换画的时刻是按字数在真实录音长度里估的，不是时间表；做整幕时以录音里的停顿为准。"""
import os, re, json, html, wave, shutil
T = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(T, '..'))
EP2 = os.path.join(ROOT, 'episodes/ep02-yogacara-world')
SB, AR = os.path.join(EP2, 'storyboard-act03.md'), os.path.join(EP2, 'art-requests/act03.md')
CK = os.path.join(EP2, 'storyboard-act03-check.md')
WAVS = '/srv/lucia-exchange/to-seat/tts/2026-12-29-storybook-ep02-act03'
DUR = os.path.join(EP2, 'narration/act03-durations.json')
OLD = {'A02': 'E02-A02-02', 'A03': 'E02-A02-03', 'A05': 'E02-A02-05', 'A11': 'E02-A02-11'}   # 第二幕旧画 → 原画库编号
# 「承接」的画面换在哪几个字上（都取自分镜「镜头」一栏里引的原话）
TLJS = os.path.join(EP2, 'preview/act03/js/timeline.js')   # 试片的真实时间表（有了就用它，不再估）
# 09、10 比分镜提前半句换画（制作检查定的：陌生的果园原来只有 1.8 秒）
CUE = {5: '许多更小的部分', 9: '依然可以在心中', 10: '我们甚至可以想象', 11: '回忆许多年前', 14: '却很难', 16: '一段记忆', 20: '眼眶里', 23: '手臂便伸了出去', 26: '运动起来'}
GAP, GAP_SEC, LEAD = 0.45, 1.2, 1.5   # 估时用：句间、分段处、开头

def parse():
    md = open(SB, encoding='utf-8').read()
    head, _, rest = md.partition('\n## 一｜')
    rest = '## 一｜' + rest
    body, _, tail = rest.partition('\n## 幕间交接')
    frames, sec = [], None
    for blk in re.split(r'\n(?=##+ )', body):
        m = re.match(r'## (.+)', blk)
        if m and not blk.startswith('###'): sec = m.group(1).strip(); continue
        m = re.match(r'### 【画面 (\d+)】(.+?) · (N\d+|A\d+|P\d+)( → (N\d+))?\s*\n', blk)
        assert m, blk[:40]
        f = dict(n=int(m.group(1)), title=m.group(2).strip(), art=m.group(3), art2=m.group(5), sec=sec)
        for k, v in re.findall(r'^(地点|景别|画面|镜头|旁白|承接)｜(.*?)\s*$', blk, re.M): f[k] = v
        frames.append(f)
    return md, head, frames, '## 幕间交接' + tail
def art_requests():
    md = open(AR, encoding='utf-8').read(); out = {}
    for m in re.finditer(r'### (N\d+) · (\d+\.png)｜(.+?)（(.+?)）\n\n(.+?)\n', md):
        out[m.group(1)] = dict(file=m.group(2), title=m.group(3), text=m.group(5))
    return md, out
def durations():
    if os.path.isdir(WAVS):
        d = {}
        for i in range(1, 27):
            w = wave.open(os.path.join(WAVS, f'n{i:02d}.wav')); d[f'n{i:02d}'] = round(w.getnframes() / w.getframerate(), 2); w.close()
        json.dump(d, open(DUR, 'w'), indent=1)
    return json.load(open(DUR))

def check(paras):
    """核对：35 个画面、26 段旁白逐字、每段只出现一次、承接的画面都找得到换画的字、要图单里的画面号和分镜一致。"""
    md, head, F, tail = parse(); _, N = art_requests()
    narr = json.load(open(os.path.join(EP2, 'narration/act03.json'), encoding='utf-8')); dur = durations()
    assert [f['n'] for f in F] == list(range(1, 36)), '画面编号不连续'
    spoken = [f for f in F if '旁白' in f]
    got = [f['旁白'].replace('**', '') for f in spoken]
    assert got == paras, [i + 1 for i, (a, b) in enumerate(zip(got, paras)) if a != b]
    assert [x['subtitle'] for x in narr] == paras, '分句表和文稿不一致'
    assert len(dur) == 26
    k = 0; t = LEAD; sec = None
    for f in F:
        if '旁白' in f:
            k += 1; f['p'] = k; f['cue'] = None
            if k > 1: t = f_end + (GAP_SEC if f['sec'] != sec else GAP)
            f['t0'] = t; p_t0 = t; f_end = t + dur[f'n{k:02d}']; sec = f['sec']
        else:
            assert '承接' in f and f'第 {k} 段' in f['承接'], (f['n'], f.get('承接'))
            c = CUE[f['n']]; txt = paras[k - 1]; assert txt.count(c) == 1, (f['n'], c)
            f['p'] = k; f['cue'] = c; f['t0'] = p_t0 + dur[f'n{k:02d}'] * txt.index(c) / len(txt)
        f['pend'] = f_end
    total = f_end + 4.0   # 末帧留 4 秒给幕间
    real = os.path.exists(TLJS)
    if real:
        js = open(TLJS, encoding='utf-8').read(); TLD = json.loads(js[js.index('{'):js.rindex('}') + 1]); total = TLD['dur']
        for f in F:
            sh = TLD['shots'][f['p'] - 1]
            if f['cue'] is None: f['t0'] = sh['n0']
            else:
                acc = ''
                for c in sh['cues']:
                    if f['cue'] in (acc + c['text'].replace('\n', ''))[max(0, len(acc) - len(f['cue']) + 1):]: f['t0'] = c['t0']; break
                    acc += c['text'].replace('\n', '')
                else: raise AssertionError((f['n'], f['cue']))
    for a, b in zip(F, F[1:] + [dict(t0=total)]): a['len'] = b['t0'] - a['t0']
    F[0]['len'] += F[0]['t0']; F[0]['t0'] = 0
    arts = {}
    for f in F: arts.setdefault(f['art'], []).append(f['n'])
    for f in F:
        if f.get('art2'): arts.setdefault(f['art2'], []).append(f['n'])
    assert set(arts) == set(N) | set(OLD) | {'P01'}, set(arts) ^ (set(N) | set(OLD) | {'P01'})
    runs = []                                   # 同一幅画连续停留
    for f in F:
        if runs and runs[-1][0] == f['art']: runs[-1][1].append(f)
        else: runs.append([f['art'], [f]])
    for art, fs in runs:
        s = sum(x['len'] for x in fs)
        for x in fs: x['run'] = (s, [y['n'] for y in fs])
    print(f'第三幕（手写源稿，没有改动）：{len(F)} 个画面，{len(spoken)} 段旁白逐字核对通过，承接 {len(F) - len(spoken)} 个；'
          f'新画 {len(N)} 张，旧画 {len(OLD)} 张用 {sum(len(arts[a]) for a in OLD)} 次；录音合计 {sum(dur.values()):.0f} 秒，全幕 {total:.1f} 秒' + ('（试片的真实时间表）' if real else '（估）'))
    return dict(real=real, md=md, head=head, F=F, tail=tail, N=N, dur=dur, total=total, arts=arts, paras=paras)

def publish(D, page, conv, inline, O2, raw):
    F, N = D['F'], D['N']
    views = json.load(open(os.path.join(EP2, 'preview/act03/p01/views.json')))['views']
    P = os.path.join(O2, 'act03-p01'); os.makedirs(P, exist_ok=True)
    for fn in ('p01.svg', 'p01-clean.svg'): shutil.copy(os.path.join(EP2, 'preview/act03/p01', fn), P)
    VW = {3: '03', 4: '04', 5: '05', 13: '13'}
    def mmss(t): return f'{int(t // 60)}:{t % 60:04.1f}'
    def thumb(f, cls='th', pre=''):
        a = f['art']
        if a in OLD: return f'<div class="{cls}" style="background-image:url({pre}../art-library/thumbs/{OLD[a]}.jpg);background-size:100%"></div>'
        if a == 'P01':
            x, y, w, h = views[VW[f['n']]]
            return f'<img class="{cls} pimg" alt="" src="{pre}act03-p01/p01.svg#svgView(viewBox({x:g},{y:g},{w:g},{h:g}))">'
        return f'<div class="{cls}" style="background-image:url({pre}../art-library/thumbs/E02-A03-{a[1:]}.jpg);background-size:100%"></div>'
    def flag(f):
        out = []
        if f['len'] < 2.6: out.append('<span class="k new">偏短</span>')
        s, ns = f['run']
        if s > 9.5 and ns[0] == f['n']: out.append(f'<span class="k ask">同一幅连着 {s:.0f} 秒</span>')
        return ''.join(out)
    kind = lambda a: ('old', '第二幕旧画 · 复用') if a in OLD else ('svgk', '书中插画 · 程序画，已有第一版') if a == 'P01' else ('new', '新增原画 · 已交付')
    b = ['<h1>第二集 · 第三幕｜心灵与身体</h1><p class="sub">《唯识学对占星学的启发（一）· 上》　分镜与要图单审阅页 · <b>分镜和要图单由 ChatGPT 编写（第二版，已合入补充），这一页照两份源稿原样排出来；十四张原画已交付，<a href="act03/index.html">看第三幕试片</a> · <a href="episode/index.html">前三幕连续</a></b></p>',
         '<p class="legend"><span class="k old">第二幕旧画 · 复用</span><span class="k new">新增原画 · 已交付</span><span class="k svgk">书中插画（程序画）</span><span class="k ask">制作上要留意</span></p>',
         '<p>页内：<a href="#strip">连续画面</a> · <a href="#map">配音和画面对照</a> · <a href="#frames">逐个画面</a> · <a href="#new">十二张新画</a> · <a href="#join">幕间交接</a>　｜　<a href="storyboard-act03-check.html"><b>制作检查（先看这个）</b></a> · <a href="act03-p01/index.html"><b>P01 书中插画</b></a> · <a href="art-requests-act03.html">要图单全文</a> · <a href="art-requests-act03-addendum.html"><b>要图单补充（Lucia 已定，现在是 14 张）</b></a></p>',
         conv(D['head'].split('\n', 1)[1], SB),
         f'<h2 id="strip">连续画面（按顺序，左右滑动）</h2><p class="sm">小图是整幅的，没有照取景裁；P01 是照分镜取景裁过的。秒数取自试片的时间表（真实配音）。</p><div class="strip">']
    for f in F: b.append(f'<a href="#f{f["n"]}" class="cell">{thumb(f)}<i>{f["n"]:02d} {html.escape(f["title"])} · {f["art"]}<br>约 {f["len"]:.1f} 秒</i></a>')
    b.append(f'</div><h2 id="map">配音和画面对照（26 段录音 ↔ 35 个画面）</h2><p class="sm">26 段都是 2026-12-29 已配好的原录音，逐字和文稿、分镜核对过，一段只用一次，没有重配。「承接」的 9 个画面不另起旁白，换在表里那几个字上。全幕 {mmss(D["total"])}（录音 {sum(D["dur"].values()):.0f} 秒 + 句间停顿）。时间取自试片的时间表；09、10 比分镜提前半句换画，18 在「不小心割伤了手指」换画。</p>'
             '<div class="tw"><table><tr><th>画面</th><th>素材</th><th>录音</th><th>旁白（承接的写换画的字）</th><th>起点</th><th>停留</th><th></th></tr>')
    for f in F:
        if f['cue'] is None: txt = html.escape(D['paras'][f['p'] - 1]); rec = f'n{f["p"]:02d}（{D["dur"]["n%02d" % f["p"]]:.1f} 秒）'
        else: txt = f'<span class="sm">（接 n{f["p"]:02d}）换在「{f["cue"]}」</span>'; rec = '〃'
        b.append(f'<tr><td><a href="#f{f["n"]}">{f["n"]:02d}</a></td><td>{f["art"]}</td><td>{rec}</td><td>{txt}</td><td>{mmss(f["t0"])}</td><td>{f["len"]:.1f} 秒</td><td>{flag(f)}</td></tr>')
    b.append('</table></div><h2 id="frames">逐个画面</h2>')
    sec = None
    for f in F:
        if f['sec'] != sec: sec = f['sec']; b.append(f'<h3 class="secT">{html.escape(sec)}</h3>')
        c, lab = kind(f['art'])
        b.append(f'<section id="f{f["n"]}"><h3>【画面 {f["n"]:02d}】{html.escape(f["title"])} · {f["art"]}{" → " + f["art2"] if f.get("art2") else ""}　<small>约 {f["len"]:.1f} 秒</small></h3><span class="k {c}">{lab}</span>{flag(f)}{thumb(f, "big")}')
        if f['art'] in N: b.append(f'<p class="q"><b>要图单 {f["art"]}《{html.escape(N[f["art"]]["title"])}》｜</b>{inline(N[f["art"]]["text"], AR)}</p>')
        b += [f'<p class="q"><b>{k}｜</b>{inline(f[k], SB)}</p>' for k in ('地点', '景别', '画面', '镜头') if k in f]
        if '旁白' in f: b.append(f'<p class="n"><b>旁白｜</b>{inline(f["旁白"], SB)}　<small>n{f["p"]:02d}</small></p>')
        else: b.append(f'<p class="n"><b>承接｜</b>{inline(f["承接"], SB)}　换在「{f["cue"]}」</p>')
        b.append('</section>')
    b.append('<h2 id="new">十四张新画（ChatGPT 已交付，验收见制作检查）</h2><div class="tw"><table><tr><th>编号</th><th>文件</th><th>画名</th><th>用在画面</th><th>上屏</th></tr>')
    for k in sorted(N):
        fs = [f for f in F if f['art'] == k or f.get('art2') == k]
        b.append(f'<tr><td><b>{k}</b></td><td><code>{N[k]["file"]}</code></td><td>{html.escape(N[k]["title"])}</td><td>{"、".join("%02d" % f["n"] for f in fs)}</td><td>{sum(f["len"] for f in fs if f["art"] == k):.0f} 秒</td></tr>')
    b.append('</table></div><h3>复用的旧画和程序画的部分</h3><div class="tw"><table><tr><th>素材</th><th>用在画面</th><th>估计上屏</th></tr>')
    for k in list(OLD) + ['P01']:
        fs = [f for f in F if f['art'] == k]
        b.append(f'<tr><td><b>{k}</b></td><td>{"、".join("%02d" % f["n"] for f in fs)}</td><td>{sum(f["len"] for f in fs):.0f} 秒</td></tr>')
    b.append('</table></div>' + conv(D['tail'], SB).replace('<h2>幕间交接</h2>', '<h2 id="join">幕间交接</h2>'))
    page(O2 + '/storyboard-act03.html', '第二集第三幕 · 分镜与要图单审阅', '\n'.join(b))
    # P01 的页面
    cap = {'03': '画面 03　果高、正面横宽、侧面进深（三组标线依旁白一组一组出现）', '04': '画面 04　纵剖的两半，籽室相对', '05': '画面 05　切成小块的半颗，最小的一角也有切面和投影', '13': '画面 13　两半之间那道窄窄的纸白'}
    pb = ['<h1>第三幕 · P01｜书中插画：苹果的测量与切割</h1><p class="sub">程序画的 SVG，第一版（2026-12-29）。一页竖长的书页，宽 1672、高 1640；分镜里四个画面都在这一页上取景，镜头从上半页顺着果蒂往下移到剖面，再移向右下角。</p>',
          '<p class="sm">米色纸、深墨线、少量赭红淡彩；三组标线没有数字，进深标在侧面那颗下面，没有画成第三条直径。墨线、淡彩、标线各在自己的组里，做整幕时可以一组一组显出来。生成脚本：<code>episodes/ep02-yogacara-world/preview/act03/build/p01.py</code>。</p>',
          '<h2>整页</h2><img class="full" alt="" src="p01.svg">', '<h2>分镜里的四个取景（16:9）</h2>']
    for k in ('03', '04', '05', '13'):
        x, y, w, h = views[k]
        pb.append(f'<p class="q"><b>{cap[k]}</b></p><img class="big pimg" alt="" src="p01.svg#svgView(viewBox({x:g},{y:g},{w:g},{h:g}))">')
    pb.append('<h2>不带标线的一版</h2><img class="full" alt="" src="p01-clean.svg">')
    page(P + '/index.html', '第二集第三幕 · P01 书中插画', '\n'.join(pb))
    if os.path.exists(CK): page(O2 + '/storyboard-act03-check.html', '第二集第三幕 · 制作检查', conv(open(CK, encoding='utf-8').read(), CK))
