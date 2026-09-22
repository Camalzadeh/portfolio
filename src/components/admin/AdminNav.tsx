'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Panelin yeganə müştəri komponenti — və yalnız bir işə görə: hansı bölmədə
// olduğunu göstərmək. Serverdə `pathname` yoxdur, ona görə bunu server
// komponenti kimi yazmaq mümkün deyil.
//
// Panelin qalan hissəsində `"use client"` YOXDUR: formalar native HTML
// formalarıdır və birbaşa server action çağırırlar.
//
// NİŞANLAR. Hər bölmənin yanındakı rəqəm "burada gözləyən iş var" deməkdir,
// ümumi say yox. Sıfırdırsa nişan ÇIXMIR — həmişə görünən boş sayğac bir
// həftədən sonra oxunmur. Rəqəmlər layout-da, bir sorğuda hesablanır.
export interface NavBadges {
    drafts: number;
    uncategorizedTags: number;
    itemsMissingAz: number;
    keysMissingAz: number;
}

export default function AdminNav({ badges }: { badges: NavBadges }) {
    const pathname = usePathname();

    const links: {
        href: string;
        label: string;
        exact?: boolean;
        badge?: number;
        title?: string;
    }[] = [
        { href: '/admin', label: 'İcmal', exact: true },
        {
            href: '/admin/items',
            label: 'Elementlər',
            badge: badges.drafts,
            title: `${badges.drafts} qaralama`,
        },
        {
            href: '/admin/tags',
            label: 'Teqlər',
            badge: badges.uncategorizedTags,
            title: `${badges.uncategorizedTags} teq kateqoriyasızdır`,
        },
        {
            href: '/admin/translations',
            label: 'Tərcümələr',
            badge: badges.keysMissingAz,
            title: `${badges.keysMissingAz} açarın AZ qarşılığı yoxdur`,
        },
        { href: '/admin/cv', label: 'CV' },
        { href: '/admin/sites', label: 'Saytlar' },
        { href: '/admin/settings', label: 'Parametrlər' },
    ];

    return (
        <nav className="flex flex-col gap-0.5 p-3">
            {links.map((link) => {
                const active = link.exact
                    ? pathname === link.href
                    : pathname.startsWith(link.href);

                return (
                    <Link
                        key={link.href}
                        href={link.href}
                        title={link.badge ? link.title : undefined}
                        className={'adm-navlink' + (active ? ' adm-navlink-active' : '')}
                    >
                        <span>{link.label}</span>
                        {Boolean(link.badge) && (
                            <span className="adm-badge adm-badge-warn">{link.badge}</span>
                        )}
                    </Link>
                );
            })}
        </nav>
    );
}
