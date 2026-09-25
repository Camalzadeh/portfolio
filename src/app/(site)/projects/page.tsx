import type { Metadata } from 'next';

import ItemCard from '@/components/site/ItemCard';
import SectionHead from '@/components/site/SectionHead';
import { getTranslator } from '@/lib/lang';
import { getProjects } from '@/lib/site-data';

// Layihələr siyahısı. SERVER komponentidir.
//
// Köhnə variantda bu səhifə `ProjectsClient`-ə ötürülürdü və orada `useState`
// ilə teq süzgəci vardı — yəni altı element üçün bir müştəri komponenti,
// `framer-motion` animasiyaları və brauzerdə filtrləmə. Altı element filtr
// istəmir; siyahı bir ekrandan azdır.

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t('work.title'), description: t('work.lede') };
}

export default async function ProjectsPage() {
    const { lang, t } = await getTranslator();
    const projects = await getProjects(lang);

    return (
        <section className="wrap py-16 sm:py-20">
            <SectionHead eyebrow={`${projects.length}`} title={t('work.title')} lede={t('work.lede')} />

            <div className="grid gap-4 sm:grid-cols-2">
                {projects.map((item) => (
                    <ItemCard key={item.id} item={item} lang={lang} />
                ))}
            </div>
        </section>
    );
}
