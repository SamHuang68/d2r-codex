#!/usr/bin/env python3
"""
怪物與任務縮圖的單色版畫：把來源、底色、大小都不同的圖裁到主體，統一印成炭火單色。
輸出 public/images/monsters/prints/<key>.webp（360px）與 <key>-s.webp（96px），正方形。

用法（在專案根目錄，需要 Pillow 與 numpy）：python scripts/image-assets/build_monster_prints.py [key…]
沒有合適原圖的種族用 scripts/scene-art/emblems.mjs 的徽記，不在這裡處理。
"""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'public', 'images', 'monsters')
OUT = os.path.join(SRC, 'prints')

# key: (檔名, 裁切框（左, 上, 邊長；皆為原圖寬的比例，None＝自動找黑底上的主體）, 底色處理, 伽瑪)
# 後面可再列要抹掉的註記文字（左, 上, 寬, 高；同為寬的比例）
# 底色處理：dark＝原本就是暗底；light＝淺底，從邊緣往內抹成暗底；paper＝舊紙底，加強對比
SPEC = {
    'andariel': ('andariel.webp', (0.20, 0.02, 0.62), 'dark', 0.80),
    'baal': ('baal.webp', (0.06, 0.06, 0.70), 'dark', 0.78),
    'duriel': ('duriel.webp', (0.18, 0.06, 0.62), 'dark', 0.62),
    'mephisto': ('mephisto.webp', (0.16, 0.0, 0.56), 'dark', 0.80),
    'diablo': ('diablo.webp', (0.26, 0.02, 0.60), 'light', 0.72),
    'lilith': ('lilith.webp', (0.12, 0.14, 0.76), 'dark', 0.62),
    'izual': ('izual.webp', (0.16, 0.06, 0.78), 'paper', 1.0),
    'hephasto': ('hephasto.webp', (0.10, 0.06, 0.74), 'paper', 1.0),
    'bloodraven': ('bloodraven.webp', (0.10, 0.02, 0.80), 'dark', 0.85),
    'countess': ('countess.webp', (0.18, 0.02, 0.64), 'dark', 0.70),
    'summoner': ('summoner.webp', (0.14, 0.02, 0.80), 'dark', 0.80),
    'griswold': ('griswold.webp', (0.18, 0.0, 0.64), 'dark', 0.75),
    'nihlathakboss': ('nihlathakboss.webp', (0.12, 0.0, 0.76), 'dark', 0.90),
    'fallen': ('fallen.webp', (0.16, 0.22, 0.84), 'dark', 0.62),
    'goatman': ('goatman.webp', (0.06, 0.06, 0.70), 'dark', 0.80),
    'blunderbore': ('blunderbore.webp', (0.16, 0.0, 0.70), 'dark', 0.80),
    'bovine': ('bovine.webp', (0.48, 0.03, 0.50), 'dark', 0.85),
    'minion': ('minion.webp', (0.10, 0.10, 0.46), 'light', 0.75,
               (0.245, 0.196, 0.205, 0.043), (0.385, 0.224, 0.025, 0.024), (0.470, 0.213, 0.5, 0.047), (0.473, 0.247, 0.5, 0.032), (0.492, 0.290, 0.5, 0.045), (0.562, 0.0, 0.44, 0.75)),
    'willowisp': ('willowisp.gif', (0.10, 0.05, 0.80), 'dark', 1.0),
    'corruptrogue': ('corruptrogue.png', (0.33, 0.02, 0.36), 'dark', 0.70),
    'radament': ('radament.png', None, 'dark', 0.75),
    'smith': ('smith.gif', None, 'dark', 0.75),
    'colossal1': ('colossal1.gif', None, 'dark', 0.80),
    'colossal2': ('colossal2.png', None, 'dark', 0.80),
    'colossal3': ('colossal3.gif', None, 'dark', 0.70),
    'clawviper': ('clawviper.gif', None, 'dark', 0.70),
    'councilmember': ('councilmember.gif', None, 'dark', 0.62),
    'megademon': ('megademon.gif', None, 'dark', 0.55),
    'sandleaper': ('sandleaper.gif', None, 'dark', 0.70),
    'sandmaggot': ('sandmaggot.gif', None, 'dark', 0.75),
    'scarab': ('scarab.gif', None, 'dark', 0.50),
    'vampire': ('vampire.gif', None, 'dark', 0.55),
    'vulturedemon': ('vulturedemon.gif', None, 'dark', 0.60),
}

STOPS = np.array([0.0, 0.30, 0.68, 1.0])
INKS = np.array([[17, 12, 9], [74, 29, 11], [190, 82, 26], [244, 176, 98]], float)


def lum(img: Image.Image) -> np.ndarray:
    a = np.asarray(img.convert('RGBA'), float)
    return (a[..., :3] @ np.array([.3, .59, .11])) * a[..., 3] / 255 / 255


def subject_box(v: np.ndarray) -> tuple[int, int, int]:
    """黑底小圖：找出主體外框，取以上半身為主的正方形。"""
    m = v > 0.07
    ys, xs = np.where(m.sum(1) > 2)[0], np.where(m.sum(0) > 2)[0]
    t, b, l, r = ys[0], ys[-1] + 1, xs[0], xs[-1] + 1
    side = int(max((r - l) * 1.06, (b - t) * 0.80))
    cx = int((np.where(m)[1]).mean())
    return cx - side // 2, t - int(side * 0.05), side


def flood_light(v: np.ndarray, erase: list) -> np.ndarray:
    """淺底：從四邊往內找連通的亮底，回傳 0（底）～1（主體）的柔邊遮罩。erase：原圖上的註記文字，直接當成底。"""
    h, w = v.shape
    small = Image.fromarray((np.clip(v, 0, 1) * 255).astype('uint8')).resize((600, round(600 * h / w)), Image.LANCZOS)
    a = np.asarray(small, float) / 255
    sh, sw = a.shape
    bright = a > np.median(np.r_[a[0], a[-1], a[:, 0], a[:, -1]]) - 0.13
    for x, y, bw, bh in erase:
        bright[int(y * sw):int((y + bh) * sw), int(x * sw):int((x + bw) * sw)] = True
    seen = np.zeros_like(bright)
    seen[0], seen[-1], seen[:, 0], seen[:, -1] = bright[0], bright[-1], bright[:, 0], bright[:, -1]
    while True:                                                     # 逐層往內擴張，直到不再增加
        g = seen.copy()
        g[1:] |= seen[:-1]; g[:-1] |= seen[1:]; g[:, 1:] |= seen[:, :-1]; g[:, :-1] |= seen[:, 1:]
        g &= bright
        if (g == seen).all():
            break
        seen = g
    keep = Image.fromarray(np.where(seen, 0, 255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    return np.asarray(keep.resize((w, h), Image.BICUBIC), float) / 255


def build(key: str) -> int:
    name, box, ground, gamma, *erase = SPEC[key]
    img = Image.open(os.path.join(SRC, name))
    img.seek(0)
    img = img.convert('RGBA')
    v = lum(img)
    h, w = v.shape
    if ground == 'light':
        v = np.clip(v, 0, 1) ** 0.8 * flood_light(v, erase)
    x, y, s = subject_box(v) if box is None else (int(box[0] * w), int(box[1] * w), int(box[2] * w))
    if box is not None:                                             # 裁切框不得超出圖面
        s = min(s, h, w)
        x, y = max(0, min(x, w - s)), max(0, min(y, h - s))
    pad = s
    v = np.pad(v, pad, mode='constant' if ground != 'paper' else 'edge')[y + pad:y + pad + s, x + pad:x + pad + s]
    lo, hi = np.percentile(v, 3 if ground != 'light' else 1), np.percentile(v, 99.2)
    if ground == 'paper':
        lo, hi = np.percentile(v, 4), np.percentile(v, 97)
    t = np.clip((v - lo) / max(hi - lo, 1e-3), 0, 1) ** gamma
    if ground == 'paper':
        t = t * t * (3 - 2 * t) * 0.85
    big = Image.fromarray((t * 255).astype('uint8'), 'L').resize((720, 720), Image.LANCZOS)
    if s < 300:  # 點陣小圖放大後先抹掉方格再銳化
        big = big.filter(ImageFilter.GaussianBlur(720 / s * 0.55)).filter(ImageFilter.UnsharpMask(720 / s * 1.2, 120, 0))
    t = np.asarray(big, float) / 255
    yy, xx = np.mgrid[-1:1:720j, -1:1:720j]
    t = t * np.clip(1.18 - 0.42 * (xx ** 2 + yy ** 2), 0, 1)          # 邊角壓暗
    rng = np.random.default_rng(7)
    grain = np.asarray(Image.fromarray(rng.integers(0, 255, (360, 360), 'uint8')).resize((720, 720), Image.BICUBIC), float) / 255 - .5
    t = np.clip(t + grain * 0.07 * (0.3 + t), 0, 1)
    rgb = np.dstack([np.interp(t, STOPS, INKS[:, c]) for c in range(3)]).astype('uint8')
    im = Image.fromarray(rgb)
    total = 0
    for size, tail, q in ((360, '', 74), (96, '-s', 80)):
        p = os.path.join(OUT, f'{key}{tail}.webp')
        r = im.resize((size, size), Image.LANCZOS)
        r.save(p, 'WEBP', quality=q, method=6)
        total += os.path.getsize(p)
    return total


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    keys = sys.argv[1:] or list(SPEC)
    print(f'{len(keys)} 張，共 {sum(build(k) for k in keys) / 1024:.0f} KB')
