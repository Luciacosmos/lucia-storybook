import json, sys, html, os
sys.path.insert(0, '/home/lucia/lucia-storybook/tools/en_version'); sys.argv = ['x']
src = open('/home/lucia/lucia-storybook/tools/en_version/translate_episode.py', encoding='utf-8').read().replace('\nmain()\n', '\n')
exec(src)
P = '/home/lucia/lucia-storybook/episodes/archetypal-eye/'
ACTS = [('act00-01', None), ('act02', '第二幕｜一座熟悉的办公楼'), ('act03', '第三幕｜父亲的钥匙'), ('act04', '第四幕｜一本空白的计划手册'),
        ('act05', '第五幕｜让我们再看一遍'), ('act06', '第六幕｜从万千事物中感受星体的象征意义'), ('act07', '第七幕｜打开她的星图'), ('act08', '第八幕｜合上星图')]
ZT = ['通过星图，重新观看生命', '序幕｜重新观看', '第一幕｜一个寻常的早晨'] + [t for _, t in ACTS[1:]]
tf = P + 'preview/titles-en.json'
if not os.path.exists(tf):
    full = "\n".join(' '.join(l['segments']) for a, _ in ACTS for l in json.load(open(P + f'preview/{a}-en/build/narration-en.json'))['lines'])
    sch = {"type": "object", "additionalProperties": False, "required": ["titles"], "properties": {"titles": {"type": "array", "items": {"type": "string"}}}}
    ctx = open('/home/lucia/lucia-storybook/tools/en_version/context-archetypal-eye.txt', encoding='utf-8').read().split('Format:')[0]
    u = "The finished English narration of the film:\n" + full + "\n\nTranslate these titles (the first is the film's title, which is also its closing line, spoken aloud; the rest are chapter titles shown on screen as 'Prologue: ...', 'Act 1: ...' and so on). Keep them short, natural English titles, consistent with the narration's wording. Never use 'archetype' or 'stars'. Return them in the same order.\n" + "\n".join(ZT)
    t = json.loads(call("You title documentary films in English, translating from Chinese.\n\n" + ctx, u, sch))['titles']
    assert len(t) == len(ZT)
    json.dump({'model': MODEL, 'zh': ZT, 'en': t, 'usage': USED}, open(tf, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(USED)
T = json.load(open(tf, encoding='utf-8')); en = dict(zip(T['zh'], T['en']))
md = [f"# {en[ZT[0]]}\n\n《{ZT[0]}》英文旁白（gpt-6.3-astra 翻译，2027-01-02）。每句的分段和中文字幕一一对应；源头是各幕 `preview/<幕>-en/build/narration-en.json`，要改词改那里，再重新生成这一页。\n"]
ht = []
for a, title in ACTS:
    d = json.load(open(P + f'preview/{a}-en/build/narration-en.json', encoding='utf-8'))
    for i, (z, l) in enumerate(zip(d['zh'], d['lines'])):
        if a == 'act00-01' and i in (0, 10): title = ZT[1] if i == 0 else ZT[2]
        elif i > 0: title = None
        if title:
            md.append(f"\n## {title}　{en[title]}\n"); ht.append(f"<h2>{html.escape(title)}<br><span>{html.escape(en[title])}</span></h2>")
        if not z: continue
        e = ' '.join(l['segments'])
        md.append(f"{z.replace('|', '')}\n\n> {e}\n"); ht.append(f"<div class=p><p class=z>{html.escape(z.replace('|', ''))}</p><p class=e>{html.escape(e)}</p></div>")
md.append(f"\n**{ZT[0]}。**\n\n> **{en[ZT[0]]}.**\n"); ht.append(f"<div class=p><p class=z><b>{ZT[0]}。</b></p><p class=e><b>{html.escape(en[ZT[0]])}.</b></p></div>")
open(P + 'script-en.md', 'w', encoding='utf-8').write("\n".join(md))
out = '/home/lucia/luciacosmos/static/storybook/archetypal-eye/narration-en/'; os.makedirs(out, exist_ok=True)
open(out + 'index.html', 'w', encoding='utf-8').write(f"""<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>英文旁白对照｜{ZT[0]}</title>
<style>body{{margin:0;background:#f6efe2;color:#2b2620;font:17px/1.7 -apple-system,"PingFang SC","Noto Sans SC",sans-serif}}
main{{max-width:720px;margin:0 auto;padding:20px 18px 60px}}h1{{font-size:24px;line-height:1.35;margin:10px 0 4px}}h1 span,h2 span{{font-weight:500;color:#7a4a2a;font-family:Georgia,serif}}
.note{{color:#776b5c;font-size:14px;margin:0 0 18px}}h2{{font-size:19px;line-height:1.4;margin:34px 0 10px;padding-top:14px;border-top:1px solid #d9cbb3}}
.p{{margin:0 0 16px}}.p p{{margin:0}}.z{{color:#5d5346;font-size:15.5px}}.e{{font-family:Georgia,"Times New Roman",serif;font-size:18px;line-height:1.55}}</style>
<main><h1>{ZT[0]}<br><span>{html.escape(en[ZT[0]])}</span></h1><p class=note>英文旁白对照稿 · GPT 最高一档模型（gpt-6.3-astra）翻译 · 2027-01-02 · 上面是中文，下面是英文</p>
{''.join(ht)}</main></html>""")
print(json.dumps(en, ensure_ascii=False, indent=1))
