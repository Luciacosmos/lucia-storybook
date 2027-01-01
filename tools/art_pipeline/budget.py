"""付费调用的授权、次数和费用账本。

- 授权写在本集 art-jobs/budget.yaml（谁批的、批了几次、多少钱、哪几张图、哪个模型、到哪天）。没有授权 = 一次都调不了。
- 账本 art-jobs/ledger.jsonl 只追加不改写，重启程序不会清零。每次调用**先**记一行「要调了」，调完再记结果；
  如果程序在中间断掉，下次启动会看到一笔没有结果的调用，自动停住，等人核对后用 resolve 解开。
- 任何失败（报错、超时、结果不明、单张超价）都会停住，不自动重试，避免重复花钱。
- 这里管的是「本工具自己发出的调用」。真实账单以 OpenAI 后台为准；单次调用的最高费用无法事先精确知道，
  预留额只是保守估计，所以本地上限不能当成对账单金额的绝对保证。
"""
import datetime, fcntl, json, os, uuid
from pathlib import Path
import yaml


class BudgetError(Exception):
    pass


def now():
    return datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


def usage_cost(usage, pricing):
    """按接口返回的实际用量算估价（美元）。pricing 是每百万 token 的价钱。"""
    if not usage:
        return None
    d = usage.get('input_tokens_details') or {}
    ti, ii = d.get('text_tokens'), d.get('image_tokens')
    if ti is None and ii is None:
        ti, ii = usage.get('input_tokens') or 0, 0
    out = usage.get('output_tokens') or 0
    return round(((ti or 0) * pricing['text_input'] + (ii or 0) * pricing['image_input'] + out * pricing['image_output']) / 1e6, 4)


class Budget:
    def __init__(self, budget_path, ledger_path, cfg):
        self.budget_path, self.ledger_path, self.cfg = Path(budget_path), Path(ledger_path), cfg

    # ---------- 读 ----------
    def authorizations(self):
        if not self.budget_path.exists():
            return []
        return (yaml.safe_load(self.budget_path.read_text(encoding='utf-8')) or {}).get('authorizations') or []

    def active(self, today=None):
        today = today or datetime.date.today()
        for a in reversed(self.authorizations()):
            if a.get('status', 'approved') != 'approved' or not a.get('approved_by'):
                continue
            exp = a.get('expires')
            if exp and datetime.date.fromisoformat(str(exp)) < today:
                continue
            return a
        return None

    def entries(self):
        if not self.ledger_path.exists():
            return []
        return [json.loads(l) for l in self.ledger_path.read_text(encoding='utf-8').splitlines() if l.strip()]

    def calls(self, entries=None):
        """把「要调了」和「结果」两种行合成一笔一笔的调用。"""
        calls = {}
        for e in entries if entries is not None else self.entries():
            if e['t'] == 'call':
                calls[e['id']] = dict(e, status='open')
            elif e['t'] == 'result' and e['id'] in calls:
                calls[e['id']].update({k: v for k, v in e.items() if k not in ('t', 'id')})
        return list(calls.values())

    def state(self, auth_id):
        es = self.entries()
        cs = [c for c in self.calls(es) if c.get('auth') == auth_id]
        spent = 0.0
        for c in cs:
            if c['status'] == 'ok' and c.get('usd') is not None:
                spent += c['usd']
            elif c['status'] == 'failed' and c.get('charged') is False:
                spent += 0
            else:
                spent += c.get('usd') if c.get('usd') is not None else c.get('reserve_usd', 0)   # 不明的按预留额算
        halt = None
        for e in es:
            if e.get('auth') != auth_id:
                continue
            if e['t'] == 'halt': halt = e
            elif e['t'] == 'resolve': halt = None
        opened = [c for c in cs if c['status'] == 'open']
        if opened and not halt:
            halt = {'reason': f'上一次调用 {opened[-1]["id"]} 没有记到结果（程序可能中途断了），要先核对', 'call': opened[-1]['id']}
        per_job = {}
        for c in cs:
            per_job[c['job']] = per_job.get(c['job'], 0) + 1
        return {'calls': len(cs), 'spent_usd': round(spent, 4), 'halt': halt, 'per_job': per_job, 'list': cs}

    # ---------- 写 ----------
    def _append(self, rec, f=None):
        line = json.dumps(rec, ensure_ascii=False) + '\n'
        if f is None:
            self.ledger_path.parent.mkdir(parents=True, exist_ok=True)
            with open(self.ledger_path, 'a', encoding='utf-8') as f2:
                fcntl.flock(f2, fcntl.LOCK_EX); f2.write(line); f2.flush(); os.fsync(f2.fileno())
        else:
            f.write(line); f.flush(); os.fsync(f.fileno())

    def check(self, act, job_id, model, quality, job_max_calls):
        """能不能再调一次。不能就抛 BudgetError，说明原因。返回 (授权, 预留额)。"""
        a = self.active()
        if not a:
            raise BudgetError(f'没有有效的付费授权（{self.budget_path.name} 里没有已批准、未过期的一条）。只能 --dry-run 或 --mock。')
        st = self.state(a['id'])
        if st['halt']:
            raise BudgetError(f'已停住：{st["halt"]["reason"]}。核对后用 resolve 解开，再继续。')
        if a.get('acts') and act not in a['acts']:
            raise BudgetError(f'授权 {a["id"]} 不包括 {act}。')
        if a.get('jobs') and job_id not in a['jobs']:
            raise BudgetError(f'授权 {a["id"]} 只包括 {a["jobs"]}，不包括 {job_id}。')
        if a.get('models') and model not in a['models']:
            raise BudgetError(f'授权 {a["id"]} 批的模型是 {a["models"]}，不是 {model}。不换模型。')
        if a.get('qualities') and quality not in a['qualities']:
            raise BudgetError(f'授权 {a["id"]} 批的质量档是 {a["qualities"]}，不是 {quality}。')
        if st['calls'] >= a['max_calls']:
            raise BudgetError(f'授权 {a["id"]} 的 {a["max_calls"]} 次已经用完。')
        lim = min(x for x in (job_max_calls, a.get('max_calls_per_job')) if x is not None)
        if st['per_job'].get(job_id, 0) >= lim:
            raise BudgetError(f'{job_id} 已经调了 {st["per_job"].get(job_id, 0)} 次，这张图最多 {lim} 次。')
        reserve = float((self.cfg.get('reserve_usd_per_call') or {}).get(quality, 0.5))
        if st['spent_usd'] + reserve > float(a['max_usd']) + 1e-9:
            raise BudgetError(f'预算不够：已用约 {st["spent_usd"]} 美元，再调一次要预留 {reserve}，超过上限 {a["max_usd"]}。')
        return a, reserve

    def begin(self, act, job_id, model, quality, job_max_calls, fingerprint):
        """检查 + 记「要调了」，两步在同一把文件锁里完成。返回调用编号。"""
        self.ledger_path.parent.mkdir(parents=True, exist_ok=True)
        with open(self.ledger_path, 'a', encoding='utf-8') as f:
            fcntl.flock(f, fcntl.LOCK_EX)
            a, reserve = self.check(act, job_id, model, quality, job_max_calls)
            cid = now().replace(':', '').replace('-', '') + '-' + uuid.uuid4().hex[:6]
            self._append({'t': 'call', 'id': cid, 'auth': a['id'], 'act': act, 'job': job_id, 'at': now(), 'model': model,
                          'quality': quality, 'reserve_usd': reserve, 'fingerprint': fingerprint[:16]}, f)
        return cid, a

    def finish(self, cid, auth, status, usage=None, request_id=None, error=None, elapsed=None, charged=None):
        usd = usage_cost(usage, self.cfg['pricing_per_million'])
        self._append({'t': 'result', 'id': cid, 'at': now(), 'status': status, 'usage': usage, 'usd': usd,
                      'request_id': request_id, 'elapsed_s': elapsed, 'error': error, 'charged': charged})
        reason = None
        if status != 'ok':
            reason = f'调用 {cid} 没成功（{status}）：{(error or "")[:160]}'
        elif usd is None:
            reason = f'调用 {cid} 没有返回用量，费用不明'
        elif auth.get('stop_if_one_call_over_usd') is not None and usd > float(auth['stop_if_one_call_over_usd']):
            reason = f'调用 {cid} 这一张约 {usd} 美元，超过单张上限 {auth["stop_if_one_call_over_usd"]}'
        if reason:
            self._append({'t': 'halt', 'auth': auth['id'], 'at': now(), 'call': cid, 'reason': reason})
        return usd, reason

    def resolve(self, auth_id, by, note, call=None, usd=None, charged=None):
        """人核对过以后解开。可以顺便补记那一笔的实际费用。"""
        if call and (usd is not None or charged is not None):
            open_ids = {c['id']: c for c in self.calls()}
            if call not in open_ids:
                raise BudgetError(f'账本里没有调用 {call}')
            self._append({'t': 'result', 'id': call, 'at': now(),
                          'status': 'failed' if charged is False else ('ok' if usd is not None else 'unknown'),
                          'usd': usd if usd is not None else (0.0 if charged is False else None), 'charged': charged,
                          'error': f'人工核对：{note}'})
        self._append({'t': 'resolve', 'auth': auth_id, 'at': now(), 'by': by, 'note': note, 'call': call})
