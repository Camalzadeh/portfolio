'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Panelin yeganə müştəri komponenti — və yalnız bir işə görə: hansı bölmədə
// olduğunu göstərmək. Serverdə `pathname` yoxdur, ona görə bunu server
// komponenti kimi yazmaq mümkün deyil.
//
// Panelin qalan hissəsində `"use client"` YOXDUR: formalar native HTML
// formalarıdır və birbaşa server action çağırırlar.
const LINKS = [
    { href: '/admin', label: 'İcmal', exact: true },
    { href: '/admin/items', label: 'Elementlər' },
    { href: '/admin/tags', label: 'Teqlər' },
    { href: '/admin/translations', label: 'Tərcümələr' },
    { href: '/admin/settings', label: 'Parametrlər' },
];

export default function AdminNav() {
    const pathname = usePathname();

    return (
        <nav className="flex flex-wrap gap-1">
            {LINKS.map((link) => {
                const active = link.exact ? pathname === link.href : pathname.startsWith(link.href);
                return (
                    <Link
                        key={link.href}
                        href={link.href}
                        className={
                            'rounded-md px-3 py-1.5 text-sm font-medium transition-colors ' +
                            (active
                                ? 'bg-surface-hover text-text-primary'
                                : 'text-text-secondary hover:text-text-primary')
                        }
                    >
                        {link.label}
                    </Link>
                );
            })}
        </nav>
    );
}
