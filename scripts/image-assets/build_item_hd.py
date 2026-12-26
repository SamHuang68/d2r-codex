"""由本機遊戲的 HD 物品圖產生網站用的透明圖，顏色照遊戲本身的換色公式計算，不做近似。

輸出 public/images/items-hd/<分類>/<同名>.webp：檔名與 public/images/items/<分類>/ 的舊圖相同，前端由
src/components/common/useItemArt.ts 依路徑對上；舊圖原封不動，載入失敗時退回。
舊圖庫沒有、或舊圖畫的是別件物品的項目（NEW），寫成 public/images/items/<分類>/<名稱>.webp，
再跑 node scripts/image-assets/build_catalog_image_map.mjs 對上。

資料來源（全部取自同一版遊戲，先用 casc_extract 的 ex.exe 唯讀抽取）：
  圖      hd/global/ui/items/**.sprite（SpA1；0x08 寬、0x0C 高、0x28 起為未預乘 RGBA）。每格 98 px，照原尺寸輸出，不放大。
  哪張圖  hd/items/items.json（底材代碼）、uniques.json、sets.json（英文名；一般／擴充／精英可不同圖）
  色碼    uniqueitems.txt／setitems.txt 的 invtransform；底材的 InvTrans 決定作用範圍，0（戒指、護身符等）不換色
  參數    global/ui/layouts/globaldatahd.json 的 SpriteColoringHelper：colorRange（依 InvTrans）、colorTransform（21 個色碼），
          以及個別圖的 colorRangeOverride、colorTransformOverride（例如蜘蛛之網的 sash_l＋blac）
  公式    hd/shaders/ps_ui_p.bin 的 HSV 分支：RGB→HSV；色相、飽和度、明度都在範圍內的像素做
          H+=h、S*=1+s、V*=1+v，轉線性光後乘染色 lerp(1, tint.rgb, tint.a)，再轉回 sRGB。範圍外的像素不動。

戒指、護身符、珠寶、咒符在遊戲裡同一件會隨機出現幾種外形，沿用舊圖原本選的外形（見 variant）。

用法（需要 Pillow、numpy）：
  python scripts/image-assets/build_item_hd.py <抽取根目錄/data_data> <excel 資料夾> <專案根目錄> [--write] [--report 報告.json]
  不加 --write 只比對。--report 寫出每張圖的來源、色碼、尺寸與舊圖的相似度。
"""
import argparse, collections, io, json, os, re, struct
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('data'); ap.add_argument('excel'); ap.add_argument('repo')
ap.add_argument('--write', action='store_true'); ap.add_argument('--report')
args = ap.parse_args()
UI = os.path.join(args.data, 'hd/global/ui/items')
PUB = os.path.join(args.repo, 'public/images/items')
OUT = os.path.join(args.repo, 'public/images/items-hd')

load = lambda p: json.load(open(p, encoding='utf-8-sig'))
game = lambda n: load(os.path.join(args.repo, 'src/data/game', n + '.json'))
norm = lambda s: re.sub(r'[^a-z0-9]', '', (s or '').lower())


def tsv(name):
    rows = open(os.path.join(args.excel, name + '.txt'), encoding='utf8').read().replace('\r', '').split('\n')
    head = rows[0].split('\t')
    return [dict(zip(head, r.split('\t'))) for r in rows[1:] if r.strip()]


# ── 圖與換色 ────────────────────────────────────────────────
SPRITE = {}
for d, _, fs in os.walk(UI):
    for f in fs:
        if f.endswith('.sprite') and '.lowend.' not in f:
            rel = os.path.relpath(os.path.join(d, f), UI).replace('\\', '/')[:-7]
            SPRITE[rel.split('/', 1)[1]] = rel  # items.json 的 asset 少了 armor／weapon／misc 這一層


def sprite(rel):
    b = open(os.path.join(UI, rel + '.sprite'), 'rb').read()
    w, h, frames = struct.unpack_from('<I', b, 8)[0], struct.unpack_from('<I', b, 12)[0], struct.unpack_from('<I', b, 20)[0]
    if b[:4] != b'SpA1' or struct.unpack_from('<H', b, 4)[0] != 31 or frames != 1 or len(b) < 0x28 + w * h * 4:
        raise ValueError('不支援的 sprite：' + rel)
    return np.frombuffer(b, np.uint8, w * h * 4, 0x28).reshape(h, w, 4)


def coloring():
    t = re.sub(r'//[^\n]*', '', open(os.path.join(args.data, 'global/ui/layouts/globaldatahd.json'), encoding='utf-8-sig').read())
    t = t.replace('"$EmptyColorRange"', '{"hue":[0,0],"saturation":[0,0],"value":[0,0]}')  # _profilehd.json 的定義
    t = re.sub(r',(\s*[\]}])', r'\1', t)
    f = next(c for c in json.loads(t)['children'] if c['type'] == 'SpriteColoringHelper')['fields']
    rel = lambda p: p.split('/items/', 1)[1]
    return (f['colorRange'], {c['comment'].split()[-1]: c for c in f['colorTransform']},
            {rel(p): r for p, r in f['colorRangeOverride']}, {(rel(p), c): x for p, c, x in f['colorTransformOverride']})


RANGE, TRANSFORM, RANGE_BY_SPRITE, TRANSFORM_BY_SPRITE = coloring()
to_linear = lambda c: np.where(c < .04045, c / 12.92, (np.abs(c + .055) / 1.055) ** 2.4)
to_srgb = lambda c: np.where(c < .0031308, c * 12.92, 1.055 * np.abs(c) ** (1 / 2.4) - .055)


def recolor(img, rel, color, cls):
    rng = RANGE_BY_SPRITE.get(rel) or RANGE[int(cls)]
    tr = TRANSFORM_BY_SPRITE.get((rel, color)) or TRANSFORM[color]
    c = img[..., :3] / 255
    v, d = c.max(-1), c.max(-1) - c.min(-1)
    with np.errstate(all='ignore'):
        s = np.where(d > 0, d / v, 0)
        r, g, b = np.moveaxis(((v[..., None] - c) / 6 + d[..., None] / 2) / d[..., None], -1, 0)
        h = np.where(c[..., 0] == v, b - g, np.where(c[..., 1] == v, 1 / 3 + r - b, 2 / 3 + g - r))
    h = np.where(d > 0, h, 0) % 1

    def near(x, k):
        z = np.abs(x - rng[k][0])
        return np.minimum(z, np.abs(1 - z)) < rng[k][1]

    hit = near(h, 'hue') & near(s, 'saturation') & near(v, 'value')
    dh, ds, dv, _ = tr['hsvTransform']
    h, s, v = (h + dh) % 1, s * (1 + ds), v * (1 + dv)
    i = np.floor(h * 6); f = h * 6 - i
    p, q, t = v * (1 - s), v * (1 - s * f), v * (1 - s * (1 - f))
    out = np.select([(i % 6 == k)[..., None] for k in range(6)],  # 浮點誤差會讓 h 剛好等於 1
                    [np.stack(x, -1) for x in ((v, t, p), (q, v, p), (p, v, t), (p, q, v), (t, p, v), (v, p, q))])
    out = np.where((s != 0)[..., None], out, v[..., None])
    tint = np.array(tr['tintTransform'], float)
    lin = to_linear(out)
    lin = lin + tint[3] * (lin * to_linear(tint[:3]) - lin)
    rgb = np.where(hit[..., None], np.rint(np.clip(to_srgb(lin), 0, 1) * 255), img[..., :3])
    return np.dstack([rgb, img[..., 3]]).astype(np.uint8)


# ── 物品 → 圖 ───────────────────────────────────────────────
flat = lambda n: {norm(k): v for e in load(os.path.join(args.data, 'hd/items', n + '.json')) for k, v in e.items()}
ASSET = {k: v['asset'] for e in load(os.path.join(args.data, 'hd/items/items.json')) for k, v in e.items()}
NAMED = {'unique': flat('uniques'), 'set': flat('sets')}
BASE = {r['code']: r for n in ('armor', 'weapons', 'misc') for r in tsv(n) if r.get('code')}
BASES = {b['code']: b for b in game('bases')}
ROWS = {k: {int(r['*ID']): r for r in tsv(t) if r.get('*ID', '').isdigit()} for k, t in (('unique', 'uniqueitems'), ('set', 'setitems'))}
ITEMS = {'unique': {u['id']: u for u in game('uniques')}, 'set': {u['id']: u for u in game('setItems')}}
Art = collections.namedtuple('Art', 'sprite color cls')
base_art = lambda code: Art(SPRITE[ASSET[code]], '', '')


def item_art(kind, item):
    row = ROWS[kind][item['gameId']]
    code = row.get('code') or row['item']
    b = BASES.get(code, {})
    tier = next((t for t, f in (('ultra', 'ultracode'), ('uber', 'ubercode')) if code == b.get(f) and code != b.get('normcode')), 'normal')
    named = NAMED[kind].get(norm(row['index']))
    asset = named[tier].replace('../misc/', '') if named else ASSET[code]
    cls = BASE[code].get('InvTrans') or '0'
    color = row.get('invtransform') if cls != '0' else ''
    return Art(SPRITE[asset], color or '', cls if color else '')


BY_NAME = {}
for kind, folder in (('unique', 'uniques'), ('set', 'sets')):
    for it in ITEMS[kind].values():
        for n in (it['nameEn'], it.get('nameEnUS'), ROWS[kind][it['gameId']]['index']):
            BY_NAME.setdefault((folder, norm(n)), item_art(kind, it))
for b in BASES.values():
    for n in (b['nameEn'], b.get('nameEnUS')):
        BY_NAME.setdefault(('bases', norm(n)), base_art(b['code']))

# 檔名不是遊戲英文名的舊圖
ALIAS = {
    'uniques/battlebranch': 'uniques/thebattlebranch', 'uniques/chieftain': 'uniques/thechieftain',
    'uniques/infernalcranium': 'sets/infernalcranium', 'uniques/krintizskewer': 'uniques/skewerofkrintiz',
    'uniques/ravensclaw': 'uniques/ravenclaw', 'uniques/sparklingmail': 'uniques/sparkingmail',
    'uniques/theironiangbong': 'uniques/theironjangbong', 'uniques/warbonet': 'uniques/warbonnet',
    'sets/aldurs_stoney_gaze': 'sets/aldursstonygaze', 'sets/infernal_buckle': 'sets/infernalsign',
    'bases/ialals_mane': 'uniques/jalalsmane',
}
# 道具：檔名 → 遊戲底材代碼
PROPS = {'antidote': 'yps', 'thawing': 'wms', 'stamina': 'vps', 'rejuvenation': 'rvs', 'full_rejuvenation': 'rvl', 'super_healing': 'hp5',
         'super_mana': 'mp5', 'baal_eye': 'bey', 'diablo_horn': 'dhn', 'mephisto_brain': 'mbr', 'uber_key': 'pk1', 'token_of_absolution': 'toa',
         'horadric_cube': 'box', 'essence_suffering': 'tes', 'essence_hatred': 'ceh', 'essence_terror': 'bet', 'essence_destruction': 'fed'}
# 同一種物品的隨機外形（遊戲每件隨機抽一種）：沿用舊圖畫的那一種，逐張目視核對過；沒列的飾品舊圖都是 ring2／amulet1
RING, AMULET, JEWEL = 'misc/ring/ring', 'misc/amulet/amulet', 'misc/gem/perfect_diamond'
RING_FILE = {'ring1': 4, 'ring11': 4, 'ring2': 5, 'ring3': 1, 'ring4': 2, 'ring5': 3}
JEWEL_FILE = {'jewels/cold': 2, 'jewels/fire': 5, 'jewels/lightning': 6, 'jewels/poison': 4, 'uniques/rainbowfacet': 6}


def variant(key, art):
    name = key.split('/')[1]
    if key == 'charms/gheeds': return art._replace(sprite='misc/charm/charm_large3')
    if art.sprite == RING: return art._replace(sprite=f'{RING}{RING_FILE.get(name, 2)}')
    if art.sprite == AMULET: return art._replace(sprite=f"{AMULET}{name[3] if re.fullmatch('amu[123]', name) else 1}")
    if key in JEWEL_FILE: return art._replace(sprite=f'{JEWEL}{JEWEL_FILE[key]}')
    return art


LOOSE = [(r'(uniques|sets|bases)/ring\d+$', RING), (r'(uniques|sets|bases)/amu\d$', AMULET),
         (r'jewels/', JEWEL), (r'charms/(gheeds|grand_charm)$', 'misc/charm/charm_large')]
# 舊圖庫沒有的圖：底材代碼 → 檔名用英文名；暗金同理
NEW_UNIQUES = ['khalimflail_127', 'superkhalimflail_128', 'unique_warlock_helm_419']
NEW_PROPS = {'town_portal_book': 'tbk', 'town_portal_scroll': 'tsc', 'standard_of_heroes': 'std'}


def shape(im):
    """裁到主體、縮成 32×32 的明暗圖，用來比對輪廓（不看顏色）。"""
    a = np.asarray(im.convert('RGBA'), float)
    y = (a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11) * a[..., 3] / 255
    m = y > 14
    if m.sum() < 20: return None
    r, c = np.where(m.any(1))[0], np.where(m.any(0))[0]
    crop = Image.fromarray(y[r[0]:r[-1] + 1, c[0]:c[-1] + 1].clip(0, 255).astype(np.uint8)).resize((32, 32), Image.BOX)
    v = np.sqrt(np.asarray(crop, float)); v -= v.mean()
    return v / (np.linalg.norm(v) + 1e-6)


def similar(old, art):
    a, b = shape(old), shape(Image.fromarray(render(art)))
    return 0.0 if a is None or b is None else float((a * b).sum())


CACHE = {}


def render(art):
    if art not in CACHE:
        img = sprite(art.sprite)
        CACHE[art] = recolor(img, art.sprite, art.color, art.cls) if art.color else img
    return CACHE[art]


def resolve(key):
    folder, name = key.split('/')
    if key in ALIAS: folder, name = ALIAS[key].split('/')
    if folder == 'runes': return Art(RUNES[name], '', '') if name in RUNES else None
    if folder == 'props': return base_art(PROPS[name]) if name in PROPS else base_art(BASE_CODE[norm(name)]) if norm(name) in BASE_CODE else None
    if key == 'charms/anni': return BY_NAME['uniques', 'annihilus']
    if key == 'charms/torch': return BY_NAME['uniques', 'hellfiretorch']
    for pat, s in LOOSE:
        if re.match(pat, key): return Art(s, '', '')
    if folder == 'charms': return base_art({'small_charm': 'cm1', 'large_charm': 'cm2'}[name])
    n = norm(name)
    if folder == 'bases' and n in FILE_BASE: return base_art(FILE_BASE[n])
    return BY_NAME.get((folder, n)) or BY_NAME.get(('uniques', n)) or BY_NAME.get(('bases', n))


RUNES = {f'r{i:02d}': SPRITE[ASSET[f'r{i:02d}']] for i in range(1, 34)}
BASE_CODE = {}
for b in BASES.values(): BASE_CODE.setdefault(norm(b['nameEn']), b['code'])
# 底材舊圖的簡稱（與 build_catalog_image_map.mjs 的 BASE_ALIAS 相同），以及與別的底材撞名的檔案
FILE_BASE = {'quilted': 'qui', 'leather': 'lea', 'hardleather': 'hla', 'fullplate': 'ful', 'leatherboots': 'lbt', 'lightplateboots': 'tbt',
             'plateboots': 'hbt', 'girdle': 'hbl', 'assaulthelm': 'ba4', 'demonhead': 'ne5', 'dragonstone': 'ob5'}


def main():
    report, todo = [], []
    for folder in ('uniques', 'sets', 'bases', 'charms', 'jewels', 'props', 'runes'):
        for f in sorted(os.listdir(os.path.join(PUB, folder))):
            name, ext = os.path.splitext(f)
            key = f'{folder}/{name}'
            if key == 'props/essences' or (folder == 'runes' and (ext != '.webp' or name.endswith('-s'))): continue
            if f in NEW_FILES.get(folder, ()): continue
            art = resolve(key)
            if art is None:
                report.append({'file': f'{folder}/{f}', 'status': '找不到對應'}); continue
            old = Image.open(os.path.join(PUB, folder, f))
            art = variant(key, art)
            todo.append((os.path.join(OUT, folder, name + '.webp'), render(art)))
            h, w = render(art).shape[:2]
            report.append({'file': f'{folder}/{f}', 'status': 'HD', 'sprite': art.sprite, 'color': art.color, 'class': art.cls,
                           'old': list(old.size), 'hd': [w, h], 'similar': round(similar(old, art), 3)})
    # 通用精華圖：四種精華排成 2×2
    parts = [render(base_art(PROPS['essence_' + k])) for k in ('suffering', 'hatred', 'terror', 'destruction')]
    todo.append((os.path.join(OUT, 'props', 'essences.webp'), np.vstack([np.hstack(parts[:2]), np.hstack(parts[2:])])))
    report.append({'file': 'props/essences.png', 'status': 'HD', 'sprite': '四種精華合圖', 'color': '', 'class': '', 'hd': [196, 196]})
    for folder, files in NEW_FILES.items():
        for f, art in files.items():
            todo.append((os.path.join(PUB, folder, f), render(art)))
            h, w = render(art).shape[:2]
            report.append({'file': f'{folder}/{f}', 'status': '新增', 'sprite': art.sprite, 'color': art.color, 'class': art.cls, 'hd': [w, h]})
    # 相同的圖只編碼一次；編碼時 Pillow 會放開 GIL，用執行緒即可平行
    groups = collections.defaultdict(list)
    for path, img in todo: groups[img.shape, img.tobytes()].append((path, img))

    def save(group):
        buf = io.BytesIO()
        Image.fromarray(group[0][1]).save(buf, 'WEBP', lossless=True, quality=80, method=4)  # 無損：暗色皮革與細線不受色度壓縮影響
        for path, _ in group:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            open(path, 'wb').write(buf.getvalue())
        return len(buf.getvalue()) * len(group)

    total = 0
    if args.write:
        with ThreadPoolExecutor(max(1, min(8, (os.cpu_count() or 2) // 2))) as pool: total = sum(pool.map(save, groups.values()))
    print(collections.Counter(r['status'] for r in report), '不重複圖形', len(groups), '寫入位元組', total)
    if args.report: json.dump(report, open(args.report, 'w', encoding='utf8'), ensure_ascii=False, indent=1)


def new_files():
    """對照表裡沒有圖（null）的底材，加上舊圖畫錯的幾件。"""
    out = {'bases': {}, 'uniques': {}, 'props': {}}
    old = {norm(os.path.splitext(f)[0]) for f in os.listdir(os.path.join(PUB, 'bases')) if f.endswith('.gif')}
    for code in load(os.path.join(args.repo, 'src/data/catalogImageMap.json'))['byBaseCode']:
        b = BASES.get(code)
        if not b or code not in ASSET or code != (b.get('normcode') or code): continue
        n = norm(b.get('nameEnUS') or b['nameEn'])
        if n in old or norm(b['nameEn']) in old or code in FILE_BASE.values() or code in ('rin', 'amu', 'jew', 'cm1', 'cm2', 'cm3', 'cs2', 'ob5'): continue
        out['bases'][n + '.webp'] = base_art(code)
    for i in NEW_UNIQUES:
        u = ITEMS['unique'][i]
        out['uniques'][norm(u.get('nameEnUS') or u['nameEn']) + '.webp'] = item_art('unique', u)
    for n, code in NEW_PROPS.items(): out['props'][n + '.webp'] = base_art(code)
    return out


NEW_FILES = new_files()
if __name__ == '__main__':
    main()
