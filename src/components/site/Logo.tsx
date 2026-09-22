// HJ monoqramı — saytın YEGANƏ loqo mənbəyi.
//
// Buradakı yolların EYNİSİ `src/app/icon.svg`-də və `scripts/icons.py`-də var,
// çünki brauzer tabı SVG komponenti çağıra bilmir və manifest PNG istəyir.
// Üçü də eyni həndəsədən çıxır; dəyişdirmək lazım gələndə üçü də dəyişməlidir
// və `scripts/icons.py` PNG-ləri yenidən yaradır.
//
// NİYƏ HƏRFLƏR YOL (`path`) KİMİ ÇƏKİLİB, `<text>` KİMİ YOX
//
// `<text>` şriftdən asılıdır: ikon faylı brauzerin şrift sistemindən kənarda
// render olunur (tab ikonu, ana ekran ikonu, `og:image`), orada şrift YOXDUR
// və hərf ya defolt şriftlə, ya da heç cür çıxmır. Yol həmişə eyni görünür.
//
// RƏNG: "H" mətn rəngindədir (`currentColor`), "J" vurğu rəngində. Yəni işıqlı
// və qaranlıq temada loqo öz-özünə düzəlir — ayrıca qaranlıq variant yoxdur.

export default function Logo({ className = 'h-6 w-6' }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 64 64"
            className={className}
            fill="none"
            strokeWidth={6}
            strokeLinejoin="round"
            // Dekorativdir: yanında onsuz da "Humbat Jamalov" yazısı var və
            // ekran oxuyucunun eyni adı iki dəfə deməsinin mənası yoxdur.
            aria-hidden
            focusable="false"
        >
            <path d="M15 14V50" stroke="currentColor" />
            <path d="M15 32H31" stroke="currentColor" />
            <path d="M31 14V50" stroke="currentColor" />
            <path
                d="M49 14V38.5C49 46.4 46 50.2 40 50"
                stroke="var(--accent)"
                strokeLinecap="round"
            />
        </svg>
    );
}
