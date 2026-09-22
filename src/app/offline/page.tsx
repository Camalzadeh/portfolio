import type { Metadata } from 'next';

// Şəbəkə kəsiləndə service worker-in göstərdiyi səhifə.
//
// ⚠️ BU SƏHİFƏ BAZAYA GETMİR və `(site)` qrupundan KƏNARDADIR. Səbəb sadədir:
// o, məhz şəbəkə işləmədiyi anda göstərilir, yəni içində serverdən gələcək bir
// şey ola bilməz. Saytın naviqasiyası da yoxdur — başlıq bazadan oxunan
// məlumat daşıyır.
//
// Mətn hər iki dildədir, çünki hansı dilin seçildiyini bilmək üçün cookie
// oxumaq lazımdır və bu səhifə keşdən gəlir: keşlənmiş nüsxə HƏMİŞƏ bir dildə
// olardı.

export const metadata: Metadata = {
    title: 'Bağlantı yoxdur',
    robots: { index: false, follow: false },
};

export default function OfflinePage() {
    return (
        <main className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-6 py-16">
            <p className="meta mb-4">offline</p>

            <h1 className="display text-3xl text-ink">Bağlantı yoxdur</h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                Bu səhifə internet bağlantısı olmadan açıla bilmir. Bağlantı qayıdandan
                sonra yenilə.
            </p>

            <h2 className="display mt-10 text-2xl text-ink">No connection</h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                This page needs a network connection. Reload once you are back online.
            </p>

            <p className="mt-10">
                {/* `<Link>` YOX, adi `<a>`. Bu səhifə məhz şəbəkə kəsiləndə
                    göstərilir; `<Link>` klient tərəfdə keçid edib RSC cavabı
                    istəyərdi və bağlantı yoxdursa heç nə baş verməzdi. `<a>`
                    isə səhifəni tam yenidən yükləyir — yəni "yenidən cəhd et"
                    düyməsidir. */}
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                <a href="/" className="btn btn-primary">humbat jamalov</a>
            </p>
        </main>
    );
}
