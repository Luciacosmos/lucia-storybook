"""静态审图页：一幕的候选图集中放在一页里。纯 HTML + 一个 CSS 文件，没有脚本、没有内联样式（沙盒站的安全策略不许）。

页面放在 art-candidates/<幕>/review/，图片转成 JPG 放在同一个文件夹里，所以整个文件夹拷到哪里都能看。
技术检查通过 ≠ 画得好。页面只把材料摆齐，审美由人看。
"""
import html, json, shutil
from pathlib import Path
from PIL import Image
import jobs, runner

CSS = (Path(__file__).resolve().parent / 'review.css')


def _jpg(src, dest, width=None, q=88):
    if dest.exists() and dest.stat().st_mtime >= Path(src).stat().st_mtime:
        return
    im = Image.open(src).convert('RGB')
    if width and im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(dest, 'JPEG', quality=q)


def e(s):
    return html.escape(str(s if s is not None else ''))


def build(ctx, act):
    actdata = jobs.load_act(ctx, act)
    out = ctx.cand_root / act / 'review'; img = out / 'img'
    prm = out / 'prompts'
    img.mkdir(parents=True, exist_ok=True); prm.mkdir(exist_ok=True)
    shutil.copyfile(CSS, out / 'review.css')
    bud = runner.make_budget(ctx)
    calls = bud.calls()
    body, tot_calls, tot_usd, n_ver = [], 0, 0.0, 0
    for job in actdata['jobs']:
        jid = job['id']
        status, why = jobs.effective_status(ctx, actdata, job)
        vs = jobs.versions(ctx, act, jid)
        jc = [c for c in calls if c.get('job') == jid and c.get('act') == act]
        jusd = sum(c.get('usd') or 0 for c in jc)
        tot_calls += len(jc); tot_usd += jusd
        h = [f'<section class="job" id="{e(jid)}"><h2>{e(jid)}　{e(job.get("title"))} <span class="st st-{status}">{jobs.STATUS[status]}</span></h2>',
             f'<p class="meta">分镜 {e(job.get("shot"))}｜{jobs.TYPES[job["type"]]}｜{e(job["model"])} · {e(job["quality"])}｜真实调用 {len(jc)} 次（上限 {job["max_calls"]}），估算 {jusd:.4f} 美元</p>']
        if why:
            h.append('<ul class="why">' + ''.join(f'<li>{e(w)}</li>' for w in why) + '</ul>')
        if job.get('narration'):
            h.append(f'<blockquote>{e(job["narration"])}</blockquote>')
        dp = ctx.cand(act, jid) / 'dryrun' / 'prompt.md'
        if dp.exists():
            shutil.copyfile(dp, prm / f'{jid}-draft.txt')
            h.append(f'<p class="meta"><a href="prompts/{e(jid)}-draft.txt">这张图的完整提示词（模拟运行存的草稿）</a></p>')
        if job.get('brief'):
            h.append(f'<p class="brief">{e(job["brief"]).replace(chr(10), "<br>")}</p>')
        refs = []
        base_rel = job.get('base')
        for r in ([{'path': base_rel, 'role': 'base'}] if base_rel else []) + job['refs']:
            p = jobs.ep_path(ctx, r['path'])
            name = f'ref-{jid}-{Path(r["path"]).stem}.jpg'
            if p.is_file():
                _jpg(p, img / name, 480)
                pic = f'<img src="img/{e(name)}" alt="">'
            else:
                pic = '<div class="missing">缺图</div>'
            refs.append(f'<figure>{pic}<figcaption><b>{jobs.ROLES.get(r["role"], r["role"])}</b> {e(r["path"])}<br>{e(r.get("take_zh") or "")}</figcaption></figure>')
        if refs:
            h.append('<h3>参考图</h3><div class="refs">' + ''.join(refs) + '</div>')
        shown = [v for v in vs if v.get('file')]
        if len(shown) > 1:
            row = []
            for v in shown:
                n = f'{jid}-{v["version"]}.jpg'; _jpg(ctx.cand(act, jid) / v['file'], img / n, 1672)
                row.append(f'<figure><img src="img/{e(n)}" alt=""><figcaption>{e(v["version"])}　{jobs.STATUS[v["status"]]}</figcaption></figure>')
            h.append('<h3>版本对比</h3><div class="versions">' + ''.join(row) + '</div>')
        if not vs:
            h.append('<p class="none">还没有候选图。</p>')
        for v in vs:
            n_ver += 1
            t = v.get('tech') or {}
            tag = '（模拟图，不是接口画的）' if v.get('mock') else ''
            h.append(f'<article class="ver"><h3>{e(v["version"])}{tag} <span class="st st-{v["status"]}">{jobs.STATUS[v["status"]]}</span></h3>')
            if v.get('file'):
                n = f'{jid}-{v["version"]}.jpg'; _jpg(ctx.cand(act, jid) / v['file'], img / n, 1672)
                h.append(f'<a href="img/{e(n)}"><img class="big" src="img/{e(n)}" alt=""></a>')
                sub = (job.get('narration') or '字幕在这里，占画面底部两成')[:32]
                h.append(f'<p class="cap">手机横屏预览（约 700 像素宽）：虚线框 = 主要信息安全区，底部灰带 = 字幕区</p>'
                         f'<div class="phone"><img src="img/{e(n)}" alt=""><div class="safe"></div><div class="band"><span>{e(sub[:16])}<br>{e(sub[16:32])}</span></div></div>')
            ed = v.get('edit')
            if ed and v.get('file'):
                bn = f'ref-{jid}-{Path(ed["base"]).stem}.jpg'
                files = ed.get('files', {})
                for k in ('mask', 'diff'):
                    _jpg(ctx.cand(act, jid) / files[k], img / f'{jid}-{v["version"]}-{k}.jpg', 836)
                shutil.copyfile(ctx.cand(act, jid) / files['zoom'], img / f'{jid}-{v["version"]}-zoom.jpg')
                h.append('<h4>差分验收</h4><div class="versions">'
                         f'<figure><img src="img/{e(bn)}" alt=""><figcaption>修改前（母图）</figcaption></figure>'
                         f'<figure><img src="img/{e(jid)}-{e(v["version"])}-mask.jpg" alt=""><figcaption>允许修改的区域（白）</figcaption></figure>'
                         f'<figure><img src="img/{e(jid)}-{e(v["version"])}-diff.jpg" alt=""><figcaption>像素差异（亮度 ×8，红线 = 区域边界）</figcaption></figure></div>'
                         f'<figure class="zoom"><img src="img/{e(jid)}-{e(v["version"])}-zoom.jpg" alt=""><figcaption>修改区域放大：左 = 修改前，右 = 修改后</figcaption></figure>'
                         f'<p class="meta">区域外不同的像素：<b>{ed["outside_diff_pixels"]}</b>（必须为 0）｜实际变化包围盒 {ed["changed_bbox"]}｜变化像素 {ed["changed_pixels"]}｜允许区域包围盒 {ed["region_bbox"]}</p>')
            pm = ctx.cand(act, jid) / f'{v["version"]}.prompt.md'
            if pm.exists():
                shutil.copyfile(pm, prm / f'{jid}-{v["version"]}.txt')
            probs = ''.join(f'<li>{e(p)}</li>' for p in t.get('problems', []))
            u = v.get('usage') or {}
            cost = '模拟，0 美元' if v.get('mock') else f'估算 {v.get("usd_estimate")} 美元'
            h.append(f'<p class="meta">技术检查：<b class="{"ok" if t.get("ok") else "bad"}">{"通过" if t.get("ok") else "未通过"}</b>'
                     f'｜{t.get("width", "?")}×{t.get("height", "?")} {e(t.get("mode", ""))}｜接口原图 {(v.get("raw") or {}).get("width", "?")}×{(v.get("raw") or {}).get("height", "?")}'
                     f'｜{e(v.get("created"))}｜用时 {e(v.get("elapsed_s"))} 秒｜用量 进 {u.get("input_tokens", "–")} / 出 {u.get("output_tokens", "–")}｜{cost}'
                     f'｜请求号 {e(v.get("request_id"))}｜<a href="prompts/{e(jid)}-{e(v["version"])}.txt">提示词</a></p>')
            if probs:
                h.append(f'<ul class="why">{probs}</ul>')
            for r in v.get('reviews', []):
                h.append(f'<p class="note">{e(r["at"][:10])} {e(r["by"])}：{jobs.STATUS[r["status"]]}　{e(r.get("note"))}</p>')
            h.append('</article>')
        h.append('</section>')
        body.append('\n'.join(h))
    nav = ' · '.join(f'<a href="#{e(j["id"])}">{e(j["id"])}</a>' for j in actdata['jobs'])
    a = bud.active()
    auth = (f'授权 {e(a["id"])}：最多 {a["max_calls"]} 次、{a["max_usd"]} 美元，已用 {bud.state(a["id"])["calls"]} 次、约 {bud.state(a["id"])["spent_usd"]} 美元' if a else '目前没有付费授权，只做过模拟')
    page = (f'<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<title>候选原画审阅｜{e(ctx.episode)} {e(act)}</title><link rel="stylesheet" href="review.css"></head><body>'
            f'<h1>候选原画审阅｜{e(actdata["doc"].get("title", ""))}（{e(ctx.episode)} {e(act)}）</h1>'
            f'<p class="meta">候选版本 {n_ver} 个｜真实调用 {tot_calls} 次｜估算合计 {tot_usd:.4f} 美元｜{auth}</p>'
            f'<p class="warn">这里全是候选图，不是正式原画。技术检查通过只说明文件完整、尺寸对；画得好不好、人物像不像、情感对不对，要人看了才算。</p>'
            f'<nav>{nav}</nav>' + '\n'.join(body) + '</body></html>')
    (out / 'index.html').write_text(page, encoding='utf-8')
    return out


def publish(ctx, act, dest):
    """把审图页整个文件夹拷到预览目录（例如沙盒站的 static 下）。"""
    src = build(ctx, act)
    dest = Path(dest).expanduser()
    dest.mkdir(parents=True, exist_ok=True)
    shutil.copytree(src, dest, dirs_exist_ok=True)
    return dest
