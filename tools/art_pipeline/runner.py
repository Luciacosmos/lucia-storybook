"""跑一张图：检查能不能画 → 拼提示词 → （模拟 / 真实）调用 → 存原始返回 → 转尺寸或局部合成 → 技术检查 → 存成候选版本。"""
import io, json
from pathlib import Path
from PIL import Image
import api, budget as budget_mod, composite, imaging, jobs, prompting


class Blocked(Exception):
    def __init__(self, reasons):
        super().__init__('；'.join(reasons)); self.reasons = reasons


def make_budget(ctx):
    return budget_mod.Budget(ctx.jobs_dir / 'budget.yaml', ctx.jobs_dir / 'ledger.jsonl', ctx.cfg)


def prepare(ctx, actdata, job):
    """拼好提示词和请求。局部修改任务在这里取块、做蒙版。不联网。"""
    built = prompting.build(ctx, actdata, job)
    edit = job['type'] in ('edit', 'diff')
    req = {'model': job['model'], 'quality': job['quality'], 'complexity': job.get('complexity'), 'prompt': built['prompt']}
    plan = mask = base = None
    if edit:
        base = Image.open(jobs.ep_path(ctx, job['base'])).convert('RGB')
        mask = composite.region_mask(base.size, job['region'], root=ctx.ep)
        plan = composite.plan_crop(base.size, mask, pad=job.get('pad', 96))
        if job.get('crop'):                              # 手工指定取块（例如要和以前某次调用用同一块）：crop: [x0, y0, 宽, 高]，api_size: 宽x高
            aw, ah = [int(v) for v in str(job['api_size']).split('x')]
            plan = {'box': list(job['crop']), 'k': round(aw / job['crop'][2], 4), 'api_size': [aw, ah], 'bbox': list(mask.getbbox())}
        crop, rgba = composite.extract(base, mask, plan)
        req.update(kind='edit', size='%dx%d' % tuple(plan['api_size']), mask=imaging.png_bytes(rgba),
                   images=[{'name': 'base-crop.png', 'data': imaging.png_bytes(crop), 'path': job['base']}] + built['images'])
    else:
        req.update(kind='edit' if built['images'] else 'generate', size=job['api_size'], images=built['images'], mask=None)
    return built, req, {'plan': plan, 'mask': mask, 'base': base}


def request_summary(req):
    return {'kind': 'images.' + req['kind'], 'model': req['model'], 'size': req['size'], 'quality': req['quality'],
            'complexity': req.get('complexity'), 'n': 1, 'images': [{'name': i['name'], 'from': i['path'], 'bytes': len(i['data'])} for i in req['images']],
            'mask_bytes': len(req['mask']) if req.get('mask') else None, 'prompt_chars': len(req['prompt'])}


def run(ctx, act, job_id, mode='dry', client=None, again=False, log=print):
    """mode: dry（默认，不调用）/ mock（模拟返回）/ generate（真实付费调用）。返回结果 dict。"""
    actdata = jobs.load_act(ctx, act)
    job = jobs.get_job(actdata, job_id)
    cdir = ctx.cand(act, job_id)
    why = jobs.blockers(ctx, actdata, job)
    if why:
        st = jobs.load_state(ctx, act, job_id)
        if st.get('status') not in ('approved', 'adopted'):
            st['status'], st['blocked_reasons'] = 'blocked', why
            jobs.save_state(ctx, act, job_id, st)
        raise Blocked(why)
    built, req, ed = prepare(ctx, actdata, job)
    summary = request_summary(req)

    if mode == 'dry':
        d = cdir / 'dryrun'
        imaging.atomic_write(d / 'prompt.md', prompting.review_md(job, built, '- 这是模拟运行，没有调用接口，没有花钱。').encode(), overwrite=True)
        imaging.atomic_write(d / 'request.json', json.dumps(summary, ensure_ascii=False, indent=1).encode(), overwrite=True)
        if ed['plan']:
            imaging.atomic_write(d / 'base-crop.png', req['images'][0]['data'], overwrite=True)
            imaging.atomic_write(d / 'mask.png', req['mask'], overwrite=True)
        return {'mode': 'dry', 'fingerprint': built['fingerprint'], 'request': summary, 'dir': ctx.rel(d)}

    mock = mode == 'mock'
    prefix = 'mock' if mock else 'v'
    for v in jobs.versions(ctx, act, job_id):                       # 断点续跑：同一份任务已经有结果就不再调
        if v.get('fingerprint') == built['fingerprint'] and bool(v.get('mock')) == mock and v.get('status') != 'rejected' \
                and v.get('tech', {}).get('ok') and not again:
            return {'mode': mode, 'skipped': True, 'version': v['version'],
                    'why': f'{job_id} 的这份任务已经有 {v["version"]}（内容没变），没有再调用。要再画一版加 --again。'}

    bud = call_id = auth = None
    if not mock:
        bud = make_budget(ctx)
        bud.check(act, job_id, job['model'], job['quality'], job['max_calls'])         # 没授权、超次数、超预算、已停住：在这里抛出
        if client is None:
            client = api.RealClient(ctx.cfg)                                           # 没有密钥也在记账之前就停
        call_id, auth = bud.begin(act, job_id, job['model'], job['quality'], job['max_calls'], built['fingerprint'])
    elif client is None:
        client = api.MockClient()

    ver = jobs.next_version(ctx, act, job_id, prefix)
    meta = {'version': ver, 'job': job_id, 'act': act, 'episode': ctx.episode, 'shot': job.get('shot'), 'type': job['type'], 'mock': mock,
            'fingerprint': built['fingerprint'], 'params': built['params'], 'request': summary, 'refs': built['refs'],
            'created': budget_mod.now(), 'call_id': call_id, 'status': 'rejected', 'notes': []}
    try:
        res = client.call(req)
    except api.ApiError as e:
        reason = None
        if bud:
            _, reason = bud.finish(call_id, auth, e.status, error=str(e), charged=e.charged)
        meta.update(error=str(e), tech={'ok': False, 'problems': [f'调用没成功：{e}']})
        _write_meta(cdir, ver, meta)
        return {'mode': mode, 'ok': False, 'version': ver, 'error': str(e), 'halt': reason}

    usd = halt = None
    if bud:
        usd, halt = bud.finish(call_id, auth, 'ok', usage=res.usage, request_id=res.request_id, elapsed=res.elapsed)
    else:
        usd = budget_mod.usage_cost(res.usage, ctx.cfg['pricing_per_million'])
    meta.update(request_id=res.request_id, usage=res.usage, usd_estimate=None if mock else usd, usd_if_real=usd if mock else None, elapsed_s=res.elapsed)

    raw = imaging.tech_check(res.image, allow_alpha=True)            # 原始返回先原样留下，再查
    meta['raw'] = {k: raw.get(k) for k in ('width', 'height', 'mode', 'bytes', 'sha256', 'problems')}
    raw_name = f'{ver}.raw.png' if not raw['problems'] else f'{ver}.raw.bad'
    imaging.atomic_write(cdir / raw_name, res.image)
    meta['raw']['file'] = raw_name
    if raw['problems']:
        meta['tech'] = {'ok': False, 'problems': ['接口返回的图不完整或打不开：' + '；'.join(raw['problems'])]}
        meta['notes'].append('没有生成候选图。这次调用已经记账；不自动重调。')
        _write_meta(cdir, ver, meta)
        return {'mode': mode, 'ok': False, 'version': ver, 'tech': meta['tech'], 'usd': usd, 'halt': halt}

    got = Image.open(io.BytesIO(res.image)); got.load(); got = got.convert('RGB')
    size = (job['output']['width'], job['output']['height'])
    if ed['plan']:
        if list(got.size) != ed['plan']['api_size']:
            meta['notes'].append(f'接口返回 {got.size}，要的是 {ed["plan"]["api_size"]}；已缩回取块尺寸。')
        final, m = composite.composite(ed['base'], got, ed['mask'], ed['plan'], feather=job.get('feather', 6))
        meta['edit'] = dict(m, plan=ed['plan'], feather=job.get('feather', 6), base=job['base'], base_sha256=imaging.sha256(jobs.ep_path(ctx, job['base'])))
        meta['edit']['files'] = composite.acceptance(ed['base'], final, ed['mask'], cdir, ver)
    else:
        final, info = imaging.fit_cover(got, size)
        meta['convert'] = info
    data = imaging.png_bytes(final)
    tech = imaging.tech_check(data, expect=size)
    dup = imaging.find_same_hash(tech['sha256'], [ctx.cand_root, ctx.images])
    if dup:
        tech['problems'].append('和已有文件内容完全相同：' + '、'.join(ctx.rel(p) for p in dup)); tech['ok'] = False
    if ed['plan'] and not meta['edit']['ok']:
        tech['problems'] += meta['edit']['problems']; tech['ok'] = False
    if tech['ok']:
        imaging.atomic_write(cdir / f'{ver}.png', data, verify=lambda b: _must_ok(b, size))     # 文件名已存在会报错，不覆盖
        meta['file'] = f'{ver}.png'
    meta['tech'] = tech
    meta['status'] = 'review' if tech['ok'] else 'rejected'
    imaging.atomic_write(cdir / f'{ver}.prompt.md', prompting.review_md(job, built, f'- 版本：{ver}{"（模拟，不是接口画的）" if mock else ""}').encode())
    _write_meta(cdir, ver, meta)
    st = jobs.load_state(ctx, act, job_id)
    st['versions'][ver] = meta['status']
    if st.get('status') not in ('approved', 'adopted') and not mock:
        st['status'] = 'review' if tech['ok'] else (st.get('status') or 'pending')
    st.pop('blocked_reasons', None)
    jobs.save_state(ctx, act, job_id, st)
    return {'mode': mode, 'ok': tech['ok'], 'version': ver, 'file': ctx.rel(cdir / f'{ver}.png') if tech['ok'] else None,
            'tech': tech, 'usd': usd, 'halt': halt, 'usage': res.usage, 'elapsed': res.elapsed}


def _must_ok(b, size):
    t = imaging.tech_check(b, expect=size)
    if not t['ok']:
        raise IOError('写出的文件没通过检查：' + '；'.join(t['problems']))


def _write_meta(cdir, ver, meta):
    imaging.atomic_write(cdir / f'{ver}.json', json.dumps(meta, ensure_ascii=False, indent=1).encode(), overwrite=True)


def recheck(ctx, act, job_id):
    """重新检查已经存下来的候选图（文件有没有坏、尺寸、重复、差分图区域外是否为 0）。"""
    actdata = jobs.load_act(ctx, act); job = jobs.get_job(actdata, job_id)
    size = (job['output']['width'], job['output']['height'])
    out = []
    for v in jobs.versions(ctx, act, job_id):
        f = ctx.cand(act, job_id) / (v.get('file') or '')
        if not v.get('file') or not f.is_file():
            out.append((v['version'], False, v.get('tech', {}).get('problems') or ['没有候选图文件'])); continue
        t = imaging.tech_check(f.read_bytes(), expect=size)
        dup = imaging.find_same_hash(t['sha256'], [ctx.cand_root, ctx.images], skip=f)
        if dup:
            t['problems'].append('和已有文件内容完全相同：' + '、'.join(ctx.rel(p) for p in dup))
        if v.get('edit') and jobs.ep_path(ctx, v['edit']['base']).is_file():
            base = Image.open(jobs.ep_path(ctx, v['edit']['base']))
            if imaging.sha256(jobs.ep_path(ctx, v['edit']['base'])) != v['edit']['base_sha256']:
                t['problems'].append('母图在生成之后变过了，差分不再可信')
            else:
                m = composite.measure(base, Image.open(f), composite.region_mask(base.size, job['region'], root=ctx.ep))
                t['problems'] += m['problems']
        out.append((v['version'], not t['problems'], t['problems']))
    return out


def mark(ctx, act, job_id, ver, status, by, note=''):
    if status not in ('review', 'revise', 'approved', 'rejected'):
        raise jobs.JobError('状态只能标 review / revise / approved / rejected；采用要用 adopt 命令')
    cdir = ctx.cand(act, job_id); f = cdir / f'{ver}.json'
    if not f.exists():
        raise jobs.JobError(f'没有 {job_id} {ver}')
    meta = json.loads(f.read_text(encoding='utf-8'))
    if status == 'approved' and (meta.get('mock') or not meta.get('tech', {}).get('ok')):
        raise jobs.JobError('模拟图和没过技术检查的图不能标通过')
    meta['status'] = status; meta.setdefault('reviews', []).append({'at': budget_mod.now(), 'by': by, 'status': status, 'note': note})
    _write_meta(cdir, ver, meta)
    st = jobs.load_state(ctx, act, job_id)
    st['versions'][ver] = status
    if st.get('status') != 'adopted':
        vs = [s for k, s in st['versions'].items() if not k.startswith('mock')]
        st['status'] = 'approved' if 'approved' in vs else 'review' if 'review' in vs else 'revise' if 'revise' in vs else 'pending'
    st['history'].append({'at': budget_mod.now(), 'by': by, 'version': ver, 'status': status, 'note': note})
    jobs.save_state(ctx, act, job_id, st)
    return meta


def adopt(ctx, act, job_id, ver, approved_by, note='', replace=False):
    """把候选版本放进正式 images/。只有这条命令会写正式目录；要写明是谁批准的；默认不覆盖。"""
    actdata = jobs.load_act(ctx, act); job = jobs.get_job(actdata, job_id)
    if not approved_by or not approved_by.strip():
        raise jobs.JobError('采用必须写明谁批准的（--approved-by）')
    if not job.get('adopt_as'):
        raise jobs.JobError(f'{job_id} 没有写 adopt_as（正式文件名）')
    cdir = ctx.cand(act, job_id); mf = cdir / f'{ver}.json'
    if not mf.exists():
        raise jobs.JobError(f'没有 {job_id} {ver}')
    meta = json.loads(mf.read_text(encoding='utf-8'))
    if meta.get('mock'):
        raise jobs.JobError('模拟图不能采用')
    src = cdir / (meta.get('file') or 'x')
    size = (job['output']['width'], job['output']['height'])
    if not src.is_file() or not imaging.tech_check(src.read_bytes(), expect=size)['ok']:
        raise jobs.JobError('这一版没有通过技术检查，不能采用')
    if meta.get('status') != 'approved':
        raise jobs.JobError(f'这一版现在是「{jobs.STATUS[meta.get("status")]}」，要先标成已通过（mark … approved）再采用')
    dest = ctx.ep / job['adopt_as']
    if ctx.cand_root.resolve() in dest.resolve().parents:
        raise jobs.JobError('adopt_as 不能指到候选目录里')
    kept = None
    if dest.exists():
        if not replace:
            raise jobs.JobError(f'正式原画 {ctx.rel(dest)} 已经存在，不覆盖。确实要替换：先得到明确批准，再加 --replace（旧版会另存）。')
        kept = dest.parent / 'replaced' / f'{dest.stem}-{budget_mod.now()[:10]}-{imaging.sha256(dest)[:8]}{dest.suffix}'
        imaging.atomic_write(kept, dest.read_bytes())
    imaging.atomic_write(dest, src.read_bytes(), overwrite=bool(kept), verify=lambda b: _must_ok(b, size))
    rec = {'at': budget_mod.now(), 'by': approved_by, 'version': ver, 'to': ctx.rel(dest), 'sha256': imaging.sha256(dest),
           'replaced_old_kept_as': ctx.rel(kept) if kept else None, 'note': note}
    meta['status'] = 'adopted'; meta['adopted'] = rec; _write_meta(cdir, ver, meta)
    st = jobs.load_state(ctx, act, job_id)
    st['status'], st['adopted'] = 'adopted', rec; st['versions'][ver] = 'adopted'; st['history'].append(dict(rec, status='adopted'))
    jobs.save_state(ctx, act, job_id, st)
    return rec
