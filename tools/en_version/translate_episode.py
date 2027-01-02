#!/usr/bin/env python3
"""整集英文稿，一幕接一幕翻（2027-01-02，Lucia：「用 GPT 的最高能力的模型来翻译」）。

和 translate.py 的不同：只用一个模型一步到位（默认 gpt-6.3-astra，effort high）；前面各幕定下来的英文
一起交给模型，反复出现的说法前后一致；影片介绍和术语写在单独的 context 文件里；记下用了多少 token。
用法（要翻译站的环境变量，不打印）：
    cd ~/luciacosmos-translation && set -a && . ./.env && set +a && \
      venv/bin/python ~/lucia-storybook/tools/en_version/translate_episode.py <context.txt> <参考英文稿.json> <中文版目录> <输出.json> [更多 目录 输出 …]
已经有输出文件的幕不重翻（当作前文），要重翻就先把那个文件挪走。
"""
import json, os, re, sys, time, urllib.request
sys.path.insert(0, '/home/lucia/luciacosmos-translation')
MODEL, EFFORT, CAP = os.environ.get('EN_MODEL', 'gpt-6.3-astra'), 'high', 250000
SYS = """You are an experienced English-language writer of documentary narration who is also a fine translator from Chinese. Translate the Chinese voice-over of a video essay into English for an English-language version of the same film. The English must read as if written in English by a native writer for a calm, thoughtful narrator: idiomatic, natural rhythm when spoken aloud, no translationese, no stiff or calqued phrasing. You may restructure within a line and choose words freely, as long as the meaning, tone and line of thought of the Chinese are fully preserved and nothing is added or dropped.

"""
SCHEMA = {"type": "object", "additionalProperties": False, "required": ["lines"], "properties": {
    "lines": {"type": "array", "items": {"type": "object", "additionalProperties": False, "required": ["n", "segments"],
              "properties": {"n": {"type": "integer"}, "segments": {"type": "array", "items": {"type": "string"}}}}}}}
USED = {'in': 0, 'out': 0, 'reason': 0, 'calls': 0}


def zh_cues(actdir):
    s = open(actdir + '/js/timeline.js', encoding='utf-8').read()
    T = json.loads(s[s.index('{'):s.rindex('}') + 1])
    return ['|'.join(c['text'].replace('\n', '') for c in sh['cues']) for sh in T['shots']]


def need(z): return z.count('|') + 1 if z else 0


def check(d, zh):
    if len(d['lines']) != len(zh): return [f"need exactly {len(zh)} lines, got {len(d['lines'])}"]
    bad = []
    for l, z in zip(d['lines'], zh):
        if len(l['segments']) != need(z): bad.append(f"line {l['n']}: needs {need(z)} segments, got {len(l['segments'])}")
        for s in l['segments']:
            if len(s) > 84: bad.append(f"line {l['n']}: segment over 80 characters: {s}")
            if re.search(r'[^\x20-\x7e]|;|--|\.\.\.', s): bad.append(f"line {l['n']}: plain ASCII only, no semicolons, dashes or ellipses: {s}")
    return bad


def call(system, user, schema=SCHEMA):
    from config import settings
    from translator import build_qa_payload, fit_payload_to_model
    p = fit_payload_to_model(build_qa_payload(MODEL, system, user, effort=EFFORT, json_schema=schema))
    p['max_completion_tokens'] = 40000
    if USED['out'] > CAP: raise SystemExit('输出 token 超过上限，停下')
    req = urllib.request.Request('https://api.openai.com/v1/chat/completions', json.dumps(p).encode(),
                                 {'Authorization': 'Bearer ' + settings.OPENAI_API_KEY, 'Content-Type': 'application/json'})
    try:
        d = json.load(urllib.request.urlopen(req, timeout=1200))
    except urllib.error.HTTPError as e:
        raise SystemExit(f'HTTP {e.code}: ' + e.read().decode()[:400])
    u = d.get('usage') or {}
    USED['in'] += u.get('prompt_tokens', 0); USED['out'] += u.get('completion_tokens', 0); USED['calls'] += 1
    USED['reason'] += (u.get('completion_tokens_details') or {}).get('reasoning_tokens', 0)
    return d['choices'][0]['message']['content']


def main():
    ctx = open(sys.argv[1], encoding='utf-8').read().strip()
    ref = json.load(open(sys.argv[2], encoding='utf-8'))
    a = sys.argv[3:]; done = []
    head = "REFERENCE (an earlier episode of the same series, final English, for voice and register only):\n" + \
        "\n".join(f"{z}\n=> {' | '.join(l['segments'])}" for z, l in zip(ref['zh'], ref['lines']))
    for i in range(0, len(a), 2):
        actdir, out = a[i].rstrip('/'), a[i + 1]; name = actdir.split('/')[-1]
        if os.path.exists(out):
            done.append((name, json.load(open(out, encoding='utf-8')))); print(name, '已有，跳过', flush=True); continue
        zh = zh_cues(actdir)
        prev = "".join(f"\n\n[{n}]\n" + "\n".join(f"{z}\n=> {' | '.join(l['segments'])}" for z, l in zip(d['zh'], d['lines']) if z) for n, d in done)
        rest = "\n".join(z.replace('|', '') for j in range(i + 2, len(a), 2) for z in zh_cues(a[j].rstrip('/')) if z)
        user = head + ("\n\nEARLIER ACTS OF THIS EPISODE (final English, keep wording consistent with it):" + prev if prev else "") + \
            ("\n\nWHAT COMES LATER IN THIS EPISODE (Chinese, for context only, do not translate now):\n" + rest if rest else "") + \
            "\n\nNOW TRANSLATE THIS ACT:\n" + "\n".join(f"{k+1} [{need(z)} segments]: {z}" for k, z in enumerate(zh))
        t = time.time()
        for attempt in range(3):
            d = json.loads(call(SYS + ctx, user)); bad = check(d, zh)
            if not bad: break
            user += "\n\nYour previous answer broke these rules, fix them:\n" + "\n".join(bad)
        else:
            raise SystemExit(name + ' 三次都不合格：' + '; '.join(bad))
        os.makedirs(os.path.dirname(out), exist_ok=True)
        rec = {'model': f'{MODEL}（effort {EFFORT}，一步）', 'zh': zh, 'lines': d['lines']}
        json.dump(rec, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        done.append((name, rec))
        print(name, '句', len(zh), '用时', round(time.time() - t), '秒', '累计', USED, flush=True)
    print('合计', USED)
main()
