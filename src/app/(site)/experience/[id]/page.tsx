import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';

import ItemDetail from '@/components/site/ItemDetail';
import { getLang, getTranslator } from '@/lib/lang';
import { cardText, detailString, getItem, getSiblings } from '@/lib/site-data';

// Bir təcrübə qeydinin səhifəsi.
//
// Bu ünvan ƏVVƏL DƏ VAR İDİ, amma naviqasiya ora getmirdi: siyahı
// `/experience?id=…` sorğu parametri ilə açılırdı, yəni element paylaşıla
// bilən öz ünvanına malik deyildi və axtarış nəticəsi siyahıya düşürdü.
// `itemHref()` indi hamısını həqiqi ünvana yönəldir.

interface Props {
    params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { id } = await params;
    const item = await getItem(id, await getLang());
    if (!item || item.type !== 'experience') return { title: 'Not found' };

    const role = detailString(item.details, 'position');
    const org = detailString(item.details, 'organization');

    return {
        title: [role ?? item.title, org].filter(Boolean).join(' · '),
        description: cardText(item) || undefined,
    };
}

export default async function ExperienceItemPage({ params }: Props) {
    const { id } = await params;
    const { lang, t } = await getTranslator();
    const item = await getItem(id, lang);

    // 0013 dörd qeydi (hakatonlar, Startup School, IsDB) Təcrübədən
    // «Achievements & Activities»-ə köçürdü. Köhnə ünvan paylaşılıb və
    // axtarış motorunda ola bilər — 404 əvəzinə yeni yerinə 308.
    if (item && item.type !== 'experience') permanentRedirect(item.href);
    if (!item) notFound();

    const siblings = await getSiblings('experience', item.id, lang);

    return (
        <ItemDetail
            item={item}
            siblings={siblings}
            backHref="/experience"
            backLabel={t('exp.title')}
            lang={lang}
            t={t}
        />
    );
}
