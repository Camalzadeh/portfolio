import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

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

    if (!item || item.type !== 'experience') notFound();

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
