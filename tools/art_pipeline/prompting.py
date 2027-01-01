"""把一张图的提示词拼出来：画风 → 人物 → 场景 → 各张参考图各继承什么 → 构图 → 禁止项 → 输出要求。

只带这一张图直接用得上的东西。整集旁白、别的镜头、没点名的原画一概不送。
"""
import hashlib, json, re
from pathlib import Path
import imaging, jobs

HERE = Path(__file__).resolve().parent
ROLE_EN = {
    'style': 'STYLE reference. Take only the drawing technique, line quality, paper texture and palette. Do not copy its subject, people, objects or composition.',
    'character': 'CHARACTER reference. Take only the named person\'s face, hair, build, age and clothing. Do not copy the layout of the sheet, its labels, or any other figure on it.',
    'environment': 'ENVIRONMENT reference. Take only the architecture, furniture style, materials, light and colour of the place. Do not copy any person standing or sitting in it.',
    'prop': 'PROP reference. Take only the named object\'s shape, material and colour.',
    'composition': 'COMPOSITION reference. Take only the camera position and the placement of masses. Do not copy its people or setting.',
    'base': 'BASE image. This is the picture being edited. Everything not explicitly named as changing must stay as it is.',
}


def _tpl(name):
    """读 prompts/ 下的模板，去掉 <!-- --> 里写给人看的中文说明。"""
    t = (HERE / 'prompts' / name).read_text(encoding='utf-8')
    return re.sub(r'<!--.*?-->', '', t, flags=re.S).strip()


def _lines(v):
    if not v:
        return ''
    return '\n'.join(f'- {x}' for x in v) if isinstance(v, list) else str(v).strip()


def build(ctx, actdata, job):
    """返回 dict：prompt（完整提示词）、images（要送的图：名字、字节、来源、哈希）、params、fingerprint。"""
    edit = job['type'] in ('edit', 'diff')
    out_w, out_h = job['output']['width'], job['output']['height']
    refs, images = [], []
    if edit:
        base_p = jobs.ep_path(ctx, job.get('base') or 'MISSING')
        refs.append({'n': 1, 'path': job.get('base') or '（没写）', 'role': 'base', 'sha256': imaging.sha256(base_p) if base_p.is_file() else 'MISSING', 'take': 'the whole picture', 'ignore': ''})
    for r in job['refs']:
        p = jobs.ep_path(ctx, r['path'])
        n = len(refs) + 1
        if not p.is_file():                      # 缺图：提示词照样拼出来给人看，但这张任务会被挡住
            refs.append({'n': n, 'path': r['path'], 'role': r['role'], 'sha256': 'MISSING', 'sent_size': '缺图',
                         'take': (r.get('take') or '').strip(), 'ignore': (r.get('ignore') or '').strip()})
            continue
        data, size = imaging.prepare_ref(p, r.get('max_side', ctx.cfg['ref_max_side']))
        refs.append({'n': n, 'path': r['path'], 'role': r['role'], 'sha256': imaging.sha256(p), 'sent_size': size,
                     'take': (r.get('take') or '').strip(), 'ignore': (r.get('ignore') or '').strip()})
        images.append({'name': f'ref{n:02d}-{r["role"]}.png', 'data': data, 'path': r['path']})

    parts = ['## 1. Series style\n' + _tpl('style.md')]
    chars = []
    for c in job['characters']:
        ch = actdata['characters'].get(c) or {'name_en': c, 'description': '(character design not registered yet)'}
        chars.append(f'- {ch["name_en"]}: {ch["description"].strip()}')
    if chars:
        parts.append('## 2. Characters in this picture\n' + '\n'.join(chars) + '\nOnly these people appear. Keep each of them recognisably the same person as in the character reference.')
    parts.append('## 3. Scene\n' + job['scene'].strip())
    if refs:
        ls = []
        for r in refs:
            s = f'- Image {r["n"]} — {ROLE_EN[r["role"]]}'
            if r['take']: s += f' Take: {r["take"]}'
            if r['ignore']: s += f' Do NOT copy: {r["ignore"]}'
            ls.append(s)
        parts.append('## 4. Reference images (in the order attached)\n' + '\n'.join(ls))
    comp = _lines(job.get('composition'))
    cont = _lines(job.get('continuity'))
    parts.append('## 5. Composition and framing\n' + (comp + '\n' if comp else '') + _tpl('editing.md' if edit else 'generation.md')
                 + ('\n\nContinuity with the other pictures of this act:\n' + cont if cont else ''))
    parts.append('## 6. Must not appear or change\n' + _lines(list(job['avoid']) + ctx.cfg.get('always_avoid', [])))
    parts.append('## 7. Output\n' + (f'Return the edited region only, same framing and scale as the attached base crop.' if edit else
                 f'One finished full-bleed 16:9 landscape illustration. It will be cropped to {out_w}×{out_h}; keep faces, hands and key props away from the outer 3% of the frame.')
                 + ' Clean artwork only: no border, caption, watermark, signature or text overlay.')
    prompt = '\n\n'.join(parts)
    params = {'model': job['model'], 'quality': job['quality'], 'complexity': job.get('complexity'),
              'api_size': job.get('api_size'), 'output': job['output'], 'type': job['type']}
    fp_src = {'prompt': prompt, 'params': params, 'refs': [(r['path'], r['sha256'], r['role']) for r in refs],
              'region': job.get('region'), 'feather': job.get('feather'), 'pad': job.get('pad')}
    fp = hashlib.sha256(json.dumps(fp_src, ensure_ascii=False, sort_keys=True).encode()).hexdigest()
    return {'prompt': prompt, 'images': images, 'refs': refs, 'params': params, 'fingerprint': fp}


def review_md(job, built, extra=''):
    """给人看的提示词存档：提示词全文 + 参考图清单和哈希 + 参数。"""
    rows = '\n'.join(f'| {r["n"]} | `{r["path"]}` | {jobs.ROLES[r["role"]]} | `{r["sha256"][:16]}` | {r.get("sent_size", "原尺寸取块")} |' for r in built['refs'])
    p = built['params']
    return (f'# {job["id"]} {job.get("title", "")}｜提示词存档\n\n'
            f'- 集 / 幕 / 图号 / 分镜：{job["episode"]} / {job["act"]} / {job["id"]} / {job.get("shot", "")}\n'
            f'- 任务类型：{jobs.TYPES[job["type"]]}\n- 模型：{p["model"]}　质量：{p["quality"]}　复杂度：{p["complexity"] or "默认"}　接口尺寸：{p["api_size"] or "按取块"}\n'
            f'- 输出：{p["output"]["width"]}×{p["output"]["height"]} {p["output"].get("format", "png")}\n- 指纹：`{built["fingerprint"][:16]}`（提示词、参数、参考图有一样变了，指纹就变，会记成新版本）\n{extra}\n'
            f'## 参考图（按送出的顺序）\n\n| 序号 | 文件 | 用途 | sha256 前 16 位 | 送出尺寸 |\n|---|---|---|---|---|\n{rows or "| — | 不带参考图 | | | |"}\n\n'
            f'## 提示词全文\n\n```text\n{built["prompt"]}\n```\n')
