import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import ItemDetail from '@/components/site/ItemDetail';
import { getLang, getTranslator } from '@/lib/lang';
import { cardText, getItem, getSiblings } from '@/lib/site-data';

// Bir layihənin səhifəsi.
//
// ⚠️ MÖVCUD OLMAYAN SƏHİFƏ HƏQİQİ 404 QAYTARIR. Köhnə saytda bu səhifə
// "Project Not Found" yazısını 200 STATUSU ilə verirdi — yəni axtarış motoru
// üçün o ünvan mövcud sayılırdı və indekslənirdi. `notFound()` Next-in 404
// cavabını qaytarır.

interface Props {
    params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { id } = await params;
    const item = await getItem(id, await getLang());
    if (!item || item.type !== 'project') return { title: 'Not found' };

    return {
        title: item.title,
        description: cardText(item) || undefined,
    };
}

export default async function ProjectPage({ params }: Props) {
    const { id } = await params;
    const { lang, t } = await getTranslator();
    const item = await getItem(id, lang);

    // Növ də yoxlanılır: `/projects/<akademik-element>` ünvanı bu səhifəni
    // açmamalıdır, yoxsa eyni element iki ayrı ünvanda görünər.
    if (!item || item.type !== 'project') notFound();

    const siblings = await getSiblings('project', item.id, lang);

    return (
        <ItemDetail
            item={item}
            siblings={siblings}
            backHref="/projects"
            backLabel={t('work.title')}
            lang={lang}
            t={t}
        />
    );
}
