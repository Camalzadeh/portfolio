import Link from 'next/link';

import type { Translate } from '@/lib/lang';
import type { SiteSettings } from '@/lib/site-settings';

// Alt hissə. SERVER komponentidir — burada brauzerə heç nə getmir.
//
// Sosial linklər `settings` cədvəlindən gəlir və HƏR SAHƏ İSTƏYƏ BAĞLIDIR:
// parametr paneldən silinə bilər, və silinmiş link saytı sındırmamalıdır,
// sadəcə o sətir görünməməlidir.
export default function SiteFooter({
    settings,
    t,
}: {
    settings: SiteSettings;
    t: Translate;
}) {
    const links = [
        settings.socials.github && { label: 'GitHub', href: settings.socials.github },
        settings.socials.linkedin && { label: 'LinkedIn', href: settings.socials.linkedin },
        settings.socials.scholar && { label: 'Google Scholar', href: settings.socials.scholar },
        settings.socials.orcid && { label: 'ORCID', href: settings.socials.orcid },
        settings.socials.researchgate && { label: 'ResearchGate', href: settings.socials.researchgate },
        settings.socials.email && { label: 'Email', href: `mailto:${settings.socials.email}` },
    ].filter((v): v is { label: string; href: string } => Boolean(v));

    return (
        <footer className="rule-top mt-24">
            <div className="wrap flex flex-col gap-8 py-12 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <p className="display text-lg text-ink">Humbat Jamalov</p>
                    <p className="meta mt-2">{t('hero.role')}</p>
                </div>

                <nav className="flex flex-col gap-2 text-sm">
                    <Link href="/projects" className="text-ink-muted transition-colors hover:text-accent">
                        {t('nav.work')}
                    </Link>
                    <Link href="/experience" className="text-ink-muted transition-colors hover:text-accent">
                        {t('nav.experience')}
                    </Link>
                    <Link href="/academic" className="text-ink-muted transition-colors hover:text-accent">
                        {t('nav.academic')}
                    </Link>
                </nav>

                {links.length > 0 && (
                    <nav className="flex flex-col gap-2 text-sm">
                        {links.map((link) => (
                            <a
                                key={link.label}
                                href={link.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-ink-muted transition-colors hover:text-accent"
                            >
                                {link.label} ↗
                            </a>
                        ))}
                    </nav>
                )}
            </div>

            <div className="wrap border-t border-rule py-6">
                <p className="meta">
                    © {new Date().getFullYear()} · {t('footer.built')}
                </p>
            </div>
        </footer>
    );
}
