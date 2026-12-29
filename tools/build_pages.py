# -*- coding: utf-8 -*-
"""第二、三集的审阅页面。
  python3 tools/build_pages.py            只重出 storyboard-act01.md、storyboard-act02.md（旁白从 script.md 逐字填入并核对）；第三幕的分镜是手写源稿，只核对、不重写（见 ep02_act03_page.py）
  python3 tools/build_pages.py --publish  另把审阅页面出到占星沙盒站 static/storybook/ 下（不用重启）
页面里不写内联脚本（沙盒站不许）；画廊的脚本在 assets/art-library/gallery.js。"""
import os, re, sys, html, json, shutil
T = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(T, '..'))
sys.path.insert(0, T); sys.path.insert(0, os.path.join(ROOT, 'assets/art-library'))
import script_stats, ep02_act01_board, ep02_act02_board, ep02_act03_page, ep02_act04_page, catalog
EP2 = os.path.join(ROOT, 'episodes/ep02-yogacara-world'); EP3 = os.path.join(ROOT, 'episodes/ep03-yogacara-experience')
CAT = {i[0]: i for i in catalog.ITEMS}
SIZE = {r['id']: (r['w'], r['h']) for r in json.load(open(os.path.join(ROOT, 'assets/art-library/index.json'), encoding='utf-8'))['items']}

# ---------- 各幕的设置 ----------
CN = '零一二三四五六七八九十'
ACTS = [
 dict(no=1, B=ep02_act01_board, delivered=True, thumb=lambda a: 'E02-A01-0' + a[-1],
      extra='（另有 2 处程序叠加：N01 书页上的星图、苹果树的风）',
      sub='分镜与要图单审阅页 · <b>分镜 2026-12-29 审定；看片后改过画面 10、18–22、24–26；<a href="act01/index.html">看试片</a></b>',
      strip='旧画的小图已经按分镜里的取景裁过；虚线框是还没画的。',
      anchors=[('和第一集结尾、第二幕开场的衔接', 'join'), ('Lucia 2026-12-29 定的九件事', 'ask')], asklabel='已定的九件事',
      later={'N01': '第六、十二幕', 'N02': '第七、十二幕', 'N03': '第六、八幕；第十二幕画它的另一半（从窗外看）', 'N04': '第七幕', 'N05': '第七幕', 'N06': '第七、八幕', 'N07': '第八幕', 'N08': '第八、十二幕', 'N09': '第九、十、十一幕'}),
 dict(no=2, B=ep02_act02_board, delivered=True, thumb=lambda a: 'E02-A02-' + a[1:],
      extra='（另有程序叠加：落果、手稿左页的线、金色弧线、梦的灰紫色调、房间变暗和光圈、纸上的字）',
      sub='分镜与要图单审阅页 · <b>Lucia 2026-12-29：先照这份出片，第 1–5 件事出片后再定；<a href="act02/index.html">看试片</a></b>',
      strip='小图已经按分镜里的取景裁过（试片里的实际取景按原画实测调过，见试片目录的说明）。',
      anchors=[('和第一幕结尾、第三幕开场的衔接', 'join'), ('待 Lucia 决定', 'ask')], asklabel='出片后再问的五件事',
      later={'N01': '第六、十二幕', 'N02': '第三幕开头', 'N03': '第三幕', 'N04': '第三、十幕', 'N05': '第三、十幕', 'N06': '第三幕', 'N07': '第十幕', 'N08': '第十幕', 'N09': '第三幕', 'N10': '第三幕', 'N11': '第十幕'}),
]
raw = open(os.path.join(EP2, 'script.md'), encoding='utf-8').read()
ALLACTS = script_stats.acts('ep02')

def storyboard(A):
    """填旁白、核对、写 storyboard-actNN.md；把审阅页要用的东西放回 A。"""
    B, no = A['B'], A['no']; nn = f'{no:02d}'
    KIND = {'old': '已有原画 · 复用', 'new': '新增原画 · ' + ('已交付' if A['delivered'] else '待画'), 'svg': '书中插画 · 程序画'}
    title, paras = ALLACTS[no - 1]
    used = []
    for f in B.F:
        used += f['p']
        if f.get('cue'):
            prev = used[-1]
            assert f['cue'] in paras[prev - 1], (f['n'], f['cue'])
    assert used == list(range(1, len(paras) + 1)), ('旁白段落顺序/遗漏/重复', used)
    assert [f['n'] for f in B.F] == list(range(1, len(B.F) + 1)), '画面编号不连续'
    def srcname(f):
        if f['kind'] == 'old':
            c = CAT[f['art']]; return f"{c[2]}（原画库 {c[0]}，`{c[1]}`）"
        if f['kind'] == 'new': return f"新画 {f['art']}《{B.NEW[f['art']][0]}》（[要图单](art-requests/act{nn}.md)）"
        return '程序画的书中插画（米色纸、靛蓝墨线、钢笔尖），不用原画'
    def narr(f):
        if f['p']: return '\n\n'.join(paras[i - 1] for i in f['p'])
        return f"（接上一段，不另起旁白。画面换在「{f['cue']}」这几个字上。）"
    old_ids, new_ids = [], []
    for f in B.F:
        (old_ids if f['kind'] == 'old' else new_ids if f['kind'] == 'new' else []).append(f['art'])
    tot = sum(f['sec'] for f in B.F); longest = max(B.F, key=lambda f: f['sec'])
    layered = [k for k, v in B.NEW.items() if '两层' in v[0]]
    head = open(os.path.join(T, f'ep02_act{nn}_head.md'), encoding='utf-8').read()
    tail = open(os.path.join(T, f'ep02_act{nn}_tail.md'), encoding='utf-8').read()
    L = [head.rstrip(), '', '## 一览', '', '| 画面 | 内容 | 旁白段 | 暂估（秒） | 素材 |', '|---|---|---|---|---|']
    cur = 0
    for f in B.F:
        if f['p']: cur = f['p'][-1]
        L.append(f"| {f['n']:02d} | {f['title']} | {('第 ' + '、'.join(map(str, f['p'])) + ' 段') if f['p'] else f'（第 {cur} 段后半）'} | {f['sec']:g} | {KIND[f['kind']].split(' ')[0]} {f['art'] if f['kind'] != 'svg' else ''} |")
    L += ['', f'合计暂估约 {tot:.0f} 秒（{int(tot // 60)} 分 {int(tot % 60)} 秒）。**都是按字数估的，不是时间表**；真实配音回来以后以录音为准。', '']
    for f in B.F:
        L += [f"## 【画面 {f['n']:02d}】{f['title']}", '', f"地点｜{f['place']}", '', f"景别｜{f['shot']}", '', f"画面｜{f['pic']}", '', f"镜头｜{f['cam']}", '',
              f"旁白｜{narr(f)}", '', f"素材来源｜{srcname(f)}", '', f"原画编号｜{f['art'] if f['kind'] != 'svg' else '—（SVG）'}", '',
              f"是否需要新画｜{'是，' + f['art'] if f['kind'] == 'new' else '否'}", '',
              f"是否需要分层｜{'是（见要图单 ' + f['art'] + '）' if f['art'] in layered else '否'}", '',
              f"前后画面衔接｜{f['link'] or '直接切。'}", '', f"制作注意事项｜{f['note'] or '—'}", '']
    lay_row = f"{len(layered)} 张（{'、'.join(layered)}，各多一层）" if layered else '0 张'
    stats = f"""## 统计

| 项目 | 数量 |
|---|---|
| 实际画面数量 | {len(B.F)} |
| 独立旧原画数量 | {len(set(old_ids))} 张 |
| 旧原画使用次数 | {len(old_ids)} 次 |
| 新增完整原画数量 | {len(set(new_ids))} 张（使用 {len(new_ids)} 次） |
| 其中需要分层的新原画 | {lay_row} |
| SVG 与书中插画 | {sum(1 for f in B.F if f['kind'] == 'svg')} 页{A['extra']} |
| 预计连续停留最长的画面 | 画面 {longest['n']:02d}（约 {longest['sec']:g} 秒，{longest['title']}） |
| 全幕暂估 | 约 {tot:.0f} 秒，平均每个画面 {tot / len(B.F):.1f} 秒 |
"""
    L += [stats, tail.rstrip(), '']
    md = '\n'.join(L)
    # 核对：分镜里的旁白连起来 = 文稿这一幕（逐字、顺序、标点）
    got = ''.join('\n\n'.join(paras[i - 1] for i in f['p']) for f in B.F if f['p'])
    assert got.replace('\n', '') == ''.join(paras), '旁白和文稿不一致'
    blocks = re.findall(r'^旁白｜(.*?)\n\n素材来源｜', md, re.S | re.M)
    back = [x for b_ in blocks if not b_.startswith('（接上一段') for x in b_.split('\n\n')]
    assert back == paras, '写出的分镜里旁白和文稿不一致（顺序 / 遗漏 / 重复 / 改字）'
    open(os.path.join(EP2, f'storyboard-act{nn}.md'), 'w', encoding='utf-8').write(md)
    print(f'storyboard-act{nn}.md：{len(B.F)} 个画面，旧原画 {len(set(old_ids))} 张用 {len(old_ids)} 次，新原画 {len(set(new_ids))} 张，暂估 {tot:.0f} 秒；旁白 {len(paras)} 段逐字核对通过')
    A.update(title=title.split('\u3000', 1)[-1], paras=paras, KIND=KIND, srcname=srcname, narr=narr, old_ids=old_ids, new_ids=new_ids, layered=layered, head=head, tail=tail, stats=stats)

for A in ACTS: storyboard(A)
ACT03 = ep02_act03_page.check(ALLACTS[2][1])   # 第三幕是手写源稿：只核对，不重写
ACT04 = ep02_act04_page.check(ALLACTS[3][1])   # 第四幕同样是手写源稿

if '--publish' not in sys.argv: sys.exit()

# ---------- 网页 ----------
OUT = os.path.expanduser('~/luciacosmos/static/storybook'); LIB = os.path.join(OUT, 'art-library')
O2 = os.path.join(OUT, 'ep02-yogacara-world'); O3 = os.path.join(OUT, 'ep03-yogacara-experience')
for d in (LIB, O2, O3): os.makedirs(d, exist_ok=True)
A = os.path.join(ROOT, 'assets/art-library')
for fn in ('gallery.html', 'gallery.css', 'gallery.js', 'gallery-data.js'): shutil.copy(os.path.join(A, fn), LIB)
shutil.copytree(os.path.join(A, 'thumbs'), os.path.join(LIB, 'thumbs'), dirs_exist_ok=True)
GH = 'https://github.com/Luciacosmos/lucia-storybook/blob/main/'
LINKS = {}   # md 相对链接 → 已出成网页的页面
def inline(s, base):
    s = html.escape(s, quote=False)
    def lk(m):
        t, u = m.group(1), m.group(2)
        if u.startswith('http'): return f'<a href="{u}">{t}</a>'
        p = os.path.normpath(os.path.join(os.path.dirname(base), u.split('#')[0]))
        rel = os.path.relpath(p, ROOT)
        return f'<a href="{LINKS.get(rel, GH + rel)}">{t}</a>'
    s = re.sub(r'\[!\[[^\]]*\]\([^)]*\)\]\(([^)]+)\)', '', s)
    s = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', lk, s)
    s = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', s)
    return re.sub(r'`([^`]+)`', r'<code>\1</code>', s)
def conv(md, base):
    out, Ls, i = [], md.split('\n'), 0
    while i < len(Ls):
        l = Ls[i]
        if l.startswith('|'):
            rows = []
            while i < len(Ls) and Ls[i].startswith('|'): rows.append(Ls[i]); i += 1
            out.append('<div class="tw"><table>')
            for k, r in enumerate(rows):
                if k == 1: continue
                tag = 'th' if k == 0 else 'td'
                out.append('<tr>' + ''.join(f'<{tag}>{inline(x.strip(), base)}</{tag}>' for x in r.strip().strip('|').split('|')) + '</tr>')
            out.append('</table></div>'); continue
        m = re.match(r'(#+) (.*)', l)
        if m: n = min(len(m.group(1)), 3); out.append(f'<h{n}>{inline(m.group(2), base)}</h{n}>')
        elif l.startswith('<!--') or l.strip() == '---': out.append('<hr>' if l.strip() == '---' else '')
        elif l.startswith('> '): out.append(f'<blockquote>{inline(l[2:], base)}</blockquote>')
        elif l.strip() == '>': pass
        elif re.match(r'(- |\d+\. )', l): out.append(f'<li>{inline(re.sub(r"^(- |\d+[.] )", "", l), base)}</li>')
        elif l.strip(): out.append(f'<p>{inline(l, base)}</p>')
        i += 1
    return '\n'.join(out)
CSS = open(os.path.join(T, 'pages.css'), encoding='utf-8').read()
def page(path, title_, body, nav=True):
    up = os.path.relpath(OUT, os.path.dirname(path))
    navh = f'<nav><a href="{up}/ep02-yogacara-world/index.html">上下集总览</a> · <a href="{up}/ep02-yogacara-world/act01/index.html">第一幕试片</a> · <a href="{up}/ep02-yogacara-world/storyboard-act01.html">第一幕分镜审阅</a> · <a href="{up}/ep02-yogacara-world/storyboard-act02.html">第二幕分镜审阅</a> · <a href="{up}/ep02-yogacara-world/storyboard-act03.html">第三幕分镜审阅</a> · <a href="{up}/ep02-yogacara-world/act03/index.html">第三幕试片</a> · <a href="{up}/ep02-yogacara-world/storyboard-act04.html">第四幕分镜审阅</a> · <a href="{up}/ep02-yogacara-world/act04/index.html">第四幕试片</a> · <a href="{up}/ep02-yogacara-world/episode/index.html">前四幕连续</a> · <a href="{up}/art-library/gallery.html">原画库</a></nav>' if nav else ''
    open(path, 'w', encoding='utf-8').write(f'<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title_}</title><style>{CSS}</style></head><body>{navh}\n{body}\n</body></html>')
DOCS = [  # (md 相对仓库根, 输出文件, 网页标题)
 ('episodes/yogacara-part1-overview.md', O2 + '/index.html', '唯识学对占星学的启发（一）上下集 · 制作总览'),
 ('episodes/ep02-yogacara-world/script.md', O2 + '/script.html', '上集文稿（第一至六幕）'),
 ('episodes/ep03-yogacara-experience/script.md', O3 + '/script.html', '下集文稿（第七至十二幕）'),
 ('episodes/ep02-yogacara-world/production-status.md', O2 + '/production-status.html', '上集制作进度表'),
 ('episodes/ep03-yogacara-experience/production-status.md', O3 + '/production-status.html', '下集制作进度表'),
 ('episodes/ep02-yogacara-world/visual-plan.md', O2 + '/visual-plan.html', '上下集整体视觉策划'),
 ('episodes/ep03-yogacara-experience/visual-plan.md', O3 + '/visual-plan.html', '下集视觉策划'),
 ('episodes/ep02-yogacara-world/art-requests/act01.md', O2 + '/art-requests-act01.html', '第一幕要图单'),
 ('episodes/ep02-yogacara-world/art-requests/act02.md', O2 + '/art-requests-act02.html', '第二幕要图单'),
 ('episodes/ep02-yogacara-world/art-requests/act03.md', O2 + '/art-requests-act03.html', '第三幕要图单'),
 ('episodes/ep02-yogacara-world/art-requests/act03-addendum.md', O2 + '/art-requests-act03-addendum.html', '第三幕要图单补充（Lucia 已定）'),
 ('episodes/ep02-yogacara-world/art-requests/act04.md', O2 + '/art-requests-act04.html', '第四幕要图单'),
 ('episodes/ep02-yogacara-world/storyboard-act05.md', O2 + '/storyboard-act05.html', '第五幕分镜（ChatGPT 第一版）'),
 ('episodes/ep02-yogacara-world/art-requests/act05.md', O2 + '/art-requests-act05.html', '第五幕初步要图单（ChatGPT 第一版）'),
 ('episodes/ep02-yogacara-world/art-requests/act05-addendum.md', O2 + '/art-requests-act05-addendum.html', '第五幕要图单补充（Lucia 已定）'),
 ('episodes/ep02-yogacara-world/storyboard-act05-art-check.md', O2 + '/storyboard-act05-art-check.html', '第五幕首批原画验收'),
 ('episodes/ep02-yogacara-world/storyboard-act05-art-check-02.md', O2 + '/storyboard-act05-art-check-02.html', '第五幕原画验收（第二批）'),
 ('episodes/ep02-yogacara-world/preview/act05/README.md', O2 + '/act05-readme.html', '第五幕试片说明'),
 ('episodes/ep02-yogacara-world/storyboard-act05-check.md', O2 + '/storyboard-act05-check.html', '第五幕制作检查'),
 ('episodes/ep02-yogacara-world/storyboard-act06.md', O2 + '/storyboard-act06.html', '第六幕分镜（ChatGPT 第三版）'),
 ('episodes/ep02-yogacara-world/art-requests/act06.md', O2 + '/art-requests-act06.html', '第六幕复用检查与初步要图单（ChatGPT）'),
 ('episodes/ep02-yogacara-world/art-requests/act06-addendum.md', O2 + '/art-requests-act06-addendum.html', '第六幕要图单补充（Lucia 已定）'),
 ('episodes/ep02-yogacara-world/storyboard-act06-art-check.md', O2 + '/storyboard-act06-art-check.html', '第六幕首批原画验收'),
 ('episodes/ep02-yogacara-world/images/act06-red-shawl/README.md', O2 + '/act06-art-readme.html', '第六幕原画交接说明（ChatGPT）'),
 ('episodes/ep02-yogacara-world/storyboard-act06-check.md', O2 + '/storyboard-act06-check.html', '第六幕制作检查'),
 ('episodes/ep02-yogacara-world/art-review-act01.md', O2 + '/art-review-act01.html', '第一幕原画验收和镜头调整记录'),
 ('episodes/ep02-yogacara-world/README.md', O2 + '/readme.html', '上集说明'),
 ('episodes/ep03-yogacara-experience/README.md', O3 + '/index.html', '下集入口'),
]
SITE = 'https://sandbox.luciacosmos.com/static/storybook/'
for src, dst, _ in DOCS: LINKS[src] = SITE + os.path.relpath(dst, OUT)
for _a in ('act01', 'act02', 'act03', 'act04', 'act05', 'episode'): LINKS[f'episodes/ep02-yogacara-world/preview/{_a}/index.html'] = SITE + f'ep02-yogacara-world/{_a}/index.html'
for _n in ('03', '04'): LINKS[f'episodes/ep02-yogacara-world/storyboard-act{_n}-check.md'] = SITE + f'ep02-yogacara-world/storyboard-act{_n}-check.html'
for _n in ('01', '02', '03', '04'): LINKS[f'episodes/ep02-yogacara-world/storyboard-act{_n}.md'] = SITE + f'ep02-yogacara-world/storyboard-act{_n}.html'
for k in ('assets/art-library/README.md', 'assets/art-library/index.md', 'assets/art-library/gallery.html'): LINKS[k] = SITE + 'art-library/gallery.html'
for src, dst, t in DOCS:
    page(dst, t, conv(open(os.path.join(ROOT, src), encoding='utf-8').read(), os.path.join(ROOT, src)))

# ---------- 各幕分镜审阅页 ----------
def review(A):
    B, no = A['B'], A['no']; nn = f'{no:02d}'; paras, KIND, layered = A['paras'], A['KIND'], A['layered']
    def thumb(f, cls='th'):
        if f['kind'] == 'old' or (f['kind'] == 'new' and A['delivered']):
            art = f['art'] if f['kind'] == 'old' else A['thumb'](f['art'])
            cx, cy, z = f.get('crop') or (836, 470, 1)
            w, h = SIZE[art]
            vw, vh = w / z, h / z; x0 = min(max(cx - vw / 2, 0), w - vw); y0 = min(max(cy - vh / 2, 0), h - vh)
            px = 0 if z == 1 else x0 / (w - vw) * 100; py = 0 if z == 1 else y0 / (h - vh) * 100
            return f'<div class="{cls}" style="background-image:url(../art-library/thumbs/{art}.jpg);background-size:{z * 100:.0f}%;background-position:{px:.1f}% {py:.1f}%"></div>'
        if f['kind'] == 'new':
            z = (f.get('crop') or (0, 0, 1))[2]
            return f'<div class="{cls} todo"><b>{f["art"]}</b><span>待画：{html.escape(B.NEW[f["art"]][0])}{"（局部）" if z > 1 else ""}</span></div>'
        return f'<div class="{cls} svg"><b>书中插画</b><span>程序画</span></div>'
    base = os.path.join(EP2, f'storyboard-act{nn}.md')
    b = [f'<h1>第二集 · 第{CN[no]}幕｜{html.escape(A["title"])}</h1><p class="sub">《唯识学对占星学的启发（一）· 上》我们是如何认识这个世界的？　{A["sub"]}</p>',
         '<p class="legend"><span class="k old">已有原画 · 可以复用</span><span class="k new">' + KIND['new'] + '</span><span class="k lay">需要分层</span><span class="k svgk">SVG / 书中插画（程序画）</span><span class="k ask">待 Lucia 决定</span></p>',
         f'<p>页内：<a href="#strip">连续画面</a> · <a href="#narr">完整旁白</a> · <a href="#frames">逐个画面</a> · <a href="#old">复用清单</a> · <a href="#new">新增原画</a> · <a href="#join">前后衔接</a> · <a href="#ask">{A["asklabel"]}</a> · <a href="#stat">统计</a> · <a href="art-requests-act{nn}.html">要图单全文</a></p>',
         conv(A['head'].split('\n', 1)[1], base),
         f'<h2 id="strip">连续画面（按顺序，左右滑动）</h2><p class="sm">{A["strip"]}</p><div class="strip">']
    for f in B.F:
        b.append(f'<a href="#f{f["n"]}" class="cell">{thumb(f)}<i>{f["n"]:02d} {html.escape(f["title"])}<br>{f["sec"]:g} 秒</i></a>')
    b.append(f'</div><h2 id="narr">第{CN[no]}幕完整旁白（文稿原文，{len(paras)} 段）</h2>')
    for i, p in enumerate(paras, 1):
        bold = f'**{p}**' in raw
        b.append(f'<p class="n">{"<b>" if bold else ""}<small>{i}</small> {html.escape(p)}{"</b>" if bold else ""}</p>')
    b.append('<h2 id="frames">逐个画面</h2>')
    for f in B.F:
        tags = f'<span class="k {"old" if f["kind"] == "old" else "new" if f["kind"] == "new" else "svgk"}">{KIND[f["kind"]]}</span>' + ('<span class="k lay">需要分层</span>' if f['art'] in layered else '')
        rows = [('地点', f['place']), ('景别', f['shot']), ('画面', f['pic']), ('镜头', f['cam'])]
        b.append(f'<section id="f{f["n"]}"><h3>【画面 {f["n"]:02d}】{html.escape(f["title"])}　<small>暂估 {f["sec"]:g} 秒</small></h3>{tags}{thumb(f, "big")}')
        if f['kind'] == 'new': b.append(f'<p class="q"><b>构图说明｜</b>{html.escape(B.NEW[f["art"]][1])}</p>')
        b += [f'<p class="q"><b>{k}｜</b>{inline(v, base)}</p>' for k, v in rows]
        b.append(f'<p class="n"><b>旁白｜</b>{inline(A["narr"](f), base).replace(chr(10) + chr(10), "<br>")}</p>')
        b += [f'<p class="q"><b>{k}｜</b>{inline(v, base)}</p>' for k, v in [('素材来源', A['srcname'](f)), ('前后画面衔接', f['link'] or '直接切。'), ('制作注意事项', f['note'] or '—')]]
        b.append('</section>')
    b.append('<h2 id="old">原画复用清单（已有的旧画）</h2><div class="tw"><table><tr><th>原画</th><th>编号与来源</th><th>用在本幕</th><th>这次的新意思</th></tr>' if no > 1 else '<h2 id="old">原画复用清单（第一集的旧画）</h2><div class="tw"><table><tr><th>原画</th><th>编号与来源</th><th>用在本幕</th><th>这次的新意思</th></tr>')
    for a in dict.fromkeys(A['old_ids']):
        fs = [f for f in B.F if f['art'] == a]; c = CAT[a]
        b.append(f'<tr><td><img class="mini" src="../art-library/thumbs/{a}.jpg" alt=""></td><td><b>{a}</b><br>{c[2]}<br><code>{c[1]}</code></td><td>{"、".join("画面 %02d" % f["n"] for f in fs)}</td><td>{"；".join(html.escape(f["title"]) for f in fs)}</td></tr>')
    b.append('</table></div><h2 id="new">新增原画清单（都还没画）</h2><div class="tw"><table><tr><th>编号</th><th>画名</th><th>构图</th><th>用在</th><th>以后还会用</th></tr>')
    for k, (t, d) in B.NEW.items():
        fs = [f for f in B.F if f['art'] == k]
        b.append(f'<tr><td><b>{k}</b></td><td>{html.escape(t)}</td><td>{html.escape(d)}</td><td>{"、".join("%02d" % f["n"] for f in fs)}</td><td>{A["later"][k]}</td></tr>')
    b.append(f'</table></div><p>每一张的完整要求（尺寸、像素、参考图、不能画什么）见 <a href="art-requests-act{nn}.html">要图单</a>。</p>')
    t_html = conv(A['stats'] + '\n' + A['tail'], base)
    t_html = t_html.replace('<h2>统计</h2>', '<h2 id="stat">素材与画面预算统计</h2>')
    for hd, i_ in A['anchors']:
        assert f'<h2>{hd}</h2>' in t_html, hd
        t_html = t_html.replace(f'<h2>{hd}</h2>', f'<h2 id="{i_}">{hd}</h2>')
    b.append(t_html)
    page(O2 + f'/storyboard-act{nn}.html', f'第二集第{CN[no]}幕 · 分镜与要图单审阅', '\n'.join(b))
for A in ACTS: review(A)
ep02_act03_page.publish(ACT03, page, conv, inline, O2, raw)
ep02_act04_page.publish(ACT04, page, conv, inline, O2)
print('已发布到', OUT)
print(SITE + 'ep02-yogacara-world/index.html')
