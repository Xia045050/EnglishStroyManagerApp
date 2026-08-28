# 生成 tabBar 图标（纯标准库，81x81，带抗锯齿）
import zlib, struct, math, os

SIZE = 81
SS = 4  # 超采样倍数
N = SIZE * SS

def new_canvas():
    return [[0.0] * N for _ in range(N)]

def rect(c, x0, y0, x1, y1, r=0):
    # 支持圆角矩形
    for py in range(N):
        for px in range(N):
            x, y = px + 0.5, py + 0.5
            if r <= 0:
                if x0 <= x <= x1 and y0 <= y <= y1:
                    c[py][px] = 1.0
            else:
                cx = min(max(x, x0 + r), x1 - r)
                cy = min(max(y, y0 + r), y1 - r)
                if (x0 + r <= x <= x1 - r or y0 + r <= y <= y1 - r) or \
                   (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                    if x0 <= x <= x1 and y0 <= y <= y1:
                        if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                            c[py][px] = 1.0

def circle(c, cx, cy, rad):
    for py in range(N):
        for px in range(N):
            if (px + 0.5 - cx) ** 2 + (py + 0.5 - cy) ** 2 <= rad * rad:
                c[py][px] = 1.0

def ring(c, cx, cy, rad, thick):
    for py in range(N):
        for px in range(N):
            d = math.sqrt((px + 0.5 - cx) ** 2 + (py + 0.5 - cy) ** 2)
            if rad - thick / 2 <= d <= rad + thick / 2:
                c[py][px] = 1.0

def tri(c, p1, p2, p3):
    (x1, y1), (x2, y2), (x3, y3) = p1, p2, p3
    def sign(ax, ay, bx, by, px, py):
        return (px - bx) * (ay - by) - (ax - bx) * (py - by)
    for py in range(N):
        for px in range(N):
            x, y = px + 0.5, py + 0.5
            d1 = sign(x, y, x1, y1, x2, y2)
            d2 = sign(x, y, x2, y2, x3, y3)
            d3 = sign(x, y, x3, y3, x1, y1)
            neg = (d1 < 0) or (d2 < 0) or (d3 < 0)
            pos = (d1 > 0) or (d2 > 0) or (d3 > 0)
            if not (neg and pos):
                c[py][px] = 1.0

def subtract(c, mask):
    for py in range(N):
        for px in range(N):
            if mask[py][px]:
                c[py][px] = 0.0

def union(c, mask):
    for py in range(N):
        for px in range(N):
            if mask[py][px]:
                c[py][px] = 1.0

# ---------- 各图标形状 ----------
def icon_home():
    c = new_canvas()
    roof = new_canvas(); tri(roof, (162, 20), (24, 160), (300, 160))
    body = new_canvas(); rect(body, 60, 150, 264, 290, r=24)
    door = new_canvas(); rect(door, 128, 200, 196, 290, r=20)
    subtract(body, door)
    union(c, roof); union(c, body)
    return c

def icon_video():
    c = new_canvas()
    rect(c, 20, 60, 304, 264, r=52)
    hole = new_canvas()
    # 播放三角（挖空）
    tri(hole, (128, 100), (128, 224), (240, 162))
    subtract(c, hole)
    return c

def icon_listen():
    c = new_canvas()
    band = new_canvas(); ring(band, 162, 160, 110, 44)
    half = new_canvas(); rect(half, 0, 0, 324, 158)
    top_band = new_canvas(); union(top_band, band); subtract(top_band, half)
    union(c, top_band)
    cup1 = new_canvas(); rect(cup1, 24, 140, 92, 250, r=30)
    cup2 = new_canvas(); rect(cup2, 232, 140, 300, 250, r=30)
    union(c, cup1); union(c, cup2)
    return c

def icon_book():
    c = new_canvas()
    left = new_canvas(); rect(left, 30, 60, 152, 264, r=20)
    right = new_canvas(); rect(right, 172, 60, 294, 264, r=20)
    spine = new_canvas(); rect(spine, 150, 48, 174, 276, r=12)
    l1 = new_canvas(); rect(l1, 58, 110, 124, 126, r=8)
    l2 = new_canvas(); rect(l2, 58, 150, 124, 166, r=8)
    l3 = new_canvas(); rect(l3, 200, 110, 266, 126, r=8)
    l4 = new_canvas(); rect(l4, 200, 150, 266, 166, r=8)
    subtract(left, l1); subtract(left, l2)
    subtract(right, l3); subtract(right, l4)
    union(c, left); union(c, right); union(c, spine)
    return c

def icon_me():
    c = new_canvas()
    head = new_canvas(); circle(head, 162, 110, 62)
    body = new_canvas()
    # 半圆肩膀
    circle(body, 162, 280, 100)
    cut = new_canvas(); rect(cut, 0, 280, 324, 324)
    subtract(body, cut)
    union(c, head); union(c, body)
    return c

def downscale(c):
    out = []
    for y in range(SIZE):
        row = []
        for x in range(SIZE):
            s = 0.0
            for dy in range(SS):
                for dx in range(SS):
                    s += c[y * SS + dy][x * SS + dx]
            row.append(s / (SS * SS))
        out.append(row)
    return out

def write_png(path, alpha_grid, rgb):
    w = h = SIZE
    raw = b''
    for y in range(h):
        raw += b'\x00'
        for x in range(w):
            a = int(round(max(0.0, min(1.0, alpha_grid[y][x])) * 255))
            raw += bytes([rgb[0], rgb[1], rgb[2], a])
    def chunk(tag, data):
        c = struct.pack('>I', len(data)) + tag + data
        c += struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
        return c
    ihdr = struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)
    png = b'\x89PNG\r\n\x1a\n'
    png += chunk(b'IHDR', ihdr)
    png += chunk(b'IDAT', zlib.compress(raw, 9))
    png += chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(png)

ICONS = {
    'home': icon_home,
    'video': icon_video,
    'listen': icon_listen,
    'book': icon_book,
    'me': icon_me,
}

INACTIVE = (184, 169, 158)   # #B8A99E
ACTIVE = (255, 112, 67)      # #FF7043

outdir = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tab')
os.makedirs(outdir, exist_ok=True)

for name, fn in ICONS.items():
    small = downscale(fn())
    write_png(os.path.join(outdir, name + '.png'), small, INACTIVE)
    write_png(os.path.join(outdir, name + '-active.png'), small, ACTIVE)
    print('ok', name)
