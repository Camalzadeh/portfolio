#!/usr/bin/env python3
"""HJ monoqramının PNG variantlarını yaradır.

    python scripts/icons.py

NİYƏ SKRIPT, NİYƏ SADƏCƏ FAYLLAR

PNG-lər repoda qalır (qurma zamanı yaradılmır) — çünki onları `next build`
üçün Pillow lazım olardı və image-ə Python qoymaq mənasızdır. Amma fayllar
ƏL İLƏ düzəldilsəydi, loqo dəyişəndə hansının yeniləndiyini heç kim bilməzdi.
Bu skript mənbədir: `Logo.tsx` və `src/app/icon.svg` ilə eyni həndəsəni
çəkir, çıxışı isə deterministikdir.

NİYƏ PNG, NİYƏ SVG

Manifestdəki ikon Android-də ana ekrana çıxır. Chrome-un "tətbiq kimi qur"
şərti ən azı 192 və 512 piksellik ikon istəyir və SVG-ni bu yoxlamada SAYMIR —
sınandı, manifest yalnız SVG ilə "installable" görünmürdü.

`maskable` ayrıca fayldır: Android ikonu dairə/kvadrat maskaya KƏSİR, yəni
kənarda qalan hər şey itir. Orada monoqram 62%-ə kiçildilir və fon bütöv
qalır — künc yuvarlaqlaşdırılmır, çünki maskanı sistem özü qoyur.
"""

from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw

# --- rənglər. `src/app/globals.css`-dəki `--accent` ilə eynidir. --------------
BG = (178, 69, 31)        # #b2451f
INK = (255, 255, 255)
ACCENT_LIGHT = (255, 215, 198)   # #ffd7c6 — "J" fonun üzərində bir ton açıq

# --- həndəsə, 64x64 vahidində. `Logo.tsx` ilə eyni. ---------------------------
STROKE = 7.0
H_LEFT = [(15, 16), (15, 48)]
H_BAR = [(15, 32), (31, 32)]
H_RIGHT = [(31, 16), (31, 48)]
J_STEM_TOP = (49, 16)
J_CURVE = ((49, 38), (49, 45), (46, 48.2), (40, 48))   # kubik bezier

SS = 4      # supersampling: kənarları hamarlamaq üçün böyük çəkib kiçildirik


def _bezier(p0, p1, p2, p3, steps: int = 24):
    """Kubik beziri düz parçalara bölür — Pillow bezier çəkmir."""
    pts = []
    for i in range(steps + 1):
        t = i / steps
        u = 1 - t
        x = u**3 * p0[0] + 3 * u**2 * t * p1[0] + 3 * u * t**2 * p2[0] + t**3 * p3[0]
        y = u**3 * p0[1] + 3 * u**2 * t * p1[1] + 3 * u * t**2 * p2[1] + t**3 * p3[1]
        pts.append((x, y))
    return pts


def draw_mark(draw: ImageDraw.ImageDraw, scale: float, ox: float, oy: float, mark_scale: float = 1.0):
    """Monoqramı çəkir. `mark_scale` maskable variantı üçün kiçiltmədir."""
    def pt(p):
        # Monoqramı 64x64-ün mərkəzinə görə kiçildirik, sonra yerinə qoyuruq.
        x = 32 + (p[0] - 32) * mark_scale
        y = 32 + (p[1] - 32) * mark_scale
        return (ox + x * scale, oy + y * scale)

    width = max(1, round(STROKE * mark_scale * scale))

    for seg in (H_LEFT, H_BAR, H_RIGHT):
        draw.line([pt(seg[0]), pt(seg[1])], fill=INK, width=width)

    hook = [pt(J_STEM_TOP)] + [pt(p) for p in _bezier(*J_CURVE)]
    draw.line(hook, fill=ACCENT_LIGHT, width=width)

    # ⚠️ `joint="curve"` BURADA İŞLƏMİR. Pillow-un birləşdirici tikişi əyrinin
    # xaricində diş-diş kənar qoyur — 512 pikseldə gözlə görünürdü (yoxlanıldı).
    # Hər düyümə bir dairə qoymaq SVG-dəki `stroke-linejoin/linecap: round`
    # davranışının eynisidir və tikiş qalmır. Sonuncu dairə həm də "J"-nin
    # yuvarlaq ucudur.
    r = width / 2
    for x, y in hook:
        draw.ellipse([x - r, y - r, x + r, y + r], fill=ACCENT_LIGHT)


def render(size: int, *, maskable: bool = False) -> Image.Image:
    big = size * SS
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    if maskable:
        draw.rectangle([0, 0, big, big], fill=BG)
        draw_mark(draw, big / 64, 0, 0, mark_scale=0.62)
    else:
        radius = big * 14 / 64
        draw.rounded_rectangle([0, 0, big - 1, big - 1], radius=radius, fill=BG)
        draw_mark(draw, big / 64, 0, 0)

    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    root = pathlib.Path(__file__).resolve().parent.parent
    icons = root / "public" / "icons"
    icons.mkdir(parents=True, exist_ok=True)

    outputs = [
        (icons / "icon-192.png", render(192)),
        (icons / "icon-512.png", render(512)),
        (icons / "maskable-512.png", render(512, maskable=True)),
        # Apple ana ekran ikonu: Next `app/apple-icon.png`-i özü bağlayır.
        # iOS künc yuvarlaqlaşdırmasını ÖZÜ qoyur, amma şəffaflığı qara ilə
        # doldurur — ona görə fon burada da bütövdür.
        (root / "src" / "app" / "apple-icon.png", render(180)),
    ]

    for path, img in outputs:
        img.save(path, "PNG", optimize=True)
        print(f"{path.relative_to(root)}  {path.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
