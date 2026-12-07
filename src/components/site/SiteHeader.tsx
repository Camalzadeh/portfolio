'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import CommandSearch from '@/components/site/CommandSearch';
import Logo from '@/components/site/Logo';
import { LANG_COOKIE, type Lang } from '@/lib/lang-shared';

// Saytın brauzerə gedən İKİ komponentindən biri (digəri axtarış paneli).
//
// Mətnlər PROP kimi gəlir, `useLanguage()` ilə yox. Səbəb: tərcümə artıq
// serverdə həll olunur, yəni bütün lüğəti brauzerə göndərməyin mənası
// yoxdur — bura yalnız ekranda görünən səkkiz söz düşür.
export interface HeaderLabels {
    work: string;
    experience: string;
    academic: string;
    sites: string;
    cv: string;
    search: string;
    theme: string;
    language: string;
    menu: string;
    close: string;
    searchPlaceholder: string;
    searchHint: string;
    searchEmpty: string;
    searchError: string;
    searchNavigate: string;
    searchSelect: string;
    searchMatchedTag: string;
}

// Naviqasiya. `/cv` BURADADIR, `/#cv` deyil — əvvəl başlıqdakı CV düyməsi ana
// səhifənin bir bölməsinə sürüşdürürdü, yəni başqa səhifədən basanda əvvəl
// ana səhifə yüklənirdi. İndi CV-nin öz səhifəsi var (bütün variantlar orada).
const NAV = [
    { href: '/projects', key: 'work' as const },
    { href: '/experience', key: 'experience' as const },
    { href: '/academic', key: 'academic' as const },
    { href: '/sites', key: 'sites' as const },
    { href: '/cv', key: 'cv' as const },
];

export default function SiteHeader({ labels, lang }: { labels: HeaderLabels; lang: Lang }) {
    const pathname = usePathname();
    const router = useRouter();

    const [menuOpen, setMenuOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [theme, setTheme] = useState<'light' | 'dark'>('light');

    // Düymənin nəyi göstərəcəyini bilmək üçün atribut oxunur. Rəngi onsuz da
    // `layout.tsx`-dəki sinxron skript qoyub — bura yalnız ikonu düzəldir.
    useEffect(() => {
        const attr = document.documentElement.getAttribute('data-theme');
        if (attr === 'dark' || attr === 'light') setTheme(attr);
        else setTheme(window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    }, []);

    // Menyu səhifə dəyişəndə BAĞLANMALIDIR. Açıq qalması mobil cihazda
    // "link işləmir" kimi görünür — səhifə arxada dəyişir, ekranda menyu qalır.
    useEffect(() => {
        setMenuOpen(false);
    }, [pathname]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                setSearchOpen((v) => !v);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    const toggleTheme = () => {
        const next = theme === 'light' ? 'dark' : 'light';
        setTheme(next);
        document.documentElement.setAttribute('data-theme', next);
        try {
            localStorage.setItem('theme', next);
        } catch {
            // Yazıla bilmədisə seçim yalnız bu səhifə üçün qalır.
        }
    };

    // Dil SERVERDƏ həll olunur, ona görə dəyişmək cookie yazmaq + səhifəni
    // yenidən istəməkdir. `router.refresh()` tam yenilənmə deyil: yalnız
    // server komponentlərini yenidən çəkir, sürüşdürmə yeri və fokus qalır.
    const switchLang = (next: Lang) => {
        document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        document.documentElement.lang = next;
        router.refresh();
    };

    const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

    return (
        <>
            <header className="sticky top-0 z-40 border-b border-rule bg-paper/95 backdrop-blur-[2px]">
                <div className="wrap flex h-16 items-center justify-between gap-4">
                    {/* Loqo + ad. `items-center`-dir, `items-baseline` deyil:
                        SVG-nin baseline-ı yoxdur və köhnə düzülüşdə monoqram
                        yazıdan bir neçə piksel aşağı düşürdü. */}
                    <Link href="/" className="group flex items-center gap-2.5">
                        <Logo className="h-6 w-6 shrink-0 text-ink transition-colors group-hover:text-accent" />
                        <span className="display text-lg tracking-tight">Humbat Jamalov</span>
                        <span className="meta ml-1 hidden sm:inline">engineer &amp; researcher</span>
                    </Link>

                    <nav className="hidden items-center gap-1 md:flex">
                        {NAV.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={
                                    'rounded-sm px-3 py-1.5 text-sm transition-colors '
                                    + (isActive(item.href)
                                        ? 'text-accent'
                                        : 'text-ink-muted hover:text-ink')
                                }
                            >
                                {labels[item.key]}
                            </Link>
                        ))}
                    </nav>

                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={() => setSearchOpen(true)}
                            aria-label={labels.search}
                            className="flex items-center gap-2 rounded-sm border border-rule px-2.5 py-1.5 text-ink-faint transition-colors hover:border-rule-strong hover:text-ink"
                        >
                            <SearchIcon />
                            {/* Qısayol yalnız klaviaturası olan ekranda göstərilir. */}
                            <span className="meta hidden lg:inline">⌘K</span>
                        </button>

                        {/* Dil düyməsi İKİ DİLİ DƏ göstərir, aktiv olanı
                            vurğulayır. Tək hərfli keçid düyməsi ("AZ") hansının
                            hazırkı, hansının hədəf olduğunu bildirmir. */}
                        <div
                            className="ml-1 hidden items-center rounded-sm border border-rule sm:flex"
                            role="group"
                            aria-label={labels.language}
                        >
                            {(['en', 'az'] as const).map((code) => (
                                <button
                                    key={code}
                                    type="button"
                                    onClick={() => switchLang(code)}
                                    aria-pressed={lang === code}
                                    className={
                                        'px-2 py-1.5 font-mono text-[0.6875rem] uppercase transition-colors '
                                        + (lang === code
                                            ? 'text-accent'
                                            : 'text-ink-faint hover:text-ink')
                                    }
                                >
                                    {code}
                                </button>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={toggleTheme}
                            aria-label={labels.theme}
                            className="rounded-sm border border-transparent p-2 text-ink-faint transition-colors hover:text-ink"
                        >
                            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
                        </button>

                        <button
                            type="button"
                            onClick={() => setMenuOpen((v) => !v)}
                            aria-label={menuOpen ? labels.close : labels.menu}
                            aria-expanded={menuOpen}
                            className="rounded-sm border border-transparent p-2 text-ink-faint transition-colors hover:text-ink md:hidden"
                        >
                            {menuOpen ? <CloseIcon /> : <MenuIcon />}
                        </button>
                    </div>
                </div>

                {menuOpen && (
                    <nav className="border-t border-rule bg-paper md:hidden">
                        <div className="wrap flex flex-col py-2">
                            {NAV.map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={
                                        'border-b border-rule py-3 text-sm last:border-0 '
                                        + (isActive(item.href) ? 'text-accent' : 'text-ink')
                                    }
                                >
                                    {labels[item.key]}
                                </Link>
                            ))}
                            <div className="flex items-center gap-2 border-t border-rule py-3 sm:hidden">
                                <span className="meta">{labels.language}</span>
                                {(['en', 'az'] as const).map((code) => (
                                    <button
                                        key={code}
                                        type="button"
                                        onClick={() => switchLang(code)}
                                        aria-pressed={lang === code}
                                        className={
                                            'font-mono text-xs uppercase '
                                            + (lang === code ? 'text-accent' : 'text-ink-faint')
                                        }
                                    >
                                        {code}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </nav>
                )}
            </header>

            <CommandSearch
                open={searchOpen}
                onClose={() => setSearchOpen(false)}
                labels={{
                    placeholder: labels.searchPlaceholder,
                    hint: labels.searchHint,
                    empty: labels.searchEmpty,
                    error: labels.searchError,
                    navigate: labels.searchNavigate,
                    select: labels.searchSelect,
                    matchedTag: labels.searchMatchedTag,
                }}
            />
        </>
    );
}

// İkonlar sətir içindədir, `lucide-react`-dən gəlmir.
//
// Ölçüldü: köhnə saytın JS-inin böyük hissəsi `framer-motion` + `lucide`
// idi. Burada altı ikon lazımdır və hər biri bir `path`-dir; onlar üçün
// kitabxana gətirmək, ağacı silkələməyən bir paketi hər səhifəyə daşımaq
// deməkdir.
const ICON = {
    width: 16,
    height: 16,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
};

function SearchIcon() {
    return (
        <svg {...ICON}>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
        </svg>
    );
}

function MoonIcon() {
    return (
        <svg {...ICON}>
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
        </svg>
    );
}

function SunIcon() {
    return (
        <svg {...ICON}>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
    );
}

function MenuIcon() {
    return (
        <svg {...ICON}>
            <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
    );
}

function CloseIcon() {
    return (
        <svg {...ICON}>
            <path d="M6 6l12 12M18 6L6 18" />
        </svg>
    );
}
