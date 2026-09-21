import type { Metadata } from 'next';

import CredentialArchive, { type Filters } from '@/components/site/CredentialArchive';
import SectionHead from '@/components/site/SectionHead';
import { getTranslator } from '@/lib/lang';
import { getCredentials } from '@/lib/site-data';

// Akademik arxiv. Süzgəclər URL-dədir, ona görə səhifə tam server
// komponentidir — brauzerə buradan JS getmir.

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t('arch.title'), description: t('arch.lede') };
}

export default async function AcademicPage({
    searchParams,
}: {
    searchParams: Promise<Filters>;
}) {
    const [{ lang, t }, archive, filters] = await Promise.all([
        getTranslator(),
        getCredentials(),
        searchParams,
    ]);

    return (
        <section className="wrap py-16 sm:py-20">
            <SectionHead
                eyebrow={`${archive.items.length}`}
                title={t('arch.title')}
                lede={t('arch.lede')}
            />

            <CredentialArchive
                archive={archive}
                filters={filters}
                basePath="/academic"
                lang={lang}
                t={t}
            />
        </section>
    );
}
