#!/usr/bin/env python3
"""原画自动生产工具（Storybook Art Pipeline）命令行。说明见同目录 README.md。

默认一律不花钱：run 不加 --generate 就只是模拟运行。真实调用要同时满足：加了 --generate、
本集 art-jobs/budget.yaml 里有已批准未过期的授权、次数和预算都没用完、账本没有停住。
"""
import argparse, json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import api, budget as budget_mod, jobs, prompting, review, runner   # noqa: E402


def ctx_of(a):
    return jobs.Ctx(jobs.load_config(a.root), a.episode)


def cmd_list(a):
    ctx = ctx_of(a); ad = jobs.load_act(ctx, a.act)
    print(f'{ctx.episode} {a.act}　{ad["doc"].get("title", "")}')
    for j in ad['jobs']:
        st, why = jobs.effective_status(ctx, ad, j)
        vs = [v['version'] for v in jobs.versions(ctx, a.act, j['id']) if not v.get('mock')]
        adopted = (jobs.load_state(ctx, a.act, j['id']).get('adopted') or {}).get('version')
        print(f'  {j["id"]:<6} {jobs.STATUS[st]:<4} {jobs.TYPES[j["type"]]:<5} 分镜 {j.get("shot", "–"):<5} {j.get("title", "")}'
              f'　前置：{"、".join(j["depends_on"]) or "无"}　候选：{"、".join(vs) or "无"}{"　采用：" + adopted if adopted else ""}')
        for w in why:
            print(f'           ✗ {w}')


def cmd_inspect(a):
    ctx = ctx_of(a); ad = jobs.load_act(ctx, a.act); job = jobs.get_job(ad, a.job)
    st, why = jobs.effective_status(ctx, ad, job)
    built = prompting.build(ctx, ad, job)
    print(prompting.review_md(job, built, f'- 状态：{jobs.STATUS[st]}' + ''.join(f'\n  - ✗ {w}' for w in why)))
    if not why:
        _, req, _ = runner.prepare(ctx, ad, job)
        print('## 将要发出的请求（没有发）\n\n```json\n' + json.dumps(runner.request_summary(req), ensure_ascii=False, indent=1) + '\n```')


def cmd_run(a):
    ctx = ctx_of(a)
    mode = 'generate' if a.generate else 'mock' if a.mock is not None else 'dry'
    client = None
    if mode == 'mock':
        client = api.MockClient(a.mock_mode, image=a.mock or None)
    try:
        r = runner.run(ctx, a.act, a.job, mode=mode, client=client, again=a.again)
    except runner.Blocked as e:
        print(f'{a.job} 现在不能画（阻塞）：'); [print('  ✗', w) for w in e.reasons]; return 2
    except budget_mod.BudgetError as e:
        print(f'没有调用接口，没有花钱。原因：{e}'); return 3
    except api.ApiError as e:
        print(f'没有调用接口，没有花钱。原因：{e}'); return 3
    if r['mode'] == 'dry':
        q = r['request']
        print(f'模拟运行：没有调用接口，没有花钱。\n  会发 {q["kind"]}，模型 {q["model"]}，尺寸 {q["size"]}，质量 {q["quality"]}，带 {len(q["images"])} 张图'
              f'{"和蒙版" if q["mask_bytes"] else ""}，提示词 {q["prompt_chars"]} 字符。\n  提示词和请求存在 {r["dir"]}/。要真的画：先有授权，再加 --generate。')
        return 0
    if r.get('skipped'):
        print(r['why']); return 0
    tag = '（模拟，没花钱）' if mode == 'mock' else f'（约 {r.get("usd")} 美元，用时 {r.get("elapsed")} 秒）'
    if r.get('ok'):
        print(f'{a.job} {r["version"]} 已存为候选图{tag}：{r["file"]}\n  技术检查通过。状态：待审阅。它不是正式原画。')
    else:
        print(f'{a.job} {r["version"]} 没有得到可用的候选图{tag}：')
        for p in (r.get('tech') or {}).get('problems', []) or [r.get('error')]:
            print('  ✗', p)
    if r.get('halt'):
        print(f'已停住，不会再自动调用：{r["halt"]}\n  核对后用 resolve 解开。')
    return 0 if r.get('ok') else 1


def cmd_check(a):
    ctx = ctx_of(a); bad = 0
    ids = [a.job] if a.job else [j['id'] for j in jobs.load_act(ctx, a.act)['jobs']]
    for jid in ids:
        rows = runner.recheck(ctx, a.act, jid)
        if not rows:
            print(f'{jid}：还没有候选图')
        for ver, ok, probs in rows:
            print(f'{jid} {ver}：{"通过" if ok else "未通过"}'); bad += not ok
            for p in probs:
                print('  ✗', p)
    return 1 if bad else 0


def cmd_mark(a):
    m = runner.mark(ctx_of(a), a.act, a.job, a.version, a.status, a.by, a.note or '')
    print(f'{a.job} {a.version} → {jobs.STATUS[m["status"]]}')


def cmd_review(a):
    ctx = ctx_of(a)
    out = review.build(ctx, a.act)
    print(f'审图页：{ctx.rel(out / "index.html")}')
    if a.publish:
        dest = ctx.cfg['publish_dir'].format(episode=ctx.episode, act=a.act)
        print(f'已拷到预览目录：{review.publish(ctx, a.act, dest)}')


def cmd_adopt(a):
    r = runner.adopt(ctx_of(a), a.act, a.job, a.version, a.approved_by, a.note or '', a.replace)
    print(f'已采用 {a.job} {a.version} → {r["to"]}（批准人：{r["by"]}）' + (f'\n旧版另存为 {r["replaced_old_kept_as"]}' if r['replaced_old_kept_as'] else ''))


def cmd_usage(a):
    ctx = ctx_of(a); bud = runner.make_budget(ctx)
    calls = [c for c in bud.calls() if not a.act or c.get('act') == a.act]
    print(f'{ctx.episode} {a.act or "全部"}：真实调用 {len(calls)} 次')
    for c in calls:
        u = c.get('usage') or {}
        print(f'  {c["at"]} {c["job"]:<6} {c["model"]} {c["quality"]:<6} {c["status"]:<7} 进 {u.get("input_tokens", "–")} / 出 {u.get("output_tokens", "–")}'
              f'　约 {c.get("usd") if c.get("usd") is not None else "不明（按预留 " + str(c.get("reserve_usd")) + " 计）"} 美元　{c.get("elapsed_s", "–")} 秒')
    auth = bud.active()
    if not auth:
        print('授权：没有有效的付费授权（只能模拟）。'); return
    st = bud.state(auth['id'])
    print(f'授权 {auth["id"]}（{auth.get("approved_by")} {auth.get("approved_on")}，到 {auth.get("expires")}）：'
          f'已用 {st["calls"]}/{auth["max_calls"]} 次，约 {st["spent_usd"]}/{auth["max_usd"]} 美元；每张最多 {auth.get("max_calls_per_job")} 次，已用 {st["per_job"] or "0"}')
    if st['halt']:
        print(f'  ⚠ 已停住：{st["halt"]["reason"]}')
    print('  注意：这是本工具按接口返回的用量估的，真实账单以 OpenAI 后台为准。')


def cmd_resolve(a):
    ctx = ctx_of(a); bud = runner.make_budget(ctx); auth = bud.active()
    if not auth:
        print('没有有效授权'); return 1
    bud.resolve(auth['id'], a.by, a.note, call=a.call, usd=a.usd, charged=False if a.not_charged else None)
    print('已记下核对结果，解开了。')


def cmd_doctor(a):
    ctx = ctx_of(a)
    key = api.read_key(ctx.cfg)
    print(f'密钥 {ctx.cfg["key_env"]}：{"读到了（不显示）" if key else "没读到"}')
    auth = runner.make_budget(ctx).active()
    print('付费授权：' + (f'{auth["id"]}（{auth.get("approved_by")}）' if auth else '没有，只能模拟'))
    if a.models and key:                                 # 列模型清单是免费的读取，不生成图片
        from openai import OpenAI
        names = sorted(m.id for m in OpenAI(api_key=key, max_retries=0, timeout=30).models.list() if 'image' in m.id)
        print('这把密钥能用的图片模型：' + '、'.join(names))


def main(argv=None):
    ap = argparse.ArgumentParser(prog='art-pipeline', description='绘本原画自动生产工具')
    ap.add_argument('--episode', help='集目录名，默认看配置'); ap.add_argument('--root', help=argparse.SUPPRESS)
    sub = ap.add_subparsers(dest='cmd', required=True)
    def add(name, fn, *args, help=''):
        p = sub.add_parser(name, help=help); p.set_defaults(fn=fn)
        for x in args:
            if x.endswith('?'):
                p.add_argument(x[:-1], nargs='?')
            else:
                p.add_argument(x)
        return p
    add('list', cmd_list, 'act', help='看一幕的任务、状态和前置依赖')
    add('inspect', cmd_inspect, 'act', 'job', help='看一张图的完整提示词、参考图、参数')
    p = add('run', cmd_run, 'act', 'job', help='跑一张图（默认模拟，不花钱）')
    p.add_argument('--dry-run', action='store_true', help='模拟运行（默认就是）')
    p.add_argument('--generate', action='store_true', help='真实调用接口（要有授权和预算）')
    p.add_argument('--mock', nargs='?', const='', default=None, metavar='图片', help='用模拟返回走完整流程，不花钱；可以给一张图当作接口返回')
    p.add_argument('--mock-mode', default='good', choices=['good', 'truncated', 'garbage', 'fail', 'unknown'])
    p.add_argument('--again', action='store_true', help='内容没变也再画一版')
    add('check', cmd_check, 'act', 'job?', help='重新做候选图的技术检查')
    p = add('mark', cmd_mark, 'act', 'job', 'version', 'status', help='标审阅结果：review / revise / approved / rejected')
    p.add_argument('--by', required=True); p.add_argument('--note')
    p = add('review', cmd_review, 'act', help='生成这一幕的静态审图页')
    p.add_argument('--publish', action='store_true', help='顺便拷到预览目录')
    p = add('adopt', cmd_adopt, 'act', 'job', 'version', help='明确批准后，把候选版本放进正式 images/')
    p.add_argument('--approved-by', required=True); p.add_argument('--note'); p.add_argument('--replace', action='store_true')
    add('usage', cmd_usage, 'act?', help='看调用次数、用量和费用')
    p = add('resolve', cmd_resolve, help='核对过一笔失败或不明的调用后解开')
    p.add_argument('--by', required=True); p.add_argument('--note', required=True); p.add_argument('--call')
    p.add_argument('--usd', type=float); p.add_argument('--not-charged', action='store_true')
    p = add('doctor', cmd_doctor, help='检查密钥读不读得到、有没有授权（不花钱）')
    p.add_argument('--models', action='store_true', help='顺便列出密钥能用的图片模型（免费的读取）')
    a = ap.parse_args(argv)
    try:
        return a.fn(a) or 0
    except jobs.JobError as e:
        print('✗', e); return 2


if __name__ == '__main__':
    sys.exit(main())
