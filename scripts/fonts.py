#!/usr/bin/env python3
"""PDF üçün işlənən şrift fayllarını yaradır (kəsilmiş Inter).

    python scripts/fonts.py path/to/Inter-4.1.zip

NİYƏ REPODA ŞRİFT FAYLI VAR

CV-nin PDF variantını SERVER yaradır (`src/lib/cv-pdf.ts`) və PDF şrifti
ÖZÜ daşımalıdır — oxuyanın maşınında hansı şriftin olduğunu bilmirik.
PDF-in standart şriftləri (Helvetica və s.) WinAnsi kodlaşmasındadır və orada
`ə` (U+0259), `ğ`, `ı`, `ş` HƏRFLƏRİ YOXDUR. Azərbaycanca CV həmin şriftlə
sözün hərfi mənasında deşik çıxır.

NİYƏ KƏSİLMİŞ (subset)

Inter-in tam TTF-i hər çəki üçün ~410 KB-dır, ikisi 835 KB. Bizə lazım olan
hissə latın hərfləri, Azərbaycan/Türk diakritikləri və bir neçə durğu
işarəsidir — qalanı (yunan, kiril, 2800 qlif) heç vaxt işlənmir.

⚠️ KƏSİLMƏNİN QİYMƏTİ: siyahıda olmayan bir simvol PDF-də BOŞ çıxır, xəta
vermir. Əgər CV-yə kiril və ya ərəb mətni düşəcəksə, aşağıdakı diapazonlar
genişləndirilməlidir.

MƏNBƏ: https://github.com/rsms/inter/releases  (v4.1)
LİSENZİYA: SIL Open Font License 1.1 — `src/fonts/LICENSE-Inter.txt` faylı
zip-in içindən eynilə götürülür və onunla birlikdə paylanmalıdır.
"""

from __future__ import annotations

import pathlib
import sys
import zipfile

from fontTools import subset
from fontTools.ttLib import TTFont

# Saxlanılan simvollar. Diapazonlar `(başlanğıc, son)` cütləridir, hər ikisi
# daxildir.
RANGES = [
    (0x0020, 0x007E),   # əsas latın
    (0x00A0, 0x00FF),   # latın-1: é, ö, ü, ç, ß, «»
    (0x0100, 0x017F),   # latın genişləndirilmiş A: ğ, ı, ş, Ş, ō
    (0x018F, 0x018F),   # Ə — böyük şva, AZƏRBAYCAN ÜÇÜN ŞƏRTDİR
    (0x0259, 0x0259),   # ə — kiçik şva, eyni səbəb
    (0x2010, 0x2027),   # tire, dırnaq, bullet, ellipsis
    (0x2030, 0x2030),   # ‰
    (0x2039, 0x203A),   # ‹ ›
    (0x20AC, 0x20AC),   # €
    (0x20BC, 0x20BC),   # ₼ — manat
    (0x2122, 0x2122),   # ™
    (0x2192, 0x2192),   # → (saytdakı "daha ətraflı" işarəsi)
]

WEIGHTS = {
    "Inter-Regular.ttf": "Inter-Regular.subset.ttf",
    "Inter-SemiBold.ttf": "Inter-SemiBold.subset.ttf",
}


def unicodes() -> list[int]:
    out: list[int] = []
    for start, end in RANGES:
        out.extend(range(start, end + 1))
    return out


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit("istifadə: python scripts/fonts.py path/to/Inter-4.1.zip")

    zip_path = pathlib.Path(sys.argv[1])
    root = pathlib.Path(__file__).resolve().parent.parent
    out_dir = root / "src" / "fonts"
    out_dir.mkdir(parents=True, exist_ok=True)

    keep = unicodes()
    tmp = out_dir / "_tmp.ttf"

    with zipfile.ZipFile(zip_path) as z:
        (out_dir / "LICENSE-Inter.txt").write_bytes(z.read("LICENSE.txt"))

        for src, dst in WEIGHTS.items():
            tmp.write_bytes(z.read(f"extras/ttf/{src}"))

            font = TTFont(tmp)
            # Kəsilmədən ƏVVƏL yoxlanılır: şriftin özündə həmin hərf yoxdursa,
            # kəsilmə onu yaratmır və səhv PDF-ə qədər görünməz qalır.
            cmap = font.getBestCmap()
            missing = [c for c in "əƏğĞıİşŞçÇöÖüÜ" if ord(c) not in cmap]
            if missing:
                sys.exit(f"{src}: bu hərflər şriftdə yoxdur: {missing}")

            options = subset.Options()
            options.layout_features = ["kern", "liga", "calt"]
            options.notdef_outline = True
            options.recalc_bounds = True
            subsetter = subset.Subsetter(options=options)
            subsetter.populate(unicodes=keep)
            subsetter.subset(font)
            font.save(out_dir / dst)
            font.close()

            size = (out_dir / dst).stat().st_size
            print(f"{dst}  {size / 1024:.1f} KB  ({len(keep)} simvol)")

    tmp.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
