"""Recorta el logo chibi de PixieShop (comisión de PAUPAU) en capas para la intro animada.

Correr desde la raíz del repo:
  uv run --with pillow --with numpy --with scipy python design/intro/cut_layers.py

Cómo separa: las dos versiones del logo (transparente y con fondo) tienen el dibujo idéntico y
distinto fondo → lo que coincide es el dibujo. La chibi es lila/rosa con B≈255 o R≥G; las letras
son azules (G>R). "RECARGAS" se separa por la sombra oscura de "PixieShop" y "Pixie" de "Shop" en
la columna donde se tocan la "e" y la "S". No se toca la firma de la mejilla.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.signal import medfilt

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "assets"
OUT = ROOT / "Frontend/public/intro"
SCALE = 0.5  # 2803 px → ~1400 px de ancho total
SPLIT_X = 1468  # columna entre la "e" y la "S"
STARS = {"star-1": (630, 570, 820, 755), "star-2": (985, 580, 1230, 755)}

t = np.asarray(Image.open(SRC / "pixieshop-chibi.png").convert("RGBA")).astype(int)
f = np.asarray(Image.open(SRC / "pixieshop-chibi-fondo.png").convert("RGB")).astype(int)
H, W = f.shape[:2]
R, G, B = f[..., 0], f[..., 1], f[..., 2]
lum = f.mean(-1)
yy, xx = np.mgrid[0:H, 0:W]


def biggest(mask, min_size):
    lab, n = nd.label(mask)
    sizes = nd.sum(mask, lab, range(1, n + 1))
    return np.isin(lab, [i + 1 for i in range(n) if sizes[i] > min_size])


# 1. Dibujo = píxeles iguales en las dos versiones
same = (np.abs(t[..., :3] - f).sum(-1) < 24) & (t[..., 3] > 200)
fg = nd.binary_fill_holes(nd.binary_closing(same, iterations=3))
fg = biggest(nd.binary_opening(fg, iterations=2), 500_000)

# 2. Chibi: colores lilas/rosas, conectada a la cabeza
chibi = fg & ((B >= 253) | (R >= G - 2)) & (yy < 800) & (xx > 980) & (xx < 1800)
lab, _ = nd.label(nd.binary_opening(chibi, iterations=2))
chibi = lab == lab[300, 1400]
chibi = nd.binary_fill_holes(nd.binary_closing(chibi, iterations=4)) & fg
letters = nd.binary_opening(fg & ~chibi, iterations=2)

# 3. RECARGAS: debajo de la sombra oscura de PixieShop
cut = np.full(W, H)
for x in range(540, 2340):
    dark = 0
    for y in range(1060, 1400):
        if not letters[y, x]:
            cut[x] = y
            break
        if lum[y, x] < 80:
            dark += 1
        elif dark > 8 and lum[y, x] > 100 and lum[y : y + 5, x].min() > 95:
            cut[x] = y
            break
cut[540:2340] = medfilt(cut[540:2340].astype(float), 31).astype(int)
below = yy >= cut[None, :]
blue = (G > R - 2) | (lum < 90)


def clean(mask):
    mask = biggest(nd.binary_opening(mask & blue, iterations=3), 3000)
    return nd.binary_fill_holes(nd.binary_closing(mask, iterations=3))


rec = clean(letters & below)
word = clean(letters & ~rec)

layers = {
    "pixie": word & (xx < SPLIT_X),
    "shop": word & (xx >= SPLIT_X),
    "recargas": rec,
}
for name, (x0, y0, x1, y1) in STARS.items():
    box = (xx >= x0) & (xx < x1) & (yy >= y0) & (yy < y1)
    layers[name] = word & box


def export(name, mask, rgb, fade_bottom=0):
    alpha = nd.gaussian_filter(mask.astype(float), 0.8)
    ys, xs = np.where(mask)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    if fade_bottom:  # copia de la estrella: se funde abajo sobre la original
        ramp = np.clip((y1 - yy) / fade_bottom, 0, 1)
        alpha = alpha * ramp
    rgba = np.dstack([rgb, alpha * 255]).astype(np.uint8)[y0:y1, x0:x1]
    img = Image.fromarray(rgba, "RGBA")
    img = img.resize((round(img.width * SCALE), round(img.height * SCALE)), Image.LANCZOS)
    img.save(OUT / f"{name}.webp", quality=88, method=6)
    pct = lambda v, tot: round(v / tot * 100, 3)
    return {"x": pct(x0, W), "y": pct(y0, H), "w": pct(x1 - x0, W), "h": pct(y1 - y0, H)}


OUT.mkdir(parents=True, exist_ok=True)
(ROOT / "Frontend/src/intro").mkdir(exist_ok=True)
layout = {"ratio": round(W / H, 4)}
for name, mask in layers.items():
    layout[name] = export(name, mask, f, fade_bottom=40 if name.startswith("star") else 0)

# 4. Chibi estirada 90 px hacia abajo (queda escondida detrás de las letras: así no se ve
#    el corte cuando sube o sacude la cabeza)
rgb = f.copy()
ext = chibi.copy()
for x in np.where(chibi.any(0))[0]:
    yb = np.where(chibi[:, x])[0].max()
    if yb < H - 95 and word[yb + 1 : yb + 6, x].any():
        ext[yb + 1 : yb + 91, x] = True
        rgb[yb + 1 : yb + 91, x] = f[max(yb - 4, 0), x]
layout["chibi"] = export("chibi", ext, rgb)

(ROOT / "Frontend/src/intro/layout.json").write_text(json.dumps(layout, indent=2) + "\n")
print(json.dumps(layout))
