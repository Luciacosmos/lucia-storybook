# -*- coding: utf-8 -*-
"""原画库：从 catalog.py 生成 thumbs/（480 宽 jpg）、index.md、gallery-data.js。
用法（要 Pillow）：python assets/art-library/build.py
原图不复制，只按相对路径引用。"""
import os, json, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '../..'))
sys.path.insert(0, HERE)
import catalog as C
os.makedirs(os.path.join(HERE, 'thumbs'), exist_ok=True)
rows = []
for (id_, path, title, cats, content, pose, light, reuse, crop, grade, note, used) in C.ITEMS:
    src = os.path.join(ROOT, path); assert os.path.exists(src), path
    im = Image.open(src); w, h = im.size
    th = os.path.join(HERE, 'thumbs', id_ + '.jpg')
    if not os.path.exists(th) or os.path.getmtime(th) < os.path.getmtime(src):
        rgba = im.convert('RGBA'); bg = Image.new('RGBA', rgba.size, (237, 226, 200, 255)); bg.alpha_composite(rgba)
        t = bg.convert('RGB'); t.thumbnail((480, 480)); t.save(th, quality=78)
    rows.append(dict(id=id_, path=path, title=title, cats=cats.split(), content=content, pose=pose, light=light,
                     reuse=reuse, crop=crop, grade=grade, note=note, used=used, w=w, h=h))
ids = [r['id'] for r in rows]; assert len(ids) == len(set(ids))
open(os.path.join(HERE, 'gallery-data.js'), 'w').write(
    'window.ART=' + json.dumps(dict(cats=C.CATS, grades=C.GRADES, items=rows), ensure_ascii=False) + ';\n')
json.dump(dict(cats=C.CATS, grades=C.GRADES, items=rows, aliases=C.ALIASES),
          open(os.path.join(HERE, 'index.json'), 'w'), ensure_ascii=False, indent=1)
L = ['# 原画索引', '', '由 `build.py` 从 `catalog.py` 生成，请不要手改这一页。说明见 [README.md](README.md)，能筛选的缩略图画廊是 [gallery.html](gallery.html)。', '',
     '复用等级：' + '｜'.join(f'**{k}** {v}' for k, v in C.GRADES.items()), '']
for ck, cn in C.CATS.items():
    sub = [r for r in rows if ck in r['cats']]
    if not sub: 
        L += [f'## {ck} {cn}', '', '（还没有图）', '']; continue
    L += [f'## {ck} {cn}', '', '| 缩略图 | 编号与画名 | 尺寸 | 等级 | 画面内容 | 可复用的情境 | 备注 | 已用在 |', '|---|---|---|---|---|---|---|---|']
    for r in sub:
        L.append(f"| [![{r['id']}](thumbs/{r['id']}.jpg)](../../{r['path']}) | **{r['id']}** {r['title']} | {r['w']}×{r['h']} | {r['grade']} | {r['content']} | {r['reuse']} | {r['note']} | {r['used']} |")
    L.append('')
L += ['## 内容相同的重复文件', '', '| 文件 | 等同于 |', '|---|---|'] + [f'| `{k}` | {v} |' for k, v in C.ALIASES.items()]
open(os.path.join(HERE, 'index.md'), 'w').write('\n'.join(L) + '\n')
print(len(rows), 'items')
