#!/usr/bin/env python3
"""
Build responsive variants for monster art (public/images/monsters/*).

For every source image this writes into public/images/monsters/variants/:
  <key>-<w>w.webp   and   <key>-<w>w.avif (if Pillow has AVIF support)
for w in 96 / 240 / 480 (never upscaled: a narrower source gets its own width as the top step).
Animated GIFs use the first frame for these static variants, plus one small animated
loop <key>-anim.webp (max 240w) that only the expanded detail view requests.

Byte-identical sources (e.g. baal / baalclone / baalcrab / uberbaal) share one key so the
browser caches a single file. A manifest with key, intrinsic size and widths is written to
src/data/monsterImageVariants.json and read by src/utils/monsterImages.ts.

Usage (from repo root, needs Pillow >= 11 for AVIF):
  python scripts/image-assets/build_monster_variants.py
The output folder is rebuilt from scratch on each run, so the result is reproducible.
"""
import hashlib
import json
import os
import shutil
import sys

from PIL import Image, ImageSequence, features

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC_DIR = os.path.join(ROOT, 'public', 'images', 'monsters')
OUT_DIR = os.path.join(SRC_DIR, 'variants')
MANIFEST = os.path.join(ROOT, 'src', 'data', 'monsterImageVariants.json')

WIDTHS = (96, 240, 480)
ANIM_MAX_W = 240
ANIM_MAX_FRAMES = 48       # long loops are sampled down to this many frames (timing preserved)
WEBP_Q = 78
AVIF_Q = 55
ANIM_Q = 60
EXTS = ('.webp', '.png', '.gif', '.jpg', '.jpeg')


def pick_widths(w: int) -> list[int]:
    ws = [t for t in WIDTHS if t <= w]
    if w < WIDTHS[-1] and (not ws or w > ws[-1] * 1.1):
        ws.append(w)
    return ws


def flatten(frame: Image.Image) -> Image.Image:
    has_alpha = frame.mode in ('RGBA', 'LA', 'PA') or 'transparency' in frame.info
    return frame.convert('RGBA' if has_alpha else 'RGB')


def resize(img: Image.Image, w: int) -> Image.Image:
    if img.width == w:
        return img
    h = max(1, round(img.height * w / img.width))
    return img.resize((w, h), Image.LANCZOS)


def build_anim(src: Image.Image, out_path: str) -> None:
    frames, durations = [], []
    n = getattr(src, 'n_frames', 1)
    step = max(1, -(-n // ANIM_MAX_FRAMES))
    w = min(src.width, ANIM_MAX_W)
    for i, frame in enumerate(ImageSequence.Iterator(src)):
        d = frame.info.get('duration', 100) or 100
        if i % step:
            durations[-1] += d
            continue
        frames.append(resize(frame.convert('RGBA'), w))
        durations.append(d)
    frames[0].save(out_path, 'WEBP', save_all=True, append_images=frames[1:], duration=durations,
                   loop=0, quality=ANIM_Q, method=6)


def main() -> None:
    avif = features.check('avif')
    shutil.rmtree(OUT_DIR, ignore_errors=True)
    os.makedirs(OUT_DIR)
    files = sorted(f for f in os.listdir(SRC_DIR) if f.lower().endswith(EXTS) and os.path.isfile(os.path.join(SRC_DIR, f)))
    by_hash: dict[str, str] = {}
    manifest: dict[str, dict] = {}
    for f in files:
        name = os.path.splitext(f)[0]
        path = os.path.join(SRC_DIR, f)
        digest = hashlib.sha256(open(path, 'rb').read()).hexdigest()
        if digest in by_hash:
            manifest[name] = dict(manifest[by_hash[digest]])
            continue
        by_hash[digest] = name
        src = Image.open(path)
        animated = getattr(src, 'n_frames', 1) > 1
        src.seek(0)
        first = flatten(src.copy())
        widths = pick_widths(first.width)
        for w in widths:
            v = resize(first, w)
            v.save(os.path.join(OUT_DIR, f'{name}-{w}w.webp'), 'WEBP', quality=WEBP_Q, method=6)
            if avif:
                v.save(os.path.join(OUT_DIR, f'{name}-{w}w.avif'), 'AVIF', quality=AVIF_Q)
        if animated:
            build_anim(src, os.path.join(OUT_DIR, f'{name}-anim.webp'))
        manifest[name] = {'key': name, 'w': first.width, 'h': first.height, 'widths': widths,
                          'avif': avif, 'anim': animated}
    with open(MANIFEST, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=2, sort_keys=True)
        fh.write('\n')
    total = sum(os.path.getsize(os.path.join(OUT_DIR, x)) for x in os.listdir(OUT_DIR))
    print(f'{len(files)} sources, {len(by_hash)} unique, {len(os.listdir(OUT_DIR))} files, {total / 1024:.0f} KiB, avif={avif}')


if __name__ == '__main__':
    sys.exit(main())
