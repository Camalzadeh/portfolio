import ServiceWorkerRegistration from '@/components/site/ServiceWorkerRegistration';
import SiteFooter from '@/components/site/SiteFooter';
import SiteHeader from '@/components/site/SiteHeader';
import { getTranslator } from '@/lib/lang';
import { getSettings } from '@/lib/portfolio-data';
import { readSettings } from '@/lib/site-settings';

// Saytın görünən çərçivəsi. Admin paneli bu qrupun XARİCİNDƏDİR, ona görə
// buradakı sorğular və brauzer kodu ora düşmür.
//
// KÖHNƏ LAYOUT-DAN FƏRQ: `Providers` YOXDUR.
//
// Orada üç kontekst vardı — dil, tema, parametrlər — və üçü də "use client"
// idi. Nəticədə səhifənin bütün məzmunu müştəri komponenti olmalı idi
// (`HomeClient`, `ProjectsClient`, `AcademicClient`, …), çünki `t()` yalnız
// brauzerdə işləyirdi.
//
// İndi:
//   * dil serverdə, cookie-dən oxunur (`@/lib/lang`);
//   * tema `<html data-theme>` atributudur və onu `layout.tsx`-dəki sinxron
//     skript boyamadan əvvəl qoyur;
//   * parametrlər prop kimi ötürülür.
//
// Brauzerə gedən yeganə komponent `SiteHeader`-dir (və onun açdığı axtarış
// paneli). Səhifələrin məzmunu serverdə qalır.
export default async function SiteLayout({
    children,
}: Readonly<{ children: React.ReactNode }>) {
    // İkisi paralel gedir: biri o birini gözləməli deyil.
    const [{ lang, t }, rawSettings] = await Promise.all([getTranslator(), getSettings()]);
    const settings = readSettings(rawSettings);

    return (
        <>
            <SiteHeader
                lang={lang}
                labels={{
                    work: t('nav.work'),
                    experience: t('nav.experience'),
                    academic: t('nav.academic'),
                    sites: t('nav.sites'),
                    cv: t('nav.cv'),
                    search: t('nav.search'),
                    theme: t('nav.theme'),
                    language: t('nav.language'),
                    menu: t('nav.menu'),
                    close: t('nav.close'),
                    searchPlaceholder: t('search.placeholder'),
                    searchHint: t('search.hint'),
                    searchEmpty: t('search.empty'),
                    searchError: t('search.error'),
                    searchNavigate: t('search.navigate'),
                    searchSelect: t('search.select'),
                    searchMatchedTag: t('search.matched_tag'),
                }}
            />

            <main className="min-h-screen">{children}</main>

            <SiteFooter settings={settings} t={t} />

            {/* Heç nə render etmir — service worker-i qeydiyyatdan keçirir.
                Panel bu qrupda deyil, yəni ora düşmür. */}
            <ServiceWorkerRegistration />
        </>
    );
}
