# 二维码海报：封面画 + 标题 + 二维码 + 说明。运行：~/luciacosmos/venv/bin/python build/qr.py
import io, os, segno
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'img')
URL = 'https://sandbox.luciacosmos.com/static/storybook/ep01-destiny/watch/index.html'
FONT = os.path.expanduser('~/.local/share/fonts/LXGWWenKai-Regular.ttf')
PAPER, INK, GOLD, SOFT = '#EDE2C8', '#1E2A45', '#A8782A', '#5E6072'
W = 1080
def f(n): return ImageFont.truetype(FONT, n)
def center(d, y, text, font, fill, sp=0):
    w = d.textlength(text, font=font) + sp * (len(text) - 1); x = (W - w) / 2
    if not sp: d.text((x, y), text, font=font, fill=fill); return
    for ch in text: d.text((x, y), ch, font=font, fill=fill); x += d.textlength(ch, font=font) + sp
cover = Image.open(os.path.join(OUT, 'cover.jpg')); ch = int(W * cover.height / cover.width); cover = cover.resize((W, ch), Image.LANCZOS)
buf = io.BytesIO(); segno.make(URL, error='m').save(buf, kind='png', scale=12, border=2, dark=INK, light='#FFFFFF'); qr = Image.open(buf).convert('RGB')
QS = 500; qr = qr.resize((QS, QS), Image.NEAREST)
H = ch + 1090
im = Image.new('RGB', (W, H), PAPER); im.paste(cover, (0, 0)); d = ImageDraw.Draw(im)
y = ch + 54
center(d, y, '占星世界观 · 第一集', f(40), GOLD, 6); y += 84
center(d, y, '命运真的可以被', f(76), INK); y += 100
center(d, y, '计算和预测吗？', f(76), INK); y += 128
d.line((W/2 - 60, y, W/2 + 60, y), fill=GOLD, width=3); y += 40
qx = (W - QS) // 2; d.rounded_rectangle((qx - 22, y - 22, qx + QS + 22, y + QS + 22), 18, fill='#FFFFFF', outline=GOLD, width=3); im.paste(qr, (qx, y)); y += QS + 56
center(d, y, '扫码观看 · 绘本动画 · 约 23 分钟', f(40), INK); y += 64
center(d, y, '请打开声音，把手机横过来看', f(34), SOFT)
im.save(os.path.join(OUT, 'qr-poster.png')); print(im.size)
# 只有二维码和两行字的小卡片（贴在别处用）
C = Image.new('RGB', (700, 860), PAPER); d = ImageDraw.Draw(C); W = 700
center(d, 36, '命运真的可以被计算和预测吗？', f(40), INK)
C.paste(qr, (100, 112)); center(d, 640, '占星世界观 · 第一集 · 绘本动画', f(32), GOLD); center(d, 700, '扫码观看，把手机横过来', f(32), INK); center(d, 760, '约 23 分钟 · 有旁白和字幕', f(28), SOFT)
C.save(os.path.join(OUT, 'qr-card.png'))
