"""本地测试：全部不联网、不花钱。跑法（在仓库根目录）：
    ~/luciacosmos/venv/bin/python -m pytest tools/art_pipeline/tests -q
每个测试在临时目录里搭一个小仓库；最后两个用真的原画（13-empty.png）验证局部合成，仓库里没有这张图时自动跳过。
"""
import datetime, io, json, sys
from pathlib import Path
import numpy as np
import pytest
import yaml
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import api, budget as budget_mod, cli, composite, imaging, jobs, review, runner   # noqa: E402

REPO = Path(__file__).resolve().parents[3]
W, H = 1672, 941


def picture(seed=0, size=(W, H)):
    """一张有细节的假原画（每个像素都不一样，好检验逐像素不变）。"""
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:size[1], 0:size[0]]
    a = np.stack([(x * 255 // size[0]), (y * 255 // size[1]), ((x + y) % 256)], axis=2).astype(np.int16)
    a += rng.integers(-6, 7, a.shape)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


class FakePaid:
    """冒充真实接口的客户端：记下被调了几次。用它走 --generate 的整条路（授权、记账），但不联网。"""
    def __init__(self, inner=None):
        self.inner, self.n = inner or api.MockClient(), 0

    def call(self, req):
        self.n += 1
        r = self.inner.call(req); r.mock = False
        return r


@pytest.fixture
def repo(tmp_path, monkeypatch):
    root = tmp_path / 'repo'; ep = root / 'episodes' / 'demo'
    (ep / 'images').mkdir(parents=True); (ep / 'art-jobs').mkdir()
    picture(1).save(ep / 'images' / 'C01.png'); picture(2).save(ep / 'images' / 'room.png'); picture(3).save(ep / 'images' / 'base.png')
    (ep / 'art-jobs' / 'characters.yaml').write_text(yaml.safe_dump({'characters': {
        'her': {'name': '她', 'name_en': 'She', 'status': 'approved', 'description': 'a woman'},
        'dad': {'name': '父亲', 'name_en': 'Father', 'status': 'missing', 'description': 'tbd', 'note': '设定没画'}}}, allow_unicode=True), encoding='utf-8')
    act = {'episode': 'demo', 'act': 'act01', 'title': '测试幕',
           'defaults': {'model': 'gpt-image-2.6-sunburst', 'quality': 'medium', 'api_size': '1792x1008',
                        'output': {'width': W, 'height': H, 'format': 'png'}, 'max_calls': 2},
           'jobs': [
               {'id': 'N01', 'shot': 'A01', 'type': 'new', 'title': '新画', 'adopt_as': 'images/01.png', 'characters': ['her'],
                'narration': '她接到了一个电话。', 'scene': 'She answers the phone.', 'avoid': ['phone screen'],
                'refs': [{'path': 'images/C01.png', 'role': 'character', 'take': 'her face'},
                         {'path': 'images/room.png', 'role': 'environment', 'take': 'the room', 'ignore': 'the colleagues'}]},
               {'id': 'N02', 'type': 'new', 'title': '缺图', 'adopt_as': 'images/02.png', 'characters': ['her', 'dad'], 'scene': 'x',
                'refs': [{'path': 'images/C02.png', 'role': 'character'}]},
               {'id': 'M01', 'type': 'diff', 'title': '差分', 'adopt_as': 'images/base-v2.png', 'scene': 'Put a red umbrella there.',
                'base': 'images/base.png', 'region': [{'rect': [300, 200, 620, 520]}, {'polygon': [[700, 300], [820, 300], [760, 420]]}]},
               {'id': 'N03', 'type': 'new', 'title': '有前置', 'adopt_as': 'images/03.png', 'scene': 'y', 'depends_on': ['N01']},
           ]}
    (ep / 'art-jobs' / 'act01.yaml').write_text(yaml.safe_dump(act, allow_unicode=True, sort_keys=False), encoding='utf-8')
    cfg = jobs.load_config(root); cfg['default_episode'] = 'demo'; cfg['key_env'] = 'NO_SUCH_KEY_FOR_TESTS'; cfg['key_env_file'] = None
    monkeypatch.delenv('NO_SUCH_KEY_FOR_TESTS', raising=False)
    # 任何测试里只要真的去建真实客户端，就当场失败
    monkeypatch.setattr(api.RealClient, '__init__', lambda self, cfg: (_ for _ in ()).throw(AssertionError('测试里不该建真实客户端')))
    return jobs.Ctx(cfg)


def authorize(ctx, **over):
    a = {'id': 't1', 'status': 'approved', 'approved_by': '测试', 'approved_on': '2027-01-01', 'acts': ['act01'],
         'models': ['gpt-image-2.6-sunburst'], 'max_calls': 6, 'max_calls_per_job': 2, 'max_usd': 3.0,
         'stop_if_one_call_over_usd': 0.6, 'expires': str(datetime.date.today() + datetime.timedelta(days=5))}
    a.update(over)
    (ctx.jobs_dir / 'budget.yaml').write_text(yaml.safe_dump({'authorizations': [a]}, allow_unicode=True), encoding='utf-8')


def ledger(ctx):
    return runner.make_budget(ctx).entries()


# 1 ──────────────────────────────────────────────────────────────
def test_dry_run_sends_nothing(repo):
    authorize(repo)                                   # 即使有授权，不加 --generate 也不调
    r = runner.run(repo, 'act01', 'N01')              # 默认就是 dry；真实客户端一建就会报错
    assert r['mode'] == 'dry' and ledger(repo) == []
    d = repo.cand('act01', 'N01') / 'dryrun'
    text = (d / 'prompt.md').read_text(encoding='utf-8')
    for part in ('## 1. Series style', '## 2. Characters', '## 3. Scene', '## 4. Reference images', '## 5. Composition', '## 6. Must not', '## 7. Output'):
        assert part in text
    assert 'ENVIRONMENT reference' in text and 'Do NOT copy: the colleagues' in text
    assert not list(repo.cand('act01', 'N01').glob('v*.png'))
    assert cli.main(['--root', str(repo.root), '--episode', 'demo', 'run', 'act01', 'N01']) == 0 and ledger(repo) == []


def test_generate_without_authorization_refused(repo):
    paid = FakePaid()
    with pytest.raises(budget_mod.BudgetError):
        runner.run(repo, 'act01', 'N01', mode='generate', client=paid)
    assert paid.n == 0 and ledger(repo) == []
    authorize(repo, status='proposed')                # 只是拟议，也不行
    with pytest.raises(budget_mod.BudgetError):
        runner.run(repo, 'act01', 'N01', mode='generate', client=paid)
    authorize(repo, expires='2026-12-01')             # 过期了，也不行
    with pytest.raises(budget_mod.BudgetError):
        runner.run(repo, 'act01', 'N01', mode='generate', client=paid)
    authorize(repo, models=['gpt-image-2.6-flare'])   # 批的不是这个模型，也不行
    with pytest.raises(budget_mod.BudgetError):
        runner.run(repo, 'act01', 'N01', mode='generate', client=paid)
    assert paid.n == 0 and ledger(repo) == []


def test_no_key_stops_before_ledger(repo, monkeypatch):
    authorize(repo)
    monkeypatch.undo()                                # 恢复真的 RealClient：没有密钥时应当在记账之前就停
    repo.cfg['key_env'] = 'NO_SUCH_KEY_FOR_TESTS_2'
    with pytest.raises(api.ApiError):
        runner.run(repo, 'act01', 'N01', mode='generate')
    assert ledger(repo) == []


# 2 ──────────────────────────────────────────────────────────────
def test_missing_reference_blocks(repo):
    authorize(repo); paid = FakePaid()
    with pytest.raises(runner.Blocked) as e:
        runner.run(repo, 'act01', 'N02', mode='generate', client=paid)
    msg = str(e.value)
    assert 'images/C02.png' in msg and '父亲' in msg and paid.n == 0 and ledger(repo) == []
    ad = jobs.load_act(repo, 'act01')
    assert jobs.effective_status(repo, ad, jobs.get_job(ad, 'N02'))[0] == 'blocked'
    assert jobs.effective_status(repo, ad, jobs.get_job(ad, 'N03'))[0] == 'blocked'      # 前置任务没通过
    with pytest.raises(runner.Blocked):
        runner.run(repo, 'act01', 'N02')              # 连模拟也挡住，并说明原因


# 3 + 5 ──────────────────────────────────────────────────────────
def test_mock_good_image_size_conversion_and_raw_kept(repo):
    r = runner.run(repo, 'act01', 'N01', mode='mock')
    assert r['ok'] and r['version'] == 'mock001'
    d = repo.cand('act01', 'N01')
    raw, fin = Image.open(d / 'mock001.raw.png'), Image.open(d / 'mock001.png')
    assert raw.size == (1792, 1008) and fin.size == (W, H)
    meta = json.loads((d / 'mock001.json').read_text(encoding='utf-8'))
    assert meta['convert']['stretch'] < 0.001 and meta['convert']['cropped'] == [1, 0]       # 等比缩放后只裁掉 1 像素，没有拉伸
    assert meta['mock'] and meta['tech']['ok'] and meta['refs'][0]['sha256'] == imaging.sha256(repo.images / 'C01.png')
    assert (d / 'mock001.prompt.md').exists() and ledger(repo) == []
    with pytest.raises(jobs.JobError):
        runner.adopt(repo, 'act01', 'N01', 'mock001', 'Lucia')                              # 模拟图不能采用


def test_fit_cover_never_stretches():
    im, info = imaging.fit_cover(Image.new('RGB', (1536, 1024), 'white'), (W, H))            # 3:2 的图：只裁不压
    assert im.size == (W, H) and info['stretch'] < 0.001 and info['cropped'][1] > 150


# 4 ──────────────────────────────────────────────────────────────
@pytest.mark.parametrize('mode', ['truncated', 'garbage'])
def test_truncated_or_corrupt_image_rejected(repo, mode):
    authorize(repo); paid = FakePaid(api.MockClient(mode))
    r = runner.run(repo, 'act01', 'N01', mode='generate', client=paid)
    d = repo.cand('act01', 'N01')
    assert not r['ok'] and paid.n == 1
    assert not (d / 'v001.png').exists() and (d / 'v001.raw.bad').exists()                    # 坏的原始返回留着备查，但不当候选图
    meta = json.loads((d / 'v001.json').read_text(encoding='utf-8'))
    assert meta['status'] == 'rejected' and not meta['tech']['ok']
    assert runner.make_budget(repo).state('t1')['calls'] == 1                                 # 这次调用照样记账


def test_png_checker_catches_truncation():
    good = imaging.png_bytes(picture(5, (320, 180)))
    assert imaging.png_problems(good) == [] and imaging.tech_check(good, expect=(320, 180))['ok']
    assert imaging.png_problems(good[:-12])                                                   # 少了 IEND
    assert not imaging.tech_check(good[:len(good) // 2])['ok']
    assert not imaging.tech_check(good, expect=(1672, 941))['ok']                             # 尺寸不对
    rgba = picture(5, (320, 180)).convert('RGBA'); rgba.putpixel((3, 3), (0, 0, 0, 0))
    assert '透明' in ''.join(imaging.tech_check(imaging.png_bytes(rgba))['problems'])          # 异常透明


def test_atomic_write_never_overwrites(tmp_path):
    p = tmp_path / 'a.png'
    imaging.atomic_write(p, b'one')
    with pytest.raises(FileExistsError):
        imaging.atomic_write(p, b'two')
    assert p.read_bytes() == b'one' and [x.name for x in tmp_path.iterdir()] == ['a.png']      # 没留下临时文件
    with pytest.raises(IOError):
        imaging.atomic_write(tmp_path / 'b.png', b'bad', verify=lambda b: (_ for _ in ()).throw(IOError('坏')))
    assert not (tmp_path / 'b.png').exists()


# 6 ──────────────────────────────────────────────────────────────
def test_local_edit_outside_region_is_pixel_identical(repo):
    r = runner.run(repo, 'act01', 'M01', mode='mock')        # 模拟接口把送去的整块都改了（取反色）
    assert r['ok']
    d = repo.cand('act01', 'M01')
    meta = json.loads((d / 'mock001.json').read_text(encoding='utf-8'))
    ed = meta['edit']
    assert ed['outside_diff_pixels'] == 0 and ed['changed_pixels'] > 0
    x0, y0, x1, y1 = ed['changed_bbox']; rx0, ry0, rx1, ry1 = ed['region_bbox']
    assert x0 >= rx0 and y0 >= ry0 and x1 <= rx1 and y1 <= ry1
    base, out = np.asarray(Image.open(repo.images / 'base.png')), np.asarray(Image.open(d / 'mock001.png'))
    mask = np.asarray(Image.open(d / ed['files']['mask'])) > 0
    assert (base[~mask] == out[~mask]).all() and (base[mask] != out[mask]).any()               # 再独立量一遍
    for k in ('mask', 'diff', 'zoom'):
        assert (d / ed['files'][k]).exists()
    assert imaging.sha256(repo.images / 'base.png') == ed['base_sha256']                       # 母图没被动过
    assert all(ok for _, ok, _ in runner.recheck(repo, 'act01', 'M01'))


def test_composite_detects_a_leak():
    base = picture(7, (640, 360)); mask = composite.region_mask(base.size, {'rect': [100, 100, 200, 200]})
    bad = base.copy(); bad.putpixel((300, 300), (1, 2, 3))
    m = composite.measure(base, bad, mask)
    assert m['outside_diff_pixels'] == 1 and not m['ok']


@pytest.mark.parametrize('region', [{'rect': [0, 0, 60, 50]}, {'rect': [1500, 700, 1672, 941]}, {'rect': [0, 0, 1672, 941]},
                                    {'polygon': [[800, 10], [900, 400], [700, 400]]}])
def test_plan_crop_obeys_api_size_rules(region):
    mask = composite.region_mask((W, H), region)
    p = composite.plan_crop((W, H), mask)
    w, h = p['api_size']
    assert w % 16 == 0 and h % 16 == 0 and max(w, h) <= 3840 and w * h >= 655_360 and 1 / 3 <= w / h <= 3
    base = picture(9); crop, rgba = composite.extract(base, mask, p)
    assert list(crop.size) == p['api_size'] and rgba.size == crop.size
    out, m = composite.composite(base, Image.eval(crop, lambda v: 255 - v), mask, p, feather=4)
    assert m['outside_diff_pixels'] == 0 and out.size == base.size


# 7 ──────────────────────────────────────────────────────────────
@pytest.mark.parametrize('mode', ['fail', 'unknown'])
def test_failed_request_halts_and_is_not_retried(repo, mode):
    authorize(repo); paid = FakePaid(api.MockClient(mode))
    r = runner.run(repo, 'act01', 'N01', mode='generate', client=paid)
    assert not r['ok'] and r['halt'] and paid.n == 1
    with pytest.raises(budget_mod.BudgetError):                                              # 停住了：再跑不会再调
        runner.run(repo, 'act01', 'N01', mode='generate', client=paid)
    with pytest.raises(budget_mod.BudgetError):
        runner.run(repo, 'act01', 'M01', mode='generate', client=paid)                       # 别的图也不调
    assert paid.n == 1
    bud = runner.make_budget(repo); st = bud.state('t1')
    assert st['spent_usd'] == (0.25 if mode == 'unknown' else 0.0)       # 结果不明的按预留额算；接口明确拒绝（4xx）的不算钱，但算一次
    bud.resolve('t1', '测试', '后台查过，没有扣费', call=st['list'][0]['id'], charged=False)
    assert bud.state('t1')['halt'] is None and bud.state('t1')['spent_usd'] == 0
    assert runner.run(repo, 'act01', 'N01', mode='generate', client=FakePaid())['ok']


def test_call_and_cost_limits(repo):
    authorize(repo, max_calls=3, max_calls_per_job=2)
    paid = FakePaid()
    assert runner.run(repo, 'act01', 'N01', mode='generate', client=paid)['ok']
    paid.inner = api.MockClient(image=picture(21))                                            # 第二次返回另一张图
    assert runner.run(repo, 'act01', 'N01', mode='generate', client=paid, again=True)['ok']
    paid.inner = api.MockClient()
    with pytest.raises(budget_mod.BudgetError, match='最多 2 次'):
        runner.run(repo, 'act01', 'N01', mode='generate', client=paid, again=True)            # 每张两次
    assert runner.run(repo, 'act01', 'M01', mode='generate', client=paid)['ok']
    with pytest.raises(budget_mod.BudgetError, match='已经用完'):
        runner.run(repo, 'act01', 'M01', mode='generate', client=paid, again=True)            # 总共三次
    assert paid.n == 3
    st = runner.make_budget(repo).state('t1')
    assert st['calls'] == 3 and st['spent_usd'] == pytest.approx(3 * (500 * 5 + 1000 * 8 + 4000 * 30) / 1e6, abs=1e-4)


def test_budget_cap_checked_before_call(repo):
    authorize(repo, max_usd=0.30)                     # 预留 0.25 一次：第一次够，第二次（0.13 + 0.25）不够
    paid = FakePaid()
    assert runner.run(repo, 'act01', 'N01', mode='generate', client=paid)['ok']
    with pytest.raises(budget_mod.BudgetError, match='预算不够'):
        runner.run(repo, 'act01', 'M01', mode='generate', client=paid)
    assert paid.n == 1


def test_expensive_call_halts(repo):
    authorize(repo, stop_if_one_call_over_usd=0.05)
    r = runner.run(repo, 'act01', 'N01', mode='generate', client=FakePaid())
    assert r['ok'] and '超过单张上限' in r['halt']
    with pytest.raises(budget_mod.BudgetError):
        runner.run(repo, 'act01', 'M01', mode='generate', client=FakePaid())


def test_crash_in_the_middle_of_a_call_halts_on_restart(repo):
    authorize(repo)

    class Dies:
        def call(self, req):
            raise KeyboardInterrupt()                 # 像是调用发出去以后程序被掐断
    with pytest.raises(KeyboardInterrupt):
        runner.run(repo, 'act01', 'N01', mode='generate', client=Dies())
    st = runner.make_budget(repo).state('t1')         # 「重启」：重新读账本
    assert st['calls'] == 1 and st['halt'] and st['spent_usd'] == 0.25
    paid = FakePaid()
    with pytest.raises(budget_mod.BudgetError, match='没有记到结果'):
        runner.run(repo, 'act01', 'N01', mode='generate', client=paid)
    assert paid.n == 0


# 8 ──────────────────────────────────────────────────────────────
def test_rerun_does_not_resubmit_finished_job(repo):
    authorize(repo); paid = FakePaid()
    assert runner.run(repo, 'act01', 'N01', mode='generate', client=paid)['version'] == 'v001'
    again = runner.run(repo, 'act01', 'N01', mode='generate', client=paid)                   # 新的一次运行，内容没变
    assert again['skipped'] and again['version'] == 'v001' and paid.n == 1
    picture(42).save(repo.images / 'room.png')                                               # 参考图变了 → 算新版本
    paid.inner = api.MockClient(image=picture(43))
    r = runner.run(repo, 'act01', 'N01', mode='generate', client=paid)
    assert r['version'] == 'v002' and paid.n == 2
    d = repo.cand('act01', 'N01')
    assert json.loads((d / 'v001.json').read_text())['fingerprint'] != json.loads((d / 'v002.json').read_text())['fingerprint']
    assert (d / 'v001.png').exists() and (d / 'v002.png').exists()                            # 旧版本还在
    assert runner.make_budget(repo).state('t1')['calls'] == 2                                 # 账本跨运行累计，没有清零


# 9 ──────────────────────────────────────────────────────────────
def test_candidates_never_touch_official_art(repo):
    authorize(repo)
    before = {p.name: imaging.sha256(p) for p in repo.images.glob('*.png')}
    runner.run(repo, 'act01', 'N01', mode='generate', client=FakePaid())
    runner.run(repo, 'act01', 'M01', mode='generate', client=FakePaid())
    assert {p.name: imaging.sha256(p) for p in repo.images.glob('*.png')} == before           # 正式目录一个文件不多、一个不变
    with pytest.raises(jobs.JobError, match='先标成已通过'):
        runner.adopt(repo, 'act01', 'N01', 'v001', 'Lucia')                                   # 没审过不能采用
    with pytest.raises(jobs.JobError):
        runner.adopt(repo, 'act01', 'N01', 'v001', '')                                        # 没写谁批的不能采用
    runner.mark(repo, 'act01', 'N01', 'v001', 'approved', by='Lucia', note='可以')
    rec = runner.adopt(repo, 'act01', 'N01', 'v001', 'Lucia', note='2027-01-02 说用这版')
    assert (repo.images / '01.png').read_bytes() == (repo.cand('act01', 'N01') / 'v001.png').read_bytes()
    assert rec['by'] == 'Lucia' and jobs.load_state(repo, 'act01', 'N01')['status'] == 'adopted'
    runner.run(repo, 'act01', 'N01', mode='generate', client=FakePaid(api.MockClient(image=picture(77))), again=True)
    runner.mark(repo, 'act01', 'N01', 'v002', 'approved', by='Lucia')
    with pytest.raises(jobs.JobError, match='已经存在，不覆盖'):
        runner.adopt(repo, 'act01', 'N01', 'v002', 'Lucia')                                   # 正式图已存在：默认拒绝
    old = (repo.images / '01.png').read_bytes()
    rec = runner.adopt(repo, 'act01', 'N01', 'v002', 'Lucia', replace=True)
    assert (repo.root / rec['replaced_old_kept_as']).read_bytes() == old                      # 明确替换时旧版留着


def test_duplicate_image_is_flagged(repo):
    authorize(repo)
    same = api.MockClient(image=picture(11))
    assert runner.run(repo, 'act01', 'N01', mode='generate', client=FakePaid(same))['ok']
    r = runner.run(repo, 'act01', 'N01', mode='generate', client=FakePaid(same), again=True)
    assert not r['ok'] and '完全相同' in ''.join(r['tech']['problems'])


# 10 ─────────────────────────────────────────────────────────────
def test_review_page(repo):
    authorize(repo)
    runner.run(repo, 'act01', 'N01', mode='generate', client=FakePaid())
    runner.run(repo, 'act01', 'N01', mode='generate', client=FakePaid(api.MockClient(image=picture(8))), again=True)
    runner.run(repo, 'act01', 'M01', mode='generate', client=FakePaid())
    runner.mark(repo, 'act01', 'N01', 'v002', 'revise', by='Lucia', note='手不自然')
    out = review.build(repo, 'act01')
    page = (out / 'index.html').read_text(encoding='utf-8')
    for s in ('N01-v001.jpg', 'N01-v002.jpg', '版本对比', '她接到了一个电话。', '手机横屏预览', '差分验收', '区域外不同的像素：<b>0</b>',
              '技术检查：<b class="ok">通过</b>', '手不自然', '真实调用 2 次', '缺图', '阻塞', '0.1305'):
        assert s in page, s
    assert '<script' not in page and 'style="' not in page                                    # 沙盒站不许内联脚本 / 样式
    for n in ('N01-v001.jpg', 'N01-v002.jpg', 'M01-v001.jpg', 'M01-v001-diff.jpg', 'M01-v001-zoom.jpg', 'ref-N01-C01.jpg'):
        im = Image.open(out / 'img' / n); im.load()
    assert (out / 'review.css').exists()
    assert cli.main(['--root', str(repo.root), '--episode', 'demo', 'usage', 'act01']) == 0
    assert cli.main(['--root', str(repo.root), '--episode', 'demo', 'list', 'act01']) == 0
    assert cli.main(['--root', str(repo.root), '--episode', 'demo', 'check', 'act01']) == 0


# 用真的原画验证局部合成（不花钱：接口返回是模拟的）──────────────
REAL = REPO / 'episodes/archetypal-eye/images/13-empty.png'


@pytest.mark.skipif(not REAL.exists(), reason='仓库里没有 13-empty.png')
@pytest.mark.parametrize('feather', [0, 6, 14])
def test_real_artwork_local_edit_is_exact_outside_region(feather):
    base = Image.open(REAL).convert('RGB')
    region = [{'polygon': [[683, 463], [789, 463], [789, 576], [683, 576]]}, {'rect': [788, 391, 959, 569]}]   # 桌上相框和绿植的位置
    mask = composite.region_mask(base.size, region)
    plan = composite.plan_crop(base.size, mask)
    crop, rgba = composite.extract(base, mask, plan)
    fake = crop.rotate(180).resize(tuple(plan['api_size']))                  # 模拟接口：整块全变
    out, m = composite.composite(base, fake, mask, plan, feather=feather)
    assert m['outside_diff_pixels'] == 0 and m['changed_pixels'] > 1000 and out.size == (W, H)
    a, b = np.asarray(base), np.asarray(out); hard = np.asarray(mask) > 0
    assert (a[~hard] == b[~hard]).all()
    assert imaging.tech_check(imaging.png_bytes(out), expect=(W, H))['ok']


@pytest.mark.skipif(not REAL.exists(), reason='仓库里没有 13-empty.png')
def test_real_artwork_identity_edit_changes_nothing():
    base = Image.open(REAL).convert('RGB')
    mask = composite.region_mask(base.size, {'rect': [300, 100, 1300, 800]})
    plan = composite.plan_crop(base.size, mask)
    assert plan['k'] == 1                                                    # 这块够大，不用放大再缩回，往返无损
    crop, _ = composite.extract(base, mask, plan)
    out, m = composite.composite(base, crop, mask, plan)
    assert m['changed_pixels'] == 0 and m['outside_diff_pixels'] == 0
