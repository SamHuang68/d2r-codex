"""用遊戲資料表還原暗金／套裝在遊戲內的物品圖（庫存圖示）：底材圖或專屬圖，加上資料表指定的換色。

為什麼需要：遊戲讓暗金與套裝裝備用 uniqueitems.txt／setitems.txt 的 invtransform（colors.txt 的色碼，例如 dblu＝深藍）
替底材圖換色，也有些暗金自帶專屬圖（invfile）。只用底材圖會讓「蛇魔法師皮」這類裝備顯示成底材的棕色。

做法（只用本機遊戲資料，不連網）：
  圖：data\\global\\items\\<invfile>.dc6（DC6 影格，調色盤索引）
  色盤：data\\global\\palette\\act1\\pal.dat
  換色：data\\global\\items\\palette\\<表>.dat，每表 21 列×256，列順序＝colors.txt；
        用哪張表看底材的 InvTrans：2→invgrey2、5、8→invgreybrown（InvTrans 為 0 的戒指、護身符不換色）
  驗證：用站上原本就有專屬圖的 173 件換色裝備比對，色差中位數與沒換色的一樣小；InvTrans 8 用 invgreybrown 的色差最小。
只處理站上目前沒有專屬圖、而且（有換色或有專屬圖檔，或完全沒有圖）的暗金與套裝；護身符的 D2R 圖與舊版 DC6 不同，一律不處理。
輸出 public/images/items/{uniques,sets}/<英文名正規化>.gif（深色底、四周留 3 px，與既有圖一致），
build_catalog_image_map.mjs 依檔名自動對上。

用法（先照 scripts/data-pipeline/README.md 抽取資料表，另外抽 *global\\items\\* 與 *global\\palette\\*）：
  python render_item_art.py <抽取根目錄的 global 資料夾> <專案根目錄> [--write]
  不加 --write 只列出會產生哪些檔。需要 Pillow。
"""
import json, os, re, struct, sys
from PIL import Image

G, REPO = sys.argv[1], sys.argv[2]
WRITE = '--write' in sys.argv
INV_TRANS_TABLE = {'2': 'invgrey2', '5': 'invgreybrown', '8': 'invgreybrown'}


def tsv(path):
    lines = [l.rstrip('\r') for l in open(path, encoding='utf8').read().split('\n') if l.strip()]
    head = lines[0].split('\t')
    return [dict(zip(head, l.split('\t'))) for l in lines[1:]]


def read_dc6(path):
    b = open(path, 'rb').read()
    dirs, fpd = struct.unpack_from('<2I', b, 16)
    p = struct.unpack_from('<I', b, 24)[0]
    flip, w, h, _ox, _oy, _u, _n, ln = struct.unpack_from('<IIIiiIII', b, p)
    d = b[p + 32:p + 32 + ln]
    px = [[None] * w for _ in range(h)]
    x, y, i = 0, (h - 1 if flip == 0 else 0), 0
    while i < len(d):
        c = d[i]; i += 1
        if c == 0x80: x = 0; y += -1 if flip == 0 else 1
        elif c & 0x80: x += c & 0x7f
        else:
            for k in range(c):
                if 0 <= y < h and x < w: px[y][x] = d[i + k]
                x += 1
            i += c
    return w, h, px


def render(frame, pal, table=None):
    w, h, px = frame
    im = Image.new('RGBA', (w + 6, h + 6), (2, 2, 2, 255))
    for y in range(h):
        for x in range(w):
            v = px[y][x]
            if v is None: continue
            if table is not None: v = table[v]
            im.putpixel((x + 3, y + 3), pal[v] + (255,))
    return im


E = os.path.join(G, 'excel')
colors = [r['Code'] for r in tsv(os.path.join(E, 'colors.txt'))]
pb = open(os.path.join(G, 'palette', 'act1', 'pal.dat'), 'rb').read()
pal = [(pb[i * 3 + 2], pb[i * 3 + 1], pb[i * 3]) for i in range(256)]  # pal.dat 是 BGR
tables = {}
for name in set(INV_TRANS_TABLE.values()):
    b = open(os.path.join(G, 'items', 'palette', name + '.dat'), 'rb').read()
    tables[name] = [list(b[r * 256:(r + 1) * 256]) for r in range(len(b) // 256)]
base = {r['code']: r for f in ('armor', 'weapons', 'misc') for r in tsv(os.path.join(E, f + '.txt')) if r.get('code')}
cmap = json.load(open(os.path.join(REPO, 'src/data/catalogImageMap.json'), encoding='utf8'))
norm = lambda s: re.sub(r'[^a-z0-9]', '', str(s or '').lower())
JOBS = (('unique', 'uniqueitems', 'uniques', 'uniques.json'), ('set', 'setitems', 'sets', 'setItems.json'))
written = 0
for kind, table, folder, jsonName in JOBS:
    items = {x['gameId']: x for x in json.load(open(os.path.join(REPO, 'src/data/game', jsonName), encoding='utf8'))}
    for r in tsv(os.path.join(E, table + '.txt')):
        it = items.get(int(r['*ID'])) if (r.get('*ID') or '').isdigit() else None
        code = r.get('code') or r.get('item')
        if not it or code not in base: continue
        b = base[code]
        cur = cmap['byId'].get(f"{kind}:{it['id']}")
        if cur and ('/uniques/' in cur or '/sets/' in cur): continue  # 已有專屬圖
        if code in ('cm1', 'cm2', 'cm3') and not r.get('invfile'): continue
        inv = r.get('invfile') or b.get('uniqueinvfile' if kind == 'unique' else 'setinvfile') or b.get('invfile')
        tname = INV_TRANS_TABLE.get(b.get('InvTrans') or '')
        tinted = bool(r.get('invtransform') and tname)
        if cur and not (tinted or inv != b.get('invfile')): continue  # 底材圖本來就對
        path = os.path.join(G, 'items', inv + '.dc6')
        if not os.path.exists(path):
            print('找不到 DC6：', it['id'], inv); continue
        out = os.path.join(REPO, 'public/images/items', folder, norm(it.get('nameEnUS') or it['nameEn']) + '.gif')
        print(('寫入' if WRITE else '將產生'), os.path.relpath(out, REPO), inv, r.get('invtransform') or '-')
        if WRITE:
            table_rows = tables[tname][colors.index(r['invtransform'])] if tinted else None
            render(read_dc6(path), pal, table_rows).convert('RGB').convert('P', palette=Image.ADAPTIVE, colors=255).save(out, 'GIF')
        written += 1
print(('已寫入' if WRITE else '共將產生'), written, '張')
