import type { SiteMedia } from '@/lib/site-data';

// Elementə bağlı fayllar və linklər.
//
// TƏLƏB (2026-09-22): «elaveler filan ki var gosterisen, meselen logolar filan
// olar altda gerek fayl kimi girsin baxsin, pdfleri preview etmirik, etsek
// yaxsi olar mence».
//
// Əvvəl bura yalnız SİYAHI idi: hər sətir bir link, mətn kimi. Yəni bir
// loqonun necə göründüyünü bilmək üçün onu açmaq, sertifikatın nə olduğunu
// bilmək üçün PDF-i endirmək lazım gəlirdi. İndi şəkil ŞƏKİL kimi, PDF isə
// açılan önizləmə ilə göstərilir.
//
// ---------------------------------------------------------------------------
// ÖNİZLƏMƏ `<details>`-DİR, JAVASCRIPT DEYİL
// ---------------------------------------------------------------------------
//
// Bu komponent server komponentidir və brauzerə JS göndərmir. Açılıb-bağlanma
// `<details>/<summary>` ilə olur — brauzerin öz davranışı.
//
// Önizləmə YALNIZ AÇILANDA yüklənir: `<iframe>` `<details>`-in içindədir və
// bağlı `<details>`-in məzmununu brauzer gətirmir. Səbəb vacibdir — bir
// elementdə altı sertifikat ola bilər və hamısını əvvəlcədən yükləmək 15 MB
// deməkdir.
//
// ⚠️ PDF ÖNİZLƏMƏSİ HƏR YERDƏ İŞLƏMİR. `<iframe>` brauzerin öz PDF
// oxuyucusuna güvənir; iOS Safari-də və bəzi mobil brauzerlərdə ya ilk səhifə,
// ya da heç nə görünür. Ona görə YÜKLƏMƏ LİNKİ HƏMİŞƏ QALIR — önizləmə əlavə
// imkandır, yeganə yol deyil. Bunu bilmədən "preview var" demək, telefonda
// sınıq bölmə göstərmək olardı.

function href(media: SiteMedia): string | null {
    // YOL QAYDASI. `storage_path` iki mənbədən gələ bilər və ikisi də `/${path}`
    // kimi verilir:
    //
    //   `fixed_data/…` -> image-in içindəki `public/` qovluğu (köhnə repo faylları)
    //   `media/…`      -> yüklənən fayl volume-u, produksiyada onu CADDY verir
    //
    // ⚠️ `encodeURI` MÜTLƏQDİR. 0018-ə qədər mənbə fayllarının adlarında boşluq,
    // mötərizə və azərbaycanca hərflər vardı — ölçüldü, məsələn:
    //
    //     fixed_data/experience/buta_group/internship_Buta Group Hümbət Camalov (1).pdf
    //
    // Kodlaşdırılmasa brauzer bunu yanlış ünvana çevirir və fayl 404 qaytarır.
    // `fixed_data/` adları indi təmizdir, amma paneldən yüklənən faylın adı belə
    // ola bilər — qayda qalır.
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

function caption(entry: SiteMedia): string {
    return entry.title
        ?? entry.storagePath?.split('/').pop()
        ?? entry.externalUrl
        ?? '';
}

/** Şəkillər: yan-yana, klikləyəndə tam ölçüdə açılır. */
function ImageGrid({ items }: { items: { entry: SiteMedia; url: string }[] }) {
    return (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {items.map(({ entry, url }) => (
                <li key={entry.id}>
                    <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="group block overflow-hidden rounded border border-rule bg-paper-raised"
                    >
                        {/* `<img>`, `next/image` deyil: mənbələrin bir hissəsi
                            xarici domendədir (`raw.githubusercontent.com`) və
                            onları optimallaşdırmaq üçün hər domeni
                            `next.config` -də ağ siyahıya salmaq lazım gələrdi.
                            Qazanc yoxdur — bunlar kiçik loqolardır. */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={url}
                            alt={caption(entry)}
                            loading="lazy"
                            className="h-28 w-full bg-paper object-contain p-3 transition-transform duration-200 group-hover:scale-105"
                        />
                        <span className="block truncate border-t border-rule px-2 py-1.5 text-xs text-ink-muted transition-colors group-hover:text-accent">
                            {caption(entry)}
                        </span>
                    </a>
                </li>
            ))}
        </ul>
    );
}

/** PDF: bir sətir + açılan önizləmə. */
function PdfRow({ entry, url }: { entry: SiteMedia; url: string }) {
    return (
        <details className="group border-b border-rule last:border-0">
            <summary className="flex cursor-pointer list-none items-center gap-3 py-3 text-sm">
                <span className="chip shrink-0">PDF</span>
                <span className="min-w-0 flex-1 truncate text-ink-muted transition-colors group-hover:text-accent">
                    {caption(entry)}
                </span>

                {/* Yükləmə linki önizləmədən AYRIDIR və həmişə görünür —
                    yuxarıdakı xəbərdarlığa bax. `<summary>`-nin içində link
                    olması normaldır; klik `<details>`-ə çatmır. */}
                <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 text-xs text-ink-faint underline underline-offset-4 hover:text-accent"
                >
                    ↗
                </a>
                <span aria-hidden className="shrink-0 text-ink-faint transition-transform group-open:rotate-90">
                    ›
                </span>
            </summary>

            <div className="pb-4">
                <iframe
                    // ⚠️ `#view=Fit`, `FitH` DEYİL — ölçüldü. `FitH` yalnız ENİ
                    // sığdırır və sertifikat kimi eninə sənədlər çərçivədən
                    // kənara çıxırdı (Edge-də görüntü alındı). `Fit` bütün
                    // səhifəni sığdırır, yəni önizləmə həqiqətən önizləmədir.
                    src={`${url}#view=Fit`}
                    title={caption(entry)}
                    className="h-[30rem] w-full rounded border border-rule bg-paper-raised"
                />
            </div>
        </details>
    );
}

export default function MediaLinks({
    media,
    title,
}: {
    media: SiteMedia[];
    title: string;
}) {
    if (media.length === 0) return null;

    // Hədəfi olmayan sətirlər (nə fayl, nə link) BURADA atılır — aşağıdakı üç
    // budağın hər birində ayrıca yoxlamaq lazım gəlməsin deyə.
    const usable = media
        .map((entry) => ({ entry, url: href(entry) }))
        .filter((row): row is { entry: SiteMedia; url: string } => Boolean(row.url));

    const images = usable.filter((r) => r.entry.kind === 'image');
    const pdfs = usable.filter((r) => r.entry.kind === 'pdf');
    const rest = usable.filter((r) => r.entry.kind !== 'image' && r.entry.kind !== 'pdf');

    if (usable.length === 0) return null;

    return (
        <section>
            <h2 className="display mb-4 border-b border-rule pb-2 text-lg text-ink">{title}</h2>

            <div className="space-y-5">
                {images.length > 0 && <ImageGrid items={images} />}

                {pdfs.length > 0 && (
                    <div>
                        {pdfs.map(({ entry, url }) => (
                            <PdfRow key={entry.id} entry={entry} url={url} />
                        ))}
                    </div>
                )}

                {rest.length > 0 && (
                    <ul className="divide-y divide-rule">
                        {rest.map(({ entry, url }) => (
                            <li key={entry.id}>
                                <a
                                    href={url}
                                    // Xarici linklər yeni tabda açılır, öz
                                    // fayllarımız da (videoya baxıb geri
                                    // qayıtmaq üçün səhifəni itirmək lazım
                                    // deyil).
                                    target="_blank"
                                    rel={entry.externalUrl ? 'noopener noreferrer' : undefined}
                                    className="group flex items-center gap-3 py-3 text-sm"
                                >
                                    <span className="chip shrink-0">{KIND_LABEL[entry.kind]}</span>
                                    <span className="min-w-0 flex-1 truncate text-ink-muted transition-colors group-hover:text-accent">
                                        {caption(entry)}
                                    </span>
                                    <span aria-hidden className="text-ink-faint transition-transform group-hover:translate-x-0.5">
                                        ↗
                                    </span>
                                </a>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
}
