#!/usr/bin/env python3
"""英文版的文稿：把某一幕中文版时间表里的字幕（每句分成几条）翻成英文，分段数一一对应。

两步，都走翻译站的 GPT 接口（花钱，Lucia 2026-12-29 定的做法）：gpt-6.1-terra 初译 → gpt-6.1-sol 润色。
用法（要翻译站的环境变量，不打印）：
    cd ~/luciacosmos-translation && set -a && . ./.env && set +a && \
      venv/bin/python ~/lucia-storybook/tools/en_version/translate.py <参考英文稿.json> <中文版那一幕的目录> <输出.json> [更多 目录 输出 …]
参考英文稿 = 已经定稿的一幕（第一幕 act01-v2-en/build/narration-en.json），给模型对齐用词和语气。
"""
import asyncio, json, re, sys
sys.path.insert(0, '/home/lucia/luciacosmos-translation')
DRAFT, POLISH = 'gpt-6.1-terra', 'gpt-6.1-sol'
COMMON = """The film: "The Astrological Worldview", episode 1, "Can Destiny Really Be Calculated and Predicted?", an illustrated video essay in seven acts (astrology's promise of calculation; Newton's clockwork universe; quantum mechanics; chaos theory; "loaded dice"; the fate of an apple seed; how should we understand destiny). The narrator is calm, thoughtful, literary but plain, thinking aloud with the viewer.

Format: each line is one narration sentence split by "|" into subtitle segments, each timed to its own picture. Return exactly the same number of segments per line, in the same order, each English segment matched in content to the corresponding Chinese segment, while the segments read in order as fluent English. Each segment at most 80 characters. Plain ASCII punctuation only: commas, colons, periods, question marks, double quotes. No em dashes, no semicolons (the text is read by a speech synthesizer).

Terminology (fixed): 占星学 astrology; 星图 chart / birth chart; 本命星图 natal chart; 相位 aspect; 命运 destiny (one word throughout); 规律 laws; when 星辰 / 星体 / 天上的星 mean the bodies astrology works with, say "planets", not "stars" (the author's rule); 天体 celestial bodies; 确定性 certainty or determinism as fits; 灌了铅的骰子 loaded dice. Names: Newton, Laplace (Laplace's demon), Einstein, Bohr, Heisenberg, Lorenz (Edward Lorenz), Joseph Ford. Where the Chinese quotes a famous line that has a standard English form, use that form.
If a line is already in English, return it unchanged."""
DRAFT_SYS = "You translate the Chinese voice-over of a video essay into English for an English-language version of the same film. Faithful and complete, nothing added or dropped, natural when read aloud.\n\n" + COMMON
POLISH_SYS = """You are an experienced English-language writer of documentary narration. You are given the Chinese voice-over of a video essay and a faithful first-draft English translation. Rewrite the English so it reads as if written in English by a native writer for a calm, thoughtful narrator: idiomatic, natural rhythm when spoken aloud, no translationese, no stiff or calqued phrasing. You may restructure sentences and choose different words freely, as long as the meaning and line of thought of the Chinese are fully preserved and nothing is added or dropped.

""" + COMMON
SCHEMA = {"type": "object", "additionalProperties": False, "required": ["lines"], "properties": {
    "lines": {"type": "array", "items": {"type": "object", "additionalProperties": False, "required": ["n", "segments"],
              "properties": {"n": {"type": "integer"}, "segments": {"type": "array", "items": {"type": "string"}}}}}}}


def zh_cues(actdir):
    s = open(actdir + '/js/timeline.js', encoding='utf-8').read()
    T = json.loads(s[s.index('{'):s.rindex('}') + 1])
    return ['|'.join(c['text'].replace('\n', '') for c in sh['cues']) for sh in T['shots']]


def check(d, zh):
    assert len(d['lines']) == len(zh), (len(d['lines']), len(zh))
    bad = []
    for l, z in zip(d['lines'], zh):
        if len(l['segments']) != z.count('|') + 1: bad.append(f"line {l['n']}: needs {z.count('|') + 1} segments, got {len(l['segments'])}")
        for s in l['segments']:
            if len(s) > 84: bad.append(f"line {l['n']}: segment over 80 characters: {s}")
            if re.search(r'[;\u2014\u2013]', s): bad.append(f"line {l['n']}: no semicolons or dashes: {s}")
    return bad


async def ask(model, system, user, zh, effort):
    from translator import _chat, build_qa_payload
    for attempt in range(3):
        raw = await _chat(build_qa_payload(model, system, user, effort=effort, json_schema=SCHEMA), timeout=900.0)
        d = json.loads(raw); bad = check(d, zh)
        if not bad: return d, len(system) + len(user), len(raw)
        user += "\n\nYour previous answer broke these rules, fix them:\n" + "\n".join(bad)
    raise SystemExit('三次都不合格：' + '; '.join(bad))


async def one(ref, actdir, out):
    zh = zh_cues(actdir)
    refs = "\n".join(f"{z}\n=> {' | '.join(l['segments'])}" for z, l in zip(ref['zh'], ref['lines']))
    head = "REFERENCE (act 1, final English, for tone and wording):\n" + refs + "\n\nNOW THIS ACT:\n"
    u1 = head + "\n".join(f"{i+1} [{z.count('|')+1} segments]: {z}" for i, z in enumerate(zh))
    d1, a1, b1 = await ask(DRAFT, DRAFT_SYS, u1, zh, 'medium')
    u2 = head + "\n\n".join(f"LINE {i+1} [{z.count('|')+1} segments]\nZH: {z}\nDRAFT: {' | '.join(l['segments'])}" for i, (z, l) in enumerate(zip(zh, d1['lines'])))
    d2, a2, b2 = await ask(POLISH, POLISH_SYS, u2, zh, 'high')
    json.dump({'model': DRAFT + ' 初译 + ' + POLISH + ' 润色', 'zh': zh, 'draft': d1['lines'], 'lines': d2['lines']}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(actdir.split('/')[-1], '句', len(zh), '送', a1 + a2, '回', b1 + b2, '字符', flush=True)


async def main():
    from translator import _qa_require_key
    _qa_require_key(DRAFT); _qa_require_key(POLISH)
    ref = json.load(open(sys.argv[1], encoding='utf-8'))
    a = sys.argv[2:]
    await asyncio.gather(*[one(ref, a[i].rstrip('/'), a[i + 1]) for i in range(0, len(a), 2)])
asyncio.run(main())
