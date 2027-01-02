#!/usr/bin/env python3
"""《通过星图，重新观看生命》序幕 + 第一幕：整幕试片的素材、时间表、声音。

用法：  ~/.venvs/storybook/bin/python build/build.py          （在 preview/act00-01/ 里跑）
        ~/.venvs/storybook/bin/python build/build.py --times  （同时打印每条字幕的时刻）
        --no-audio 不出声音；--no-art 不重做图

旁白：to-seat/tts/2027-01-01-storybook-archetypal-eye-act00/n01–n10.wav、…-act01/n01–n11.wav（家里 Qwen3-TTS）。
      录音还没到的时候按字数估时长（时间表里 provisional = true，没有声音）。
出：audio/mix.mp3（旁白 + 环境声）、audio/voice.mp3（只有旁白，网址加 ?amb=0 用它）、js/timeline.js、js/data.js、img/*、font/kai-subset.woff2。
原画文件本身不改；修补和合成都只落在 img/ 里（见 art()）。
"""
import json, re, shutil, subprocess, sys, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
EP = OUT.parent.parent
ROOT = EP.parent.parent
FONT = Path.home() / '.local/share/fonts/LXGWWenKai-Regular.ttf'
TTS = [Path('/srv/lucia-exchange/to-seat/tts/2027-01-01-storybook-archetypal-eye-act00'),
       Path('/srv/lucia-exchange/to-seat/tts/2027-01-01-storybook-archetypal-eye-act01')]
NP, NA = 10, 11            # 序幕 10 句，第一幕 11 句（第一幕文稿第 5 段拆成两句）
N = NP + NA
FIX = {}                   # {句号: 'fix1'}：换用 narration/fix1/ 里重配的

# 字幕分条（「|」分条，「/」换行）；拼起来必须和文稿一字不差。每行含标点最多 16 字、最多两行。
CUES = [
    # 序幕
    "我们是否都有过|这样的经验？",
    "有时候，|认识一个人很多年之后，|我们会在某一个/不经意的瞬间，|突然发现，|原来他还有这样的一面。",
    "有时候，|一本年轻时读过的书，|多年以后重新翻开，|同样的文字，|却读出了许多/当年未曾领会的意味。",
    "我们自己的生命，|也常常如此。",
    "有些事情，|在发生的时候，|我们并不知道|它们对于自己意味着什么。",
    "直到许多年以后，|当我们重新回望，|才渐渐看清，|那些曾经散落在岁月里的、|看似毫不相干的人与事，|彼此之间|竟然有着如此微妙的联系。",
    "有时候，|只是观看的角度发生了变化，|我们便能在/那些早已熟悉的事物之间，|发现一些过去未曾察觉的/秩序与规律。",
    "而占星学，|恰恰为我们提供了|这样一种观看生命的视角。",
    "一种新的观看方式，|或许也会渐渐改变|我们理解自己、|理解这个世界，|乃至度过这一生的方式。",
    "让我们从|一个平凡的女人的故事讲起。",
    # 第一幕
    "那天早晨，|城里起了很大的雾。",
    "从办公室的窗户望出去，|往日清晰可见的高楼，|只剩下了一些/模模糊糊的轮廓。",
    "她站在窗前，|手里端着一杯/刚刚冲好的咖啡。",
    "在这座办公楼里，|她已经工作了十五年。",
    "十五年前，|她还是一个/刚刚入职的年轻姑娘。",
    "如今，|她已经四十三岁，|是一个部门的主管，|也是两个孩子的母亲。",
    "这些年来，|她一直很努力地/经营着自己的生活。",
    "每年年初，|她都会为自己准备|一本新的计划手册。",
    "她尤其喜欢在年末的时候，|翻看那些/写得满满当当的纸页，|看看自己是如何|一步一步地，|走到了今天。",
    "她也一直相信，|只要这样走下去，|未来的生活，|大致会是她所期望的样子。",
    "然而，|最近这一年，|有些事情开始变得|不那么确定了。",
]
CUTS = [[None] * (c.count('|')) for c in CUES]      # 句中切点离停顿远的，在这里手写（秒，从这一句录音开头算）
STRETCH = {}                    # 在录音自己的停顿处加静音：{句: {第几个切点: 加几秒}}。录音不变速。
LEAD = 2.8                      # 开头：从暗处亮起约 2 秒再开口
GAP = 0.3
GAPS = {                        # 第 k 句之前留多久
    2: 1.9, 3: 3.2, 4: 2.2, 5: 2.2, 6: 2.2, 7: 2.6, 8: 2.8, 9: 2.2,
    10: 4.5,                    # 过肩停 2 秒，翻页无声 2.5 秒
    11: 7.5,                    # 说完停 1.5 秒，进城 4.5 秒，满幅晨雾 1.5 秒
    12: 1.7, 13: 1.6, 14: 2.4, 15: 1.3, 16: 1.5, 17: 2.0, 18: 1.5, 19: 2.2, 20: 2.4, 21: 2.8,
}
# 2027-01-02 Lucia 定的停顿标准：句与句之间 0.9 秒，换场景 1.4 秒（前一句说完到后一句开口）。
# PAUSE = {第 k 句之前: 秒}；写在这里的按它算（盖过 GAPS），没写的是要停下来想一想、或画面上有无声动作的地方，仍照 GAPS。
PAUSE = {2:1.4,3:1.4,4:1.4,5:1.4,6:1.4,7:1.4,8:1.4,9:1.4,12:1.4,13:1.4,14:1.4,15:1.4,16:1.4,17:0.9,18:0.9,19:1.4,20:1.4,21:1.4}
TAIL = 5.0                      # 最后一句说完：停在雾里的楼（接第二幕）
RATE = 3.76                     # 没有录音时：每秒几个汉字


def silences(p, noise=-34, d=0.10):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(p), '-af', f'silencedetect=noise={noise}dB:d={d}', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return st, en


def src_wav(i):
    """第 i 句（1 起）的录音；没有就 None。"""
    act, k = (0, i) if i <= NP else (1, i - NP)
    if i in FIX:
        f = EP / f'narration/{FIX[i]}/act{act:02d}-n{k:02d}.wav'
        if f.exists(): return f
    f = TTS[act] / f'n{k:02d}.wav'
    return f if f.exists() else None


def script_lines():
    t = (EP / 'script.md').read_text(encoding='utf-8')
    def sec(name):
        m = re.search(r'## ' + name + r'[^\n]*\n(.*?)(?=\n## |\Z)', t, re.S)
        return [p.strip() for p in m.group(1).split('\n\n') if p.strip() and not p.strip().startswith('（')]
    a = []
    for p in sec('第一幕'):
        if p.startswith('十五年前'):
            i = p.index('如今'); a += [p[:i].strip(), p[i:].strip()]
        else: a.append(p)
    return sec('序幕') + a


def timing():
    lines = script_lines()
    assert len(lines) == N == len(CUES), len(lines)
    nar = json.loads((EP / 'narration/act00.json').read_text(encoding='utf-8')) + json.loads((EP / 'narration/act01.json').read_text(encoding='utf-8'))
    for i, (l, c) in enumerate(zip(lines, CUES)):
        assert c.replace('|', '').replace('/', '') == l == nar[i]['subtitle'], f'第 {i+1} 句字幕和文稿不一致'
        for part in c.split('|'):
            rows = part.split('/')
            assert len(rows) <= 2 and all(len(r) <= 16 for r in rows), part
    have = all(src_wav(i) for i in range(1, N + 1))
    v0 = HERE / 'voice0'; v0.mkdir(exist_ok=True); (HERE / 'voice').mkdir(exist_ok=True)
    shots, t, report = [], LEAD, []
    for i in range(N):
        parts = CUES[i].split('|')
        n_ch = [len(x.replace('/', '')) for x in parts]
        if not have:
            d = len(re.findall(r'[\u4e00-\u9fff]', lines[i])) / RATE + 0.25 * len(re.findall(r'[，、]', lines[i])) + 0.3
            lead, tail, vend, mids = 0.0, d, d - 0.2, []
        else:
            p = v0 / f'n{i+1:02d}.wav'; shutil.copyfile(src_wav(i + 1), p)
            with wave.open(str(p)) as w: d = w.getnframes() / w.getframerate()
            st, en = silences(p)
            en = en + [d] * (len(st) - len(en))
            lead = max(0.0, en[0] - 0.15) if st and st[0] < 0.05 else 0.0
            tail = st[-1] + 0.3 if st and st[-1] > d - 0.9 else d
            vend = st[-1] if st and st[-1] > d - 0.9 else d
            mids = [(a + b) / 2 for a, b in zip(st, en) if a > lead + 0.3 and b < vend - 0.2]
        cuts, acc = [], 0
        for k in range(len(parts) - 1):
            acc += n_ch[k]
            est = lead + (vend - lead) * acc / sum(n_ch)
            if CUTS[i][k] is not None:
                cuts.append(CUTS[i][k]); report.append(f'  第 {i+1:02d} 句 切点 {CUTS[i][k]:.2f}（手写）'); continue
            best = min(mids, key=lambda m: abs(m - est)) if mids else None
            if best is not None and abs(best - est) <= 0.7 and (not cuts or best > cuts[-1] + 0.4):
                cuts.append(round(best, 2)); report.append(f'  第 {i+1:02d} 句 切点 {best:.2f}（停顿；按字数估 {est:.2f}）「{parts[k][-4:]}｜{parts[k+1][:4]}」')
            else:
                cuts.append(round(est, 2)); report.append(f'  第 {i+1:02d} 句 切点 ~{est:.2f}（没有停顿，按字数估的）「{parts[k][-4:]}｜{parts[k+1][:4]}」')
        st_ = STRETCH.get(i + 1, {}) if have else {}
        if have:
            with wave.open(str(p)) as w: par = w.getparams(); raw = w.readframes(w.getnframes())
            fb, pieces, last, acc, nc = par.sampwidth * par.nchannels, [], 0, 0.0, []
            for k, c in enumerate(cuts):
                if k in st_:
                    pos = int(c * par.framerate) * fb
                    pieces += [raw[last:pos], b'\0' * (int(st_[k] * par.framerate) * fb)]; last = pos
                    acc += st_[k]; nc.append(round(c + acc - 0.1, 2))
                else: nc.append(round(c + acc, 2))
            pieces.append(raw[last:])
            with wave.open(str(HERE / 'voice' / f'n{i+1:02d}.wav'), 'wb') as w:
                w.setparams(par); w.writeframes(b''.join(pieces))
            cuts = nc; d += acc; tail += acc
        if i:
            g = GAPS.get(i + 1, GAP)
            if have and (i + 1) in PAUSE: g = max(0.05, PAUSE[i + 1] - (shots[-1]['n1'] - shots[-1]['s1']) - lead - 0.15)
            t += g
        n0 = t; t += d
        edges = [lead] + cuts + [min(d + 0.2, tail + 0.25)]
        assert len(edges) == len(parts) + 1 and edges == sorted(edges), (i + 1, edges)
        cues = [{'t0': round(n0 + edges[k], 2), 't1': round(n0 + edges[k + 1], 2), 'text': parts[k].replace('/', '\n')} for k in range(len(parts))]
        shots.append({'n0': round(n0, 2), 'n1': round(n0 + d, 2), 's0': round(n0 + lead + 0.15, 2), 's1': round(n0 + min(d, tail - 0.3), 2), 'cues': cues})
    return lines, shots, round(t + TAIL, 2), report, have


def marks(shots, dur):
    """换画的时刻（js/scenes.js 用）。句号：序幕 1–10，第一幕 11–21。"""
    L = lambda k: shots[k - 1]
    C = lambda k, j: shots[k - 1]['cues'][j]['t0']
    M = {
        # 序幕
        'p02': L(2)['s0'] - 1.1, 'pull0': C(2, 3) - 1.2, 'pull1': C(2, 4) + 1.6,
        'p03': L(3)['s0'] - 1.1, 'p04': C(3, 2) - 0.15, 'p05': C(3, 3) - 0.5,
        'p06': L(4)['s0'] - 1.1,
        'p07a': L(5)['s0'] - 1.1, 'p07b': C(5, 2) - 0.15,
        'p08': L(6)['s0'] - 1.1, 'road': C(6, 1), 'scat': C(6, 4) - 0.3, 'link': C(6, 6) - 0.2,
        'p09': L(7)['s0'] - 1.1,
        'p10': L(8)['s0'] - 0.4,
        'p11a': L(9)['s0'] - 1.1, 'p11b': C(9, 2) - 0.15,
        'p12a': L(9)['s1'] + 2.0, 'p12b': C(10, 1) + 0.15,
        'push': L(10)['s1'] + 1.5, 'a01': L(10)['s1'] + 6.0,
        # 第一幕
        'a02': L(12)['s0'] - 0.9, 'a03': L(13)['s0'] - 0.3,
        'a04': L(14)['s0'] - 1.1, 'a05': L(15)['s0'] - 0.7,
        'a06': L(16)['s0'] - 0.6, 'a07': C(16, 3) - 0.35, 'wide': L(16)['s1'] + 0.5,
        'a08': L(18)['s0'] - 0.2, 'a08e': L(18)['s1'] + 0.3,
        'a09': L(19)['s0'] - 1.1, 'near0': C(19, 1) - 0.2, 'near1': C(19, 4) + 0.6,
        'a10': L(20)['s0'] - 1.1,
        'a11': L(21)['s0'] - 1.1, 'tower': C(21, 2) - 0.3,
    }
    M = {k: round(v, 2) for k, v in M.items()}
    order = ['p02', 'p03', 'p04', 'p05', 'p06', 'p07a', 'p07b', 'p08', 'p09', 'p10', 'p11a', 'p11b', 'p12a', 'p12b', 'push', 'a01',
             'a02', 'a03', 'a04', 'a05', 'a06', 'a07', 'wide', 'a08', 'a08e', 'a09', 'a10', 'a11', 'tower']
    for a, b in zip(order, order[1:]):          # 停顿缩短以后：后一个时刻不许早于前一个（早了就顺延，并说一声）
        if M[b] < M[a]: print(f'  顺延 {b}: {M[b]} → {M[a]}'); M[b] = M[a]
    seq = [0.0] + [M[k] for k in order] + [dur]
    assert seq == sorted(seq), [(k, M[k]) for k in order]
    return M, order


# 《庄子·至乐》鼓盆而歌一段。字已对照维基文库《莊子/至樂》（已校对版）逐字核过，没有异文；标点照通行的简体排印本。
ZHUANG = ('庄子妻死，惠子吊之，庄子则方箕踞鼓盆而歌。惠子曰：“与人居，长子老身，死不哭亦足矣，又鼓盆而歌，不亦甚乎！”',
          '庄子曰：“不然。是其始死也，我独何能无概然！察其始而本无生，非徒无生也而本无形，非徒无形也而本无气。杂乎芒芴之间，变而有气，气变而有形，形变而有生，今又变而之死，是相与为春秋冬夏四时行也。人且偃然寝于巨室，而我噭噭然随而哭之，自以为不通乎命，故止也。”')
MARK = '又鼓盆而歌，不亦甚乎'          # 当年划了铅笔线的
READ = ('察其始而本无生', '四时行也')   # 这一次读到的（不划线）


def art():
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    import numpy as np, cv2
    E1, E2, A = ROOT / 'episodes/ep01-destiny/images', ROOT / 'episodes/ep02-yogacara-world/images', EP / 'images'
    img = OUT / 'img'; img.mkdir(exist_ok=True)
    jpg = {
        'r01': E1 / 'act07-red-shawl/03.png', 'r02': E1 / 'act04-red-shawl/12.png', 'r03': E1 / 'act04-red-shawl/13.png',
        'r04': E1 / 'act01-red-shawl/02.png', 'r06': E1 / 'act01-red-shawl/05.png', 'r07': E1 / '02-bridge-meeting.png',
        'r08': E1 / 'act02-red-shawl/09.png', 'r09': E2 / 'act04-red-shawl/17.png', 'r10': E1 / 'act07-red-shawl/02.png',
        'r11': E2 / 'act01-red-shawl/01.png', 'r12': E1 / 'act01-red-shawl/03.png',
        'n01': A / '01.png', 'n02': A / '02.png', 'n3w': A / '03-worried.png', 'n04': A / '04.png', 'm02': A / 'M02.png',
        'n05': A / '05.png', 'photo': A / '05-photo.png', 'n06': A / '06.png', 'n07': A / '07.png',
    }
    sv = lambda pic, name, q=90: pic.save(img / f'{name}.jpg', quality=q, optimize=True, progressive=True, subsampling=0)
    for k, p in jpg.items():
        if (img / f'{k}.jpg').exists(): continue
        pic = Image.open(p).convert('RGB'); assert pic.size == ((1024, 576) if k == 'photo' else (1672, 941)), (k, pic.size)
        sv(pic, k)
    data = {}

    # r05x：托腮那幅，把右页上的骰子和它的影子补成纸面（原画 act05-red-shawl/02.png 不动）
    src = cv2.imread(str(E1 / 'act05-red-shawl/02.png'))
    mask = np.zeros(src.shape[:2], np.uint8); cv2.fillPoly(mask, [np.array([[910, 511], [976, 509], [986, 528], [1003, 552], [1000, 574], [972, 584], [928, 584], [908, 566]])], 255)   # 骰子连影子，留在纸面以内
    mask = cv2.dilate(mask, np.ones((3, 3), np.uint8))
    out = cv2.inpaint(src, mask, 5, cv2.INPAINT_TELEA).astype(np.float32)
    out = np.where(mask[..., None] > 0, cv2.GaussianBlur(out, (0, 0), 3), out)                            # 先抹平，再加纸纹
    rs = np.random.RandomState(5); grain = cv2.GaussianBlur(rs.normal(0, 1, src.shape[:2]).astype(np.float32), (0, 0), sigmaX=4.5, sigmaY=0.9)
    grain = grain / grain.std() * 5.5 + cv2.GaussianBlur(rs.normal(0, 1, src.shape[:2]).astype(np.float32), (0, 0), 0.7) * 3.0
    soft = cv2.GaussianBlur(mask.astype(np.float32) / 255, (0, 0), 1.5)[..., None]
    out = np.clip(src * (1 - soft) + (out + grain[..., None] * np.array([0.8, 0.95, 1.0], np.float32)) * soft, 0, 255).astype(np.uint8)
    cv2.imwrite(str(img / 'r05x.jpg'), out, [cv2.IMWRITE_JPEG_QUALITY, 90])

    # m01：R04 右页排上《庄子·至乐》和铅笔线。放大 3 倍做，单独一张，播放时盖在右页上（原画只有纸，放大不怕糊）
    K = 3; bx = (820, 70, 595, 680)                           # 右页连一圈边（原画坐标）
    r04 = Image.open(jpg['r04']).convert('RGB')
    page = r04.crop((bx[0], bx[1], bx[0] + bx[2], bx[1] + bx[3])).resize((bx[2] * K, bx[3] * K), Image.BICUBIC)
    ink = Image.new('L', page.size, 0); dr = ImageDraw.Draw(ink)
    fs, lh, per = 19, 36, 23                                  # 字号、行高（原画像素）、每行字数
    f = ImageFont.truetype(str(FONT), fs * K); fh = ImageFont.truetype(str(FONT), 15 * K)
    X0, Y0 = 895, 180                                         # 正文左上角（原画坐标）
    lx = lambda x: (x - bx[0]) * K; ly = lambda y: (y - bx[1]) * K
    dr.text((lx(X0), ly(122)), '庄子 · 外篇', font=fh, fill=150)
    dr.text((lx(X0 + per * fs) - fh.getlength('至乐第十八'), ly(122)), '至乐第十八', font=fh, fill=150)
    dr.line([(lx(X0), ly(148)), (lx(X0 + per * fs), ly(148))], fill=110, width=2)
    pos, y = [], Y0                                           # pos：[(字, 左, 顶)]，原画坐标
    for para in ZHUANG:
        col = 2
        for i, ch in enumerate(para):
            if col >= per and ch not in '，。！？；：”、': col = 0; y += lh
            pos.append((ch, X0 + col * fs, y)); dr.text((lx(X0 + col * fs), ly(y)), ch, font=f, fill=215); col += 1
        y += lh
    ink = ink.filter(ImageFilter.GaussianBlur(0.8))
    txt = ''.join(p[0] for p in pos); a = txt.index(MARK); b = a + len(MARK)
    pen = Image.new('L', page.size, 0); pd = ImageDraw.Draw(pen)
    import random; rnd = random.Random(7)
    for yy in sorted(set(p[2] for p in pos[a:b])):             # 铅笔线：跟着字走，换行就分两段，略歪
        xs = [p[1] for p in pos[a:b] if p[2] == yy]
        pts = [(lx(x), ly(yy + fs + 7) + rnd.uniform(-2.2, 2.2) * K + (x - xs[0]) * 0.012 * K) for x in list(range(xs[0] - 2, xs[-1] + fs + 4, 14)) + [xs[-1] + fs + 4]]
        pd.line(pts, fill=150, width=int(1.5 * K), joint='curve')
    pen = pen.filter(ImageFilter.GaussianBlur(1.1))
    pg = np.asarray(page).astype(np.float32)
    al = np.asarray(ink).astype(np.float32)[..., None] / 255; pg = pg * (1 - al) + np.array([66, 58, 52], np.float32) * al
    al = np.asarray(pen).astype(np.float32)[..., None] / 255; pg = pg * (1 - al) + np.array([88, 86, 90], np.float32) * al
    sv(Image.fromarray(np.clip(pg, 0, 255).astype(np.uint8)), 'm01', 88)
    ya = [p[2] for p in pos[a:b]]; ra = txt.index(READ[0]); rb = txt.index(READ[1]) + len(READ[1])
    data['m01'] = {'box': list(bx), 'mark': [min(ya), max(ya) + fs], 'read': [pos[ra][2], pos[rb - 1][2] + fs], 'cx': X0 + per * fs / 2}

    # n02p：雾城印在 R04 右页上的样子（高清，正片叠底纸色）。播放时放在右页的小矩形里，推到满幅途中换回 n02
    RECT = (858, 241, 520, 293)
    n02 = np.asarray(Image.open(jpg['n02']).convert('RGB')).astype(np.float32)
    paper = r04.crop((RECT[0], RECT[1], RECT[0] + RECT[2], RECT[1] + RECT[3])).resize((1672, 941), Image.BICUBIC).filter(ImageFilter.GaussianBlur(6))
    sv(Image.fromarray(np.clip(n02 * np.asarray(paper).astype(np.float32) / 255, 0, 255).astype(np.uint8)), 'n02p')
    data['city'] = list(RECT)
    (OUT / 'js/data.js').write_text('/* build/build.py 生成，别手改 */\nwindow.DATA = ' + json.dumps(data) + ';\n', encoding='utf-8')
    return data


def main():
    lines, shots, dur, report, have = timing()
    M, order = marks(shots, dur)
    if '--times' in sys.argv:
        for i, s in enumerate(shots):
            print(f'第 {i+1:02d} 句 {s["n0"]:7.2f}–{s["n1"]:7.2f}  ' + '  '.join(f'[{j}]{c["t0"]:.2f} {c["text"][:5]}' for j, c in enumerate(s['cues'])))
    (OUT / 'audio').mkdir(exist_ok=True)
    voice = [(q['s0'], q['s1']) for q in shots]
    rms, ver, audio, audio_v = 0, str(int(dur * 100)), None, None
    if '--no-audio' not in sys.argv:
        sys.path.insert(0, str(HERE)); import ambient
        rms = ambient.make(dur, M, voice, HERE / 'ambient.wav')
        base = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-t', str(dur), '-i', 'anullsrc=r=44100:cl=stereo']
        flt, mix, nv = [], '[0:a]', 0
        if have:
            for i in range(N):
                base += ['-i', str(HERE / 'voice' / f'n{i+1:02d}.wav')]
                flt.append(f'[{i+1}:a]aresample=44100,adelay={int(shots[i]["n0"]*1000)}:all=1[a{i}]'); mix += f'[a{i}]'
            nv = N
        v = ';'.join(flt + [f'{mix}amix=inputs={nv+1}:normalize=0:duration=first[v]'])
        enc = ['-c:a', 'libmp3lame', '-b:a', '128k']
        if have: subprocess.run(base + ['-filter_complex', v + ';[v]alimiter=limit=0.95[o]', '-map', '[o]'] + enc + [str(OUT / 'audio/voice.mp3')], check=True)
        subprocess.run(base + ['-i', str(HERE / 'ambient.wav'), '-filter_complex',
                               v + f';[{nv+1}:a]aresample=44100,pan=stereo|c0=c0|c1=c0[am];[v][am]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.95[o]',
                               '-map', '[o]'] + enc + [str(OUT / 'audio/mix.mp3')], check=True)
    if (OUT / 'audio/mix.mp3').exists(): audio = 'audio/mix.mp3?v=' + ver
    if have and (OUT / 'audio/voice.mp3').exists(): audio_v = 'audio/voice.mp3?v=' + ver
    tl = {'dur': dur, 'tail': TAIL, 'audio': audio, 'audioVoice': audio_v, 'provisional': not have, 'act1': shots[NP]['n0'], 'marks': M, 'shots': shots}
    (OUT / 'js/timeline.js').write_text('/* build/build.py 生成，别手改 */\nwindow.TIMELINE = ' + json.dumps(tl, ensure_ascii=False, indent=1) +
                                        ';\nif (/[?&]amb=0/.test(location.search) && window.TIMELINE.audioVoice) window.TIMELINE.audio = window.TIMELINE.audioVoice;\n', encoding='utf-8')
    if '--no-art' not in sys.argv: art()

    from fontTools import subset
    page = re.sub(r'<[^>]+>', '', (OUT / 'index.html').read_text(encoding='utf-8'))
    chars = ''.join(sorted(set(''.join(lines) + page + '播放暂停重播横屏退出进度 ,.?!，。？、：；“”「」《》/0123456789')))
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']
    f = subset.load_font(str(FONT), opt)
    ss = subset.Subsetter(opt); ss.populate(text=chars); ss.subset(f)
    (OUT / 'font').mkdir(exist_ok=True)
    subset.save_font(f, str(OUT / 'font/kai-subset.woff2'), opt)
    print('总长', dur, '秒 =', f'{int(dur)//60}:{int(dur)%60:02d}', '；序幕到', shots[NP - 1]['n1'], '；第一幕旁白从', shots[NP]['n0'], '；', '有录音' if have else '！录音还没到，时长是估的，没有声音')
    if '--times' in sys.argv: print('\n'.join(report))
    prev = 0.0
    for k in order + ['end']:
        tt = M.get(k, dur); print(f'  {k:6s} {tt:7.2f}  （上一个 {tt - prev:5.2f} 秒）'); prev = tt


if __name__ == '__main__':
    main()
