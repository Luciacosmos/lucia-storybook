"""图片读写与技术检查：完整解码、PNG 结构、尺寸、透明、哈希、原子写入、等比转换。"""
import hashlib, io, os, struct, tempfile, zlib
from pathlib import Path
from PIL import Image

PNG_SIG = b'\x89PNG\r\n\x1a\n'


def sha256(data):
    if isinstance(data, (str, Path)):
        data = Path(data).read_bytes()
    return hashlib.sha256(data).hexdigest()


def png_problems(data):
    """逐块走一遍 PNG：签名、每块长度和 CRC、最后一块必须是 IEND。截断的文件在这里就能查出来。"""
    out = []
    if data[:8] != PNG_SIG:
        return ['不是 PNG（文件头不对）']
    pos, last, seen_idat = 8, None, False
    while pos < len(data):
        if pos + 8 > len(data):
            out.append('文件被截断（块头不完整）'); break
        n, kind = struct.unpack('>I4s', data[pos:pos + 8])
        end = pos + 12 + n
        if end > len(data):
            out.append(f'文件被截断（{kind.decode("latin1")} 块不完整）'); break
        if zlib.crc32(data[pos + 4:pos + 8 + n]) & 0xffffffff != struct.unpack('>I', data[end - 4:end])[0]:
            out.append(f'{kind.decode("latin1")} 块校验码不对')
        seen_idat |= kind == b'IDAT'
        last, pos = kind, end
        if kind == b'IEND':
            break
    if last != b'IEND':
        out.append('没有 IEND 结尾（文件不完整）')
    elif pos != len(data):
        out.append(f'IEND 后面多出 {len(data) - pos} 字节')
    if not seen_idat:
        out.append('没有图像数据块')
    return out


def tech_check(data, expect=None, allow_alpha=False):
    """返回 {ok, problems, width, height, mode, sha256, bytes, nonopaque}。expect = (宽, 高)。"""
    r = {'ok': False, 'problems': [], 'bytes': len(data), 'sha256': sha256(data)}
    r['problems'] += png_problems(data)
    try:
        im = Image.open(io.BytesIO(data)); im.load()          # load() 才是真的整幅解码
    except Exception as e:
        r['problems'].append(f'解码失败：{str(e)[:120]}')
        return r
    r.update(width=im.width, height=im.height, mode=im.mode, format=im.format)
    if im.format != 'PNG':
        r['problems'].append(f'格式是 {im.format}，不是 PNG')
    if expect and (im.width, im.height) != tuple(expect):
        r['problems'].append(f'尺寸 {im.width}×{im.height}，应为 {expect[0]}×{expect[1]}')
    non = 0
    if im.mode in ('RGBA', 'LA', 'PA') or 'transparency' in im.info:
        a = im.convert('RGBA').getchannel('A')
        non = sum(a.histogram()[:255])
        if non and not allow_alpha:
            r['problems'].append(f'有 {non} 个透明或半透明像素（干净原画不该有）')
    r['nonopaque'] = non
    r['ok'] = not r['problems']
    return r


def atomic_write(dest, data, overwrite=False, verify=None):
    """先写同目录临时文件、落盘、（可选）验证，再原子改名。overwrite=False 时目标已存在就报错，绝不覆盖。"""
    dest = Path(dest); dest.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix='.' + dest.name + '.', suffix='.tmp', dir=dest.parent)
    try:
        with os.fdopen(fd, 'wb') as f:
            f.write(data); f.flush(); os.fsync(f.fileno())
        if Path(tmp).read_bytes() != data:
            raise IOError(f'写入后读回不一致：{dest}')
        if verify:
            verify(Path(tmp).read_bytes())
        if overwrite:
            os.replace(tmp, dest)
        else:
            os.link(tmp, dest)            # 目标已存在会抛 FileExistsError，不会盖掉
            os.unlink(tmp)
        os.chmod(dest, 0o664)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)
    return dest


def png_bytes(im):
    b = io.BytesIO(); im.save(b, 'PNG', optimize=False); return b.getvalue()


def fit_cover(im, size):
    """等比缩放到刚好盖满 size，再居中裁掉多出来的边。不拉伸。返回 (图, 说明)。"""
    w, h = size
    k = max(w / im.width, h / im.height)
    nw, nh = max(w, round(im.width * k)), max(h, round(im.height * k))
    big = im.resize((nw, nh), Image.LANCZOS) if (nw, nh) != im.size else im
    x, y = (nw - w) // 2, (nh - h) // 2
    info = {'from': [im.width, im.height], 'scale': round(k, 5), 'scaled': [nw, nh], 'cropped': [nw - w, nh - h],
            'stretch': round(abs((nw / im.width) / (nh / im.height) - 1), 5)}
    return big.crop((x, y, x + w, y + h)), info


def prepare_ref(path, max_side):
    """参考图送接口前缩小（省输入用量），原文件不动。返回 PNG 字节。"""
    im = Image.open(path).convert('RGB')
    k = max_side / max(im.size)
    if k < 1:
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    return png_bytes(im), list(im.size)


def find_same_hash(digest, dirs, skip=None):
    """在几个目录里找内容完全相同的 PNG。"""
    hits = []
    for d in dirs:
        d = Path(d)
        if not d.is_dir():
            continue
        for p in sorted(d.rglob('*.png')):
            if skip and p.resolve() == Path(skip).resolve():
                continue
            if sha256(p) == digest:
                hits.append(str(p))
    return hits
