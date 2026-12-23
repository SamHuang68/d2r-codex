#!/usr/bin/env python3
"""
標題字型子集：從系統的思源宋體可變字型（NotoSerifTC-VF.ttf，SIL OFL 1.1）取出 900 字重，只留本站用得到的字。

輸出（都要提交）：
  src/assets/fonts/title-a.woff2  各頁標題第一眼會用到的字（scripts/fonts/title-chars.txt）與英數標點，幾乎每頁都載
  src/assets/fonts/title-b.woff2  src/ 裡出現的其他漢字，用到才載
  src/fonts.css                   兩個 @font-face 與 unicode-range

什麼時候要重跑：scripts/check_title_font.mjs（CI 會跑）回報有字不在字型裡的時候。
用法（在專案根目錄，需要 fontTools 與 node）：python scripts/fonts/build_title_font.py [NotoSerifTC-VF.ttf 路徑]
"""
import os
import subprocess
import sys
import types

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FONT = sys.argv[1] if len(sys.argv) > 1 else 'C:/Windows/Fonts/NotoSerifTC-VF.ttf'

try:
    import brotli  # noqa: F401
except ImportError:  # 沒裝 brotli 套件時借用 node 內建的
    NODE = ("const z=require('zlib'),c=z.constants;const b=[];process.stdin.on('data',d=>b.push(d)).on('end',()=>{const i=Buffer.concat(b);"
            "process.stdout.write(z.brotliCompressSync(i,{params:{[c.BROTLI_PARAM_MODE]:c.BROTLI_MODE_FONT,[c.BROTLI_PARAM_QUALITY]:11,[c.BROTLI_PARAM_LGWIN]:24,[c.BROTLI_PARAM_SIZE_HINT]:i.length}}))})")
    sys.modules['brotli'] = types.SimpleNamespace(
        __version__='1.1.0', MODE_FONT=2, error=RuntimeError,
        compress=lambda data, mode=2, **_: subprocess.run(['node', '-e', NODE], input=data, stdout=subprocess.PIPE, check=True).stdout)

from fontTools import subset  # noqa: E402
from fontTools.ttLib import TTFont  # noqa: E402
from fontTools.varLib import instancer  # noqa: E402


def source_chars() -> set[int]:
    out: set[int] = set()
    for base, _, files in os.walk(os.path.join(ROOT, 'src')):
        for f in files:
            if f.endswith(('.ts', '.tsx', '.json')):
                with open(os.path.join(base, f), encoding='utf-8') as fh:
                    out.update(map(ord, fh.read()))
    return out


def ranges(cps: list[int]) -> str:
    out, i = [], 0
    while i < len(cps):
        j = i
        while j + 1 < len(cps) and cps[j + 1] == cps[j] + 1:
            j += 1
        out.append(f'U+{cps[i]:X}' if i == j else f'U+{cps[i]:X}-{cps[j]:X}')
        i = j + 1
    return ','.join(out)


def main() -> None:
    full = instancer.instantiateVariableFont(TTFont(FONT), {'wght': 900})
    have = set(full.getBestCmap())
    used = {c for c in source_chars() if c > 0x20} & have
    han = {c for c in used if c >= 0x3400 and not 0xFF00 <= c <= 0xFFEF}
    with open(os.path.join(ROOT, 'scripts', 'fonts', 'title-chars.txt'), encoding='utf-8') as fh:
        first = {ord(c) for c in fh.read()} & have
    # 英數、標點與全形符號放在 a；emoji 之類的圖形字交給系統字型
    a = (first | (used - han) | set(range(0x20, 0x7F))) - set(range(0x1F000, 0x20000))
    b = han - a
    tmp = os.path.join(ROOT, 'src', 'assets', 'fonts', '_full.ttf')
    full.save(tmp)
    lacking = ''.join(chr(c) for c in sorted(source_chars() - have) if c >= 0x3400 and not 0xE000 <= c <= 0xFFFF and c < 0x1F000)
    css = ['/* 由 scripts/fonts/build_title_font.py 產生，不要手改。思源宋體 Noto Serif TC 900（SIL Open Font License 1.1），只含本站用到的字 */',
           f'/* 原字型就沒有的字：{lacking} */']
    for name, cps in (('title-a', sorted(a)), ('title-b', sorted(b))):
        opt = subset.Options()
        opt.layout_features = ['kern']
        opt.name_IDs = [0, 1, 2, 4, 6, 13, 14]      # 保留著作權與授權欄位（OFL 的要求）
        opt.hinting = False
        opt.notdef_outline = True
        f = TTFont(tmp)
        s = subset.Subsetter(opt)
        s.populate(unicodes=cps)
        s.subset(f)
        f.flavor = 'woff2'
        p = os.path.join(ROOT, 'src', 'assets', 'fonts', f'{name}.woff2')
        f.save(p)
        print(f'{name}: {len(cps)} 字，{os.path.getsize(p) / 1024:.0f} KB')
        css.append(f"@font-face {{ font-family: 'Noto Serif TC'; font-style: normal; font-weight: 900; font-display: swap; src: url('./assets/fonts/{name}.woff2') format('woff2'); unicode-range: {ranges(cps)}; }}")
    os.remove(tmp)
    with open(os.path.join(ROOT, 'src', 'fonts.css'), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('\n'.join(css) + '\n')


if __name__ == '__main__':
    main()
