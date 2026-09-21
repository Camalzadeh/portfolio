import Link from 'next/link';

import { getTranslator } from '@/lib/lang';

// 404.
//
// Bu fayl `(site)` qrupundadır ki, səhifə saytın başlığı və altbilgisi ilə
// gəlsin — köhnə variantda "Project Not Found" mətni səhifənin ORTASINDA,
// naviqasiyasız və, ən pisi, **200 statusu ilə** görünürdü. `not-found.tsx`
// Next-də həqiqi 404 statusu qaytarır.
export default async function NotFound() {
    const { t } = await getTranslator();

    return (
        <section className="wrap flex min-h-[50vh] flex-col items-start justify-center py-20">
            <p className="meta">404</p>
            <h1 className="display mt-3 text-section text-ink">{t('item.notfound')}</h1>

            <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/" className="btn btn-primary">{t('item.back')}</Link>
                <Link href="/projects" className="btn">{t('nav.work')}</Link>
                <Link href="/academic" className="btn">{t('nav.academic')}</Link>
            </div>
        </section>
    );
}
