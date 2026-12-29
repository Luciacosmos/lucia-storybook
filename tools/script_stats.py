# -*- coding: utf-8 -*-
"""文稿核对：逐幕数正文净字数、段落、句数，查重复段落。只读 script.md，不改它。
用法：python3 tools/script_stats.py            → 打印两集的表
      from script_stats import acts              → [(标题, [段落…])]，段落是去掉 ** 和 > 的正式旁白
规则：`## 第…幕` 开一幕；`---` 之后（片尾画面设计、预告）不算旁白；`<!-- -->` 不算。
净字数 = 去掉空白和 Markdown 记号（**、>）后的全部字符，含标点。句数按 。？！ 数。"""
import re, sys, os
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
FILES = {'ep02': 'episodes/ep02-yogacara-world/script.md', 'ep03': 'episodes/ep03-yogacara-experience/script.md'}
def clean(p):
    p = re.sub(r'^>\s*', '', p.strip()); return p.replace('**', '')
def acts(ep):
    txt = open(os.path.join(ROOT, FILES[ep]), encoding='utf-8').read()
    body, _, tail = txt.partition('\n---\n')
    out, cur = [], None
    for blk in re.split(r'\n\s*\n', body):
        blk = blk.strip()
        if not blk or blk.startswith('<!--'): continue
        if blk.startswith('## '): cur = (blk[3:].strip(), []); out.append(cur)
        elif blk.startswith('# '): continue
        elif cur: cur[1].append(clean(blk))
    return out
def net(s): return len(re.sub(r'\s', '', s))
def han(s): return len(re.findall(r'[\u4e00-\u9fff]', s))   # 只数汉字，不含标点、数字、英文
if __name__ == '__main__':
    seen = {}
    for ep in FILES:
        tot = 0; print(ep)
        for title, ps in acts(ep):
            n = sum(net(p) for p in ps); tot += n
            sents = sum(len(re.findall(r'[。？！]', p)) for p in ps)
            print(f'  {title}｜汉字 {sum(han(p) for p in ps)}｜含标点 {n}｜段落 {len(ps)}｜句 {sents}')
            for p in ps:
                if p in seen: print('   重复段落：', p[:20], '← 也在', seen[p])
                seen[p] = title
        print('  合计', tot)
        raw = open(os.path.join(ROOT, FILES[ep]), encoding='utf-8').read()
        for w in ['行运', '刑', '冲相', '拱']: 
            if w in raw: print('   出现了不该有的术语：', w)
        print('   行进', raw.count('行进'), '次；四分相', raw.count('四分相'), '次；引文块', len(re.findall(r'^> ', raw, re.M)))
