import type { SiteMedia } from '@/lib/site-data';

// Elementə bağlı fayllar və linklər.
//
// YOL QAYDASI. `storage_path` iki mənbədən gələ bilər və ikisi də `/${path}`
// kimi verilir:
//
//   `fixed_data/…` -> image-in içindəki `public/` qovluğu (köhnə repo faylları)
//   `media/…`      -> yüklənən fayl volume-u, produksiyada onu CADDY verir
//
// `media-store.ts` bu fərqi silmə əməliyyatı üçün saxlayır; burada isə fərq
// yoxdur, çünki hər ikisi eyni ünvan fəzasındadır.
//
// ⚠️ `encodeURI` MÜTLƏQDİR. Mənbə fayllarının adlarında boşluq, mötərizə və
// azərbaycanca hərflər var — ölçüldü, məsələn:
//
//     fixed_data/experience/buta_group/internship_Buta Group Hümbət Camalov (1).pdf
//
// Kodlaşdırılmasa brauzer bunu yanlış ünvana çevirir və fayl 404 qaytarır.

function href(media: SiteMedia): string | null {
    if (media.externalUrl) return media.externalUrl;
    if (media.storagePath) return encodeURI(`/${media.storagePath}`);
    return null;
}

const KIND_LABEL: Record<SiteMedia['kind'], string> = {
    pdf: 'PDF',
    image: 'IMG',
    video: 'VIDEO',
    url: 'LINK',
};

export default function MediaLinks({
    media,
    title,
}: {
    media: SiteMedia[];
    title: string;
}) {
    if (media.length === 0) return null;

    return (
        <section>
            <h2 className="display mb-4 border-b border-rule pb-2 text-lg text-ink">{title}</h2>
            <ul className="divide-y divide-rule">
                {media.map((entry) => {
                    const url = href(entry);
                    if (!url) return null;

                    const external = Boolean(entry.externalUrl);

                    return (
                        <li key={entry.id}>
                            <a
                                href={url}
                                // Xarici linklər yeni tabda açılır, öz
                                // fayllarımız da (PDF-i oxuyub geri qayıtmaq
                                // üçün səhifəni itirmək lazım deyil).
                                target="_blank"
                                rel={external ? 'noopener noreferrer' : undefined}
                                className="group flex items-center gap-3 py-3 text-sm"
                            >
                                <span className="chip shrink-0">{KIND_LABEL[entry.kind]}</span>
                                <span className="min-w-0 flex-1 truncate text-ink-muted transition-colors group-hover:text-accent">
                                    {entry.title ?? entry.storagePath ?? entry.externalUrl}
                                </span>
                                <span aria-hidden className="text-ink-faint transition-transform group-hover:translate-x-0.5">
                                    ↗
                                </span>
                            </a>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
