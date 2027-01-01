"""接口调用。真实调用只有 RealClient.call 这一处；其余都是不花钱的模拟。

直接用 Images API：不带参考图的新画用 images.generate，带参考图或局部修改用 images.edit。不另调文本模型。
每个请求只要一张图；关掉 SDK 的自动重试（max_retries=0），失败了由人决定要不要再调。
"""
import io, os, time
from pathlib import Path
from PIL import Image, ImageDraw


class ApiError(Exception):
    def __init__(self, msg, status='failed', charged=None):
        super().__init__(msg); self.status, self.charged = status, charged


class Result:
    def __init__(self, image, usage=None, request_id=None, elapsed=None, mock=False):
        self.image, self.usage, self.request_id, self.elapsed, self.mock = image, usage, request_id, elapsed, mock


def read_key(cfg):
    """只读这一个变量，不打印、不记日志。先看环境变量，再看配置里指的 env 文件。"""
    name = cfg['key_env']
    key = os.environ.get(name)
    if not key and cfg.get('key_env_file'):
        p = Path(os.path.expanduser(cfg['key_env_file']))
        if p.is_file():
            from dotenv import dotenv_values
            key = dotenv_values(p).get(name)
    return key or None


def _usage_dict(u):
    if u is None:
        return None
    d = getattr(u, 'input_tokens_details', None)
    return {'input_tokens': getattr(u, 'input_tokens', None), 'output_tokens': getattr(u, 'output_tokens', None),
            'total_tokens': getattr(u, 'total_tokens', None),
            'input_tokens_details': {'text_tokens': getattr(d, 'text_tokens', None), 'image_tokens': getattr(d, 'image_tokens', None)} if d else None}


class RealClient:
    def __init__(self, cfg):
        key = read_key(cfg)
        if not key:
            raise ApiError(f'没读到 {cfg["key_env"]}，不画。', charged=False)
        from openai import OpenAI
        self._c = OpenAI(api_key=key, max_retries=0, timeout=float(cfg.get('timeout_s', 300)))

    def call(self, req):
        import base64, openai
        kw = dict(model=req['model'], prompt=req['prompt'], n=1, quality=req['quality'], size=req['size'])
        extra = {'complexity': req['complexity']} if req.get('complexity') else None
        t0 = time.time()
        try:
            if req['kind'] == 'generate':
                raw = self._c.images.with_raw_response.generate(extra_body=extra, **kw)
            else:
                files = [(i['name'], i['data'], 'image/png') for i in req['images']]
                if req.get('mask'):
                    kw['mask'] = ('mask.png', req['mask'], 'image/png')
                raw = self._c.images.with_raw_response.edit(image=files if len(files) > 1 else files[0], extra_body=extra, **kw)
        except openai.APIStatusError as e:
            # 4xx（参数、权限、额度）一般不计费；5xx 说不准。都停住，让人看了再说。
            raise ApiError(f'HTTP {e.status_code}: {str(e)[:300]}', status='failed' if e.status_code < 500 else 'unknown',
                           charged=False if e.status_code < 500 else None)
        except (openai.APITimeoutError, openai.APIConnectionError) as e:
            raise ApiError(f'连接或超时，结果不明：{str(e)[:200]}', status='unknown')
        r = raw.parse()
        return Result(base64.b64decode(r.data[0].b64_json), _usage_dict(getattr(r, 'usage', None)),
                      raw.headers.get('x-request-id'), round(time.time() - t0, 1))


class MockClient:
    """不联网、不花钱。mode：
       'good'      返回一张完整的图（给了 image 就用它，否则自己画一张带标记的）
       'truncated' 返回截断的 PNG
       'garbage'   返回不是图片的字节
       'fail'      抛一个「接口报错」
       'unknown'   抛一个「结果不明」（像超时）"""
    def __init__(self, mode='good', image=None, usage=None):
        self.mode, self.image, self.calls = mode, image, 0
        self.usage = usage or {'input_tokens': 1500, 'output_tokens': 4000, 'total_tokens': 5500,
                               'input_tokens_details': {'text_tokens': 500, 'image_tokens': 1000}}

    def call(self, req):
        self.calls += 1
        if self.mode == 'fail':
            raise ApiError('HTTP 429: (模拟) rate limit / quota', status='failed', charged=False)
        if self.mode == 'unknown':
            raise ApiError('（模拟）超时，结果不明', status='unknown')
        w, h = [int(v) for v in req['size'].split('x')]
        if self.image is not None:
            im = Image.open(self.image) if not isinstance(self.image, Image.Image) else self.image
            im = im.convert('RGB').resize((w, h), Image.LANCZOS)
        elif req['kind'] == 'edit' and req.get('mask'):
            im = Image.open(io.BytesIO(req['images'][0]['data'])).convert('RGB')
            im = Image.eval(im, lambda v: 255 - v)               # 整块都改掉，好检验「区域外不变」是不是程序保证的
        else:
            im = Image.linear_gradient('L').resize((w, h)).convert('RGB')
            d = ImageDraw.Draw(im); d.rectangle([w // 4, h // 4, 3 * w // 4, 3 * h // 4], outline=(200, 60, 40), width=8)
            d.text((w // 4 + 20, h // 4 + 20), f'MOCK {req["model"]} {w}x{h}', fill=(200, 60, 40))
        b = io.BytesIO(); im.save(b, 'PNG'); data = b.getvalue()
        if self.mode == 'truncated':
            data = data[:len(data) * 2 // 3]
        elif self.mode == 'garbage':
            data = b'<html>502 Bad Gateway</html>'
        return Result(data, dict(self.usage), f'mock-{self.calls:03d}', 0.1, mock=True)
