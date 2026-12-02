"""以遊戲 HD 物品圖重畫 16 張「換色後顏色與 d2r.world 不符」的暗金／套裝物品圖。

為什麼需要：render_item_art.py 用舊版 DC6 調色盤換色，D2R 的 HD 換色不是同一回事（例如維達拉的突襲在 D2R 是棕色皮甲，
舊版換色會得到黑色；站上原有的另一批圖更直接是藍色）。以 d2r.world 的物品圖為準比對後，這 16 張要改成與它一致。

做法（圖形全部取自本機遊戲的 HD 圖，不使用 d2r.world 的圖檔本身）：
  底圖：data\\hd\\global\\ui\\items\\**\\<名稱>.sprite（SpA1：offset 6 寬 u16、0xC 高 u16、0x20 資料長 u32、0x28 起為 RGBA）
  顏色：d2r.world 的檔名是「底圖名_色碼」（例如 field_plate_dgry）。對有換色的項目，用該站同名圖片的「明度、飽和度分布」
        與主色相，替 HD 底圖做分位數對應（明度逐分位對齊、飽和度整體比例、色相只換在底圖主色相附近的像素，
        所以戒指的寶石、護甲的紅帶子各依原樣處理）。沒有換色的項目（色碼空）直接用 HD 底圖。
  縮圖：寬 196 px 對應 62 px，用面積平均（BOX），細長的弓弦、長柄才不會斷成點。
輸出：直接覆寫 public/images/items/{uniques,sets}/<檔名>.gif（深色底，與既有圖一致），檔名不變，catalogImageMap 不用重建。
參考圖（--ref 資料夾）不進版控；沒有它就無法重現換色項目，但現有 GIF 已是成品。

用法：
  python render_hd_override.py <HD 圖根目錄 data\\hd\\global\\ui\\items> <參考圖資料夾> <專案根目錄> [--write]
  參考圖檔名＝本檔 SPECS 的 ref 欄（.jpg）。需要 Pillow、numpy、matplotlib。
"""
import os, struct, sys
import numpy as np
import matplotlib.colors as mc
from PIL import Image, ImageFilter

HD, REF, REPO = sys.argv[1], sys.argv[2], sys.argv[3]
WRITE = '--write' in sys.argv

# (輸出檔, HD 底圖, d2r.world 參考圖檔名或 None＝不換色)
SPECS = [
    ('sets/vidalas_barb', 'weapon/bow/long_battle_bow', 'long_battle_bow_blac'),
    ('sets/vidalas_ambush', 'armor/armor/leather_armor', 'leather_armor_blac'),
    ('sets/immortal_kings_will', 'armor/helmet/avenger_guard', 'avenger_guard_lgry'),
    ('sets/immortal_kings_detail', 'armor/belt/girdle_h', 'girdle_h_lgry'),
    ('sets/hwanins_blessing', 'armor/belt/belt_m', None),
    ('uniques/rockfleece', 'armor/armor/field_plate', 'field_plate_dgry'),
    ('uniques/heavenlygarb', 'armor/armor/light_plate', 'light_plate_cblu'),
    ('uniques/hotspur', 'armor/boot/leather_boots', 'leather_boots_cred'),
    ('uniques/gore_rider', 'armor/boot/plate_boots', None),
    ('uniques/the_stone_of_jordan', 'misc/ring/ring2', None),
    ('uniques/bul_kathos_wedding_band', 'misc/ring/ring2', 'ring_dpur'),
    ('uniques/highlords_wrath', 'misc/amulet/amulet1', 'amulet_bwht'),
    ('uniques/arachnid_mesh', 'armor/belt/sash_l', 'sash_l_blac'),
    ('uniques/woestave', 'weapon/polearm/halberd', 'halberd_dblu'),
    ('uniques/azurewrath', 'weapon/sword/crystal_sword', None),
    ('uniques/skewerofkrintiz', 'weapon/sword/krintizs_skewer', None),  # 遊戲有這件的專屬 HD 圖
]


def load_sprite(rel):
    b = open(os.path.join(HD, rel + '.sprite'), 'rb').read()
    w, h, n = struct.unpack_from('<H', b, 6)[0], struct.unpack_from('<H', b, 0xC)[0], struct.unpack_from('<I', b, 0x20)[0]
    return np.asarray(Image.frombytes('RGBA', (w, h), b[0x28:0x28 + n]), float)


def lum(a):
    return a[..., 0] * .299 + a[..., 1] * .587 + a[..., 2] * .114


def grad(a):
    gy, gx = np.gradient(a)
    return np.hypot(gx, gy)


def locate(ref, b):
    """在參考圖（196×392，底圖置中、寬度相同）裡找底圖位置：梯度相關係數最大者；相關太低就用置中。"""
    H, W = ref.shape[:2]
    h, w = b.shape[:2]
    gb = grad(lum(b[..., :3]) * (b[..., 3] > 128))
    gb = (gb - gb.mean()) / (gb.std() + 1e-6)
    gr = grad(lum(ref))
    best = (-1, 0, 0)
    for dy in range(H - h + 1):
        for dx in range(W - w + 1):
            g = gr[dy:dy + h, dx:dx + w]
            s = ((g - g.mean()) / (g.std() + 1e-6) * gb).mean()
            if s > best[0]:
                best = (s, dx, dy)
    return best if best[0] >= .45 else (best[0], (W - w) // 2, (H - h) // 2)


def defringe(b, r=4):
    """半透明邊緣的顏色不可信，用附近不透明像素的平均色取代。"""
    op = b[..., 3] > 250
    f = lambda x: np.asarray(Image.fromarray(x.clip(0, 255).astype('uint8')).filter(ImageFilter.BoxBlur(r)), float)
    mk = f(op * 255.0) / 255.0 + 1e-6
    fill = np.dstack([f(b[..., c] * op) / mk for c in range(3)])
    out = b[..., :3].copy()
    out[~op] = fill[~op]
    return out


def hue_mean(h, w):
    return (np.angle((np.exp(2j * np.pi * h) * w).sum()) / (2 * np.pi)) % 1


def recolor(b, ref_name):
    ref = np.asarray(Image.open(os.path.join(REF, ref_name + '.jpg')).convert('RGB'), float)
    _, dx, dy = locate(ref, b)
    h, w = b.shape[:2]
    R = ref[dy:dy + h, dx:dx + w]
    m = np.asarray(Image.fromarray(((b[..., 3] > 250) * 255).astype('uint8')).filter(ImageFilter.MinFilter(5))) > 0
    B = mc.rgb_to_hsv(defringe(b) / 255)
    bs, rs = B[m], mc.rgb_to_hsv(R / 255)[m]
    q = np.linspace(0, 1, 101)
    out = B.copy()
    out[..., 2] = np.interp(B[..., 2], np.quantile(bs[:, 2], q), np.quantile(rs[:, 2], q))
    out[..., 1] = np.clip(B[..., 1] * rs[:, 1].mean() / max(bs[:, 1].mean(), 1e-3), 0, 1)
    hb = hue_mean(bs[:, 0], bs[:, 1] * bs[:, 2] + 1e-6)
    hr = hue_mean(rs[:, 0], rs[:, 1] * rs[:, 2] + 1e-6)
    if abs((hb - hr + .5) % 1 - .5) > .15:  # 換成另一種色相的色碼
        near = np.abs((B[..., 0] - hb + .5) % 1 - .5) < .15
        out[..., 0] = np.where(near, hr, B[..., 0])
    return mc.hsv_to_rgb(np.clip(out, 0, 1)) * 255


def render(rgb, alpha):
    h, w = alpha.shape
    pm = np.dstack([rgb * alpha[..., None] / 255, alpha]).astype('uint8')
    size = (round(w * 62 / 196), round(h * 62 / 196))
    return Image.fromarray(pm, 'RGBA').resize(size, Image.BOX).convert('RGB')


for dest, sprite, ref in SPECS:
    b = load_sprite(sprite)
    img = render(recolor(b, ref) if ref else b[..., :3], b[..., 3])
    path = os.path.join(REPO, 'public', 'images', 'items', dest + '.gif')
    print(('寫入 ' if WRITE else '會寫入 ') + dest, img.size)
    if WRITE:
        img.quantize(colors=256, method=Image.MEDIANCUT, dither=Image.NONE).save(path, optimize=True)
