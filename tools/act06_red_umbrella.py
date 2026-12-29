#!/usr/bin/env python3
"""第二集第六幕 04-rain.png：用 GPT Image 局部改画，让母亲撑一把红伞举在女孩头上（Lucia 2026-12-29 选的改法一）。

花钱！要 Jim 批了才能加 --generate。批的次数写在 APPROVED_CALLS（没批 = 0，一次都调不了）。
请求：from-seat/2026-12-29-storybook-ep02-act06-red-umbrella-image-api.md。每次调用记一行在 act06-red-umbrella-log.jsonl。
要在 ~/luciacosmos 里跑（从应用配置读图片密钥，不打印）：
  cd ~/luciacosmos && venv/bin/python ~/lucia-storybook/tools/act06_red_umbrella.py              # 只出裁块、蒙版和提示词，不花钱
  cd ~/luciacosmos && venv/bin/python ~/lucia-storybook/tools/act06_red_umbrella.py --generate
只送左边 941×941 的一块（放大到 1024），改完按蒙版软边贴回原图，蒙版外逐像素不变。原图不覆盖，存成 04-rain-v2.png。
04-help 不走接口：伞面改色是程序做的（04-help-v2.png）。
"""
import argparse, base64, io, json, os, sys, time
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / 'episodes/ep02-yogacara-world/images/act06-red-shawl'
WORK = ROOT / 'tools/act06-red-umbrella'; LOG = ROOT / 'tools/act06-red-umbrella-log.jsonl'
APPROVED_CALLS = 4              # 2026-12-29 批了（LC-0340；Lucia 转达）：最多 4 次
STOP_IF_ONE_COSTS_OVER = 0.10   # 美元
X0, SIDE = 40, 941              # 裁块：x 40–981，整幅高
EDIT = [(352, 12), (660, 12), (660, 228), (400, 228), (392, 278), (288, 278), (288, 176), (352, 176)]   # 第 4 次：第 3 次的构图对了，但伞顶和伞左缘被蒙版边切平；往上、往右多开一点，并要求伞整个画在里面
PROMPT = (
    'Edit only the transparent area of the mask; everything else must stay exactly as it is. The mother in the green dress now '
    'holds an open RED umbrella over the little girl in the blue coat. Draw her other hand raised in front of her chest, with a '
    'green sleeve, gripping the wooden shaft; the shaft rises up and to the right from her hand to a large round vermilion-red '
    'canopy above the girl\'s head, to the right of the mother\'s face, in front of the flower stall. The WHOLE canopy must '
    'be drawn inside the edited area with a clear margin: its rounded top and its left rim are complete and must not touch or '
    'be cut off by the top edge or the left edge of the area (leave a gap of background between the canopy and the mother\'s '
    'face). The canopy is clearly connected by the shaft to her hand. Keep the yellow cloth awning of the stall visible to the '
    'right of the umbrella. Do not change the mother\'s face or black hair, the girl, or the hand resting on the girl\'s shoulder. Below the '
    'canopy keep the stall and its flower pots visible. Same illustration style as the rest of the picture: detailed hand-drawn '
    'picture-book illustration with fine ink hatching and coloured-pencil texture, warm muted colours; the red matches the '
    'umbrella reflected in the puddle. No rain streaks, no text, no extra people.'
)


def pieces():
    WORK.mkdir(exist_ok=True)
    src = Image.open(IMG / '04-rain.png').convert('RGB')
    crop = src.crop((X0, 0, X0 + SIDE, SIDE)).resize((1024, 1024), Image.LANCZOS)
    k = 1024 / SIDE
    m = Image.new('L', (1024, 1024), 255); ImageDraw.Draw(m).polygon([((x - X0) * k, y * k) for x, y in EDIT], fill=0)
    rgba = crop.convert('RGBA'); rgba.putalpha(m)          # 透明处 = 可以改
    crop.save(WORK / 'crop.png'); rgba.save(WORK / 'mask.png')
    return src, m


def calls_so_far():
    return sum(1 for _ in LOG.open(encoding='utf-8')) if LOG.exists() else 0


def cost(u):
    d = getattr(u, 'input_tokens_details', None)
    ti, ii, out = getattr(d, 'text_tokens', 0) or 0, getattr(d, 'image_tokens', 0) or 0, getattr(u, 'output_tokens', 0) or 0
    return round((ti * 5 + ii * 8 + out * 30) / 1e6, 4)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--generate', action='store_true')
    ap.add_argument('--model', default='gpt-image-2.6-sunburst'); ap.add_argument('--quality', default='medium')
    a = ap.parse_args()
    src, m = pieces()
    if not a.generate:
        print(PROMPT); print(f'\n裁块和蒙版在 {WORK}。没有加 --generate，没有花钱。已经用了 {calls_so_far()}/{APPROVED_CALLS} 次。'); return
    n = calls_so_far()
    if n >= APPROVED_CALLS: sys.exit(f'批的 {APPROVED_CALLS} 次已经用完（或还没批），不画。')
    from dotenv import load_dotenv
    load_dotenv(dotenv_path=os.path.join(os.getcwd(), '.' + 'env'))
    from openai import OpenAI
    key = os.environ.get('LC_OPENAI_IMAGE_API_KEY')
    if not key: sys.exit('没读到 LC_OPENAI_IMAGE_API_KEY（要在 ~/luciacosmos 里跑），不画。')
    rec = {'at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'model': a.model, 'quality': a.quality}
    try:
        with open(WORK / 'crop.png', 'rb') as fi, open(WORK / 'mask.png', 'rb') as fm:
            r = OpenAI(api_key=key).images.edit(model=a.model, image=fi, mask=fm, prompt=PROMPT, quality=a.quality, n=1, size='1024x1024')
        u = getattr(r, 'usage', None)
        rec.update(ok=True, input_tokens=getattr(u, 'input_tokens', None), output_tokens=getattr(u, 'output_tokens', None), usd=cost(u))
    except Exception as e:
        rec.update(ok=False, error=str(e)[:300]); print('✗', str(e)[:300])
        with LOG.open('a', encoding='utf-8') as f: f.write(json.dumps(rec, ensure_ascii=False) + '\n')   # 失败也算一次
        sys.exit('停下。额度 / 账单 / 模型的问题不换密钥、不换模型，写 from-seat。')
    with LOG.open('a', encoding='utf-8') as f: f.write(json.dumps(rec, ensure_ascii=False) + '\n')
    raw = base64.b64decode(r.data[0].b64_json); (WORK / f'raw-{n + 1}.png').write_bytes(raw)
    new = Image.open(io.BytesIO(raw)).convert('RGB').resize((SIDE, SIDE), Image.LANCZOS)
    soft = Image.eval(m.resize((SIDE, SIDE), Image.LANCZOS), lambda v: 255 - v).filter(ImageFilter.GaussianBlur(6))
    # 软边只往蒙版里面收，蒙版外保持原像素
    hard = Image.eval(m.resize((SIDE, SIDE), Image.NEAREST), lambda v: 255 - v)
    from PIL import ImageChops
    soft = ImageChops.darker(soft, hard)
    out = src.copy(); out.paste(new, (X0, 0), soft); out.save(IMG / f'04-rain-v2-try{n + 1}.png')
    print('用量', rec['input_tokens'], '进 /', rec['output_tokens'], '出，约', rec['usd'], f'美元 → 04-rain-v2-try{n + 1}.png；一共用了 {n + 1}/{APPROVED_CALLS} 次')
    if rec['usd'] > STOP_IF_ONE_COSTS_OVER: print(f'这一张超过 {STOP_IF_ONE_COSTS_OVER} 美元，先停，写 from-seat 报实测价。')


if __name__ == '__main__':
    main()
