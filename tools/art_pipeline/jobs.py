"""配置、任务清单、候选图状态。任务清单是人写的 YAML（程序不改它）；运行中的状态记在候选目录的 job.json 里。"""
import copy, json
from pathlib import Path
import yaml
import imaging

HERE = Path(__file__).resolve().parent
STATUS = {'pending': '待生成', 'review': '待审阅', 'revise': '待修改', 'approved': '已通过',
          'adopted': '已采用', 'rejected': '已淘汰', 'blocked': '阻塞'}
ROLES = {'style': '画风参考', 'character': '人物参考', 'environment': '建筑和场景参考', 'prop': '道具参考',
         'composition': '构图参考', 'base': '必须保留的母图'}
TYPES = {'new': '新画', 'edit': '局部修改', 'diff': '差分图'}


class JobError(Exception):
    pass


def load_config(root=None):
    cfg = yaml.safe_load((HERE / 'config.example.yaml').read_text(encoding='utf-8'))
    local = HERE / 'config.yaml'
    if local.exists():
        cfg.update(yaml.safe_load(local.read_text(encoding='utf-8')) or {})
    cfg['root'] = str(Path(root) if root else HERE.parent.parent)
    return cfg


class Ctx:
    """一集里的各个位置。"""
    def __init__(self, cfg, episode=None):
        self.cfg = cfg
        self.root = Path(cfg['root'])
        self.episode = episode or cfg['default_episode']
        self.ep = self.root / 'episodes' / self.episode
        self.jobs_dir = self.ep / 'art-jobs'
        self.cand_root = self.ep / 'art-candidates'
        self.images = self.ep / 'images'

    def act_file(self, act):
        return self.jobs_dir / f'{act}.yaml'

    def cand(self, act, job_id):
        return self.cand_root / act / job_id

    def rel(self, p):
        try:
            return str(Path(p).resolve().relative_to(self.root.resolve()))
        except ValueError:
            return str(p)


def load_act(ctx, act):
    f = ctx.act_file(act)
    if not f.exists():
        raise JobError(f'没有任务清单 {ctx.rel(f)}')
    doc = yaml.safe_load(f.read_text(encoding='utf-8'))
    defaults = doc.get('defaults') or {}
    chars = {}
    cf = ctx.jobs_dir / 'characters.yaml'
    if cf.exists():
        chars = (yaml.safe_load(cf.read_text(encoding='utf-8')) or {}).get('characters') or {}
    jobs = []
    for j in doc.get('jobs') or []:
        job = copy.deepcopy(defaults); job.update(j)
        for k in ('id', 'type', 'scene'):
            if not job.get(k):
                raise JobError(f'{f.name} 里有任务缺少 {k}：{j.get("id", j)}')
        if job['type'] not in TYPES:
            raise JobError(f'{job["id"]} 的 type 要写 new / edit / diff')
        job.setdefault('refs', []); job.setdefault('depends_on', []); job.setdefault('characters', [])
        job.setdefault('avoid', []); job.setdefault('max_calls', 2)
        job['episode'], job['act'] = ctx.episode, act
        jobs.append(job)
    ids = [j['id'] for j in jobs]
    if len(ids) != len(set(ids)):
        raise JobError(f'{f.name} 里有重复的图号')
    return {'doc': doc, 'jobs': jobs, 'characters': chars}


def get_job(actdata, job_id):
    for j in actdata['jobs']:
        if j['id'] == job_id:
            return j
    raise JobError(f'任务清单里没有 {job_id}（有：{", ".join(j["id"] for j in actdata["jobs"])}）')


def ep_path(ctx, rel):
    """任务清单里的相对路径：先当本集目录下的，找不到再当仓库根下的。"""
    p = ctx.ep / rel
    return p if p.exists() else (ctx.root / rel if (ctx.root / rel).exists() else p)


# ---------- 运行状态 ----------
def load_state(ctx, act, job_id):
    f = ctx.cand(act, job_id) / 'job.json'
    if f.exists():
        return json.loads(f.read_text(encoding='utf-8'))
    return {'status': None, 'versions': {}, 'adopted': None, 'history': []}


def save_state(ctx, act, job_id, st):
    imaging.atomic_write(ctx.cand(act, job_id) / 'job.json', json.dumps(st, ensure_ascii=False, indent=1).encode(), overwrite=True)


def blockers(ctx, actdata, job):
    """这张图现在为什么不能画。空列表 = 可以。"""
    why = []
    if job.get('status') == 'blocked':
        why.append('任务清单标了阻塞：' + (job.get('blocked_reason') or '没写原因'))
    for d in job['depends_on']:
        try:
            dj = get_job(actdata, d)
        except JobError:
            why.append(f'前置任务 {d} 不在这份清单里'); continue
        st = load_state(ctx, job['act'], d)
        if st.get('status') not in ('approved', 'adopted'):
            why.append(f'前置任务 {d}（{dj.get("title", "")}）还没通过，现在是「{STATUS.get(st.get("status") or "pending")}」')
    for c in job['characters']:
        ch = actdata['characters'].get(c)
        if not ch:
            why.append(f'人物设定 {c} 没有登记在 characters.yaml')
        elif ch.get('status') != 'approved':
            why.append(f'人物设定 {c}（{ch.get("name", "")}）还没定稿：{ch.get("note", "")}')
    for r in job['refs']:
        if r.get('required', True) and not ep_path(ctx, r['path']).is_file():
            why.append(f'缺参考图 {r["path"]}（{ROLES.get(r.get("role"), r.get("role"))}）')
    if job['type'] in ('edit', 'diff'):
        if not job.get('base'):
            why.append('局部修改任务没有写母图 base')
        elif not ep_path(ctx, job['base']).is_file():
            why.append(f'缺母图 {job["base"]}')
        if not job.get('region'):
            why.append('局部修改任务没有写允许修改的区域 region')
        else:
            for r in (job['region'] if isinstance(job['region'], list) else [job['region']]):
                if 'mask' in r and not ep_path(ctx, r['mask']).is_file():
                    why.append(f'缺蒙版 {r["mask"]}')
    return why


def effective_status(ctx, actdata, job):
    st = load_state(ctx, job['act'], job['id'])
    if st.get('status') in ('adopted', 'approved'):
        return st['status'], []
    why = blockers(ctx, actdata, job)
    if why:
        return 'blocked', why
    return st.get('status') or 'pending', []


def next_version(ctx, act, job_id, prefix='v'):
    d = ctx.cand(act, job_id)
    n = 0
    if d.is_dir():
        for p in d.glob(f'{prefix}[0-9][0-9][0-9].json'):
            n = max(n, int(p.stem[len(prefix):]))
    return f'{prefix}{n + 1:03d}'


def versions(ctx, act, job_id):
    d = ctx.cand(act, job_id)
    out = []
    if d.is_dir():
        for p in sorted(d.glob('*[0-9][0-9][0-9].json')):
            if p.name != 'job.json':
                out.append(json.loads(p.read_text(encoding='utf-8')))
    return out
