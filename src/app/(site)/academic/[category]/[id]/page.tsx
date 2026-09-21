import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';

import ItemDetail from '@/components/site/ItemDetail';
import { getTranslator } from '@/lib/lang';
import { cardText, getItem, getSiblings, itemHref } from '@/lib/site-data';

// Bir akademik qeydin səhifəsi.
//
// BU SƏHİFƏ ƏVVƏL YOX İDİ. 27 akademik element yalnız kateqoriya siyahısında,
// sorğu parametri ilə açılan panel kimi görünürdü (`/academic/courses?id=…`).
// Nəticədə:
//
//   * tövsiyə məktubunun və ya sertifikatın PAYLAŞILA BİLƏN ünvanı yox idi —
//     halbuki müraciətdə göndəriləcək şey məhz odur;
//   * axtarış motoru onları ayrıca səhifə kimi görmürdü;
//   * axtarış nəticəsi siyahıya aparırdı, elementə yox.

interface Props {
    params: Promise<{ category: string; id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { id } = await params;
    const item = await getItem(id);
    if (!item || item.type !== 'academic') return { title: 'Not found' };

    return { title: item.title, description: cardText(item) || undefined };
}

export default async function AcademicItemPage({ params }: Props) {
    const { category, id } = await params;
    const [{ lang, t }, item] = await Promise.all([getTranslator(), getItem(id)]);

    if (!item || item.type !== 'academic') notFound();

    // Kateqoriya URL-in bir hissəsidir, yəni eyni element YANLIŞ kateqoriya
    // altında da açıla bilərdi (`/academic/courses/oracle`, halbuki `oracle`
    // sertifikatdır). Bu, eyni məzmunun bir neçə ünvanda görünməsi deməkdir.
    // Düzgün ünvana yönləndirilir.
    const canonical = itemHref(item.type, item.id, item.subtype);
    if (category !== (item.subtype ?? 'other')) permanentRedirect(canonical);

    const siblings = await getSiblings('academic', item.id);

    return (
        <ItemDetail
            item={item}
            siblings={siblings}
            backHref={`/academic?cat=${encodeURIComponent(item.subtype ?? '')}`}
            backLabel={t('arch.title')}
            lang={lang}
            t={t}
        />
    );
}
