import sys
from PIL import Image, ImageDraw
src, out, view = sys.argv[1:4]
im = Image.open(src).convert("RGBA")
W, H = im.size
px = im.load()
# 1) quitar el fondo retenido entre pelo, brazo y tentáculo (flood por color parecido)
from collections import deque
def close(a, b, tol=22):
    return all(abs(a[i] - b[i]) <= tol for i in range(3))
seen = set()
for seed in [(620, 500), (600, 560), (640, 420)]:
    ref = px[seed]
    q = deque([seed])
    while q:
        x, y = q.popleft()
        if (x, y) in seen or not (0 <= x < W and 0 <= y < H):
            continue
        seen.add((x, y))
        p = px[x, y]
        if p[3] == 0 or not close(p, ref):
            continue
        px[x, y] = (0, 0, 0, 0)
        q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
# 2) borrar todo lo de abajo de la cintura y los tentáculos que asoman
mask = Image.new("L", (W, H), 0)
d = ImageDraw.Draw(mask)
d.polygon([(0, 445), (330, 445), (330, H), (0, H)], fill=255)
d.polygon([(330, 458), (385, 458), (385, H), (330, H)], fill=255)
d.polygon([(552, 452), (W, 452), (W, H), (552, H)], fill=255)
d.polygon([(690, 372), (W, 372), (W, 460), (690, 460)], fill=255)
clear = Image.new("RGBA", (W, H), (0, 0, 0, 0))
im = Image.composite(clear, im, mask)
im = im.crop((0, 0, W, 515))
im.save(out)
bg = Image.new("RGBA", im.size, (255, 0, 255, 255))
bg.alpha_composite(im)
bg.convert("RGB").resize((450, 258)).save(view)
