'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

// Axtarış paneli.
//
// KÖHNƏ `SearchModal`-DAN FƏRQLƏR
//
// 1. KLAVİATURA İŞLƏYİR. Köhnə variantda ox düymələri heç nə etmirdi, Enter
//    heç nəyi açmırdı, `⌘K` isə paneli AÇIQ ikən onu bağlamağa çalışırdı —
//    altbilgidə "Enter to View" yazılsa da, o davranış yazılmamışdı.
//
// 2. GEDİŞDƏ OLAN SORĞU LƏĞV OLUNUR. Köhnə variant hər sorğunun cavabını
//    olduğu kimi qəbul edirdi, yəni şəbəkə yavaş olanda KÖHNƏ sorğunun cavabı
//    yenisinin üstünə düşə bilirdi ("ab" nəticəsi "abcd" yazılandan sonra
//    gəlir). `AbortController` bunu bağlayır.
//
// 3. SƏHV VƏZİYYƏTİ AYRILIR. Köhnədə şəbəkə xətası da, nəticəsiz sorğu da
//    eyni "No results found" ekranını verirdi — yəni baza düşəndə sayt
//    "heç nə tapılmadı" deyirdi.
//
// 4. `framer-motion` işlənmir. Açılış CSS keçididir.

interface Hit {
    id: string;
    title: string;
    snippet: string;
    type: 'project' | 'experience' | 'academic';
    subtype: string | null;
    href: string;
    matchedTags: string[];
}

interface Labels {
    placeholder: string;
    hint: string;
    empty: string;
    error: string;
    navigate: string;
    select: string;
    matchedTag: string;
}

type State =
    | { kind: 'idle' }
    | { kind: 'loading' }
    | { kind: 'ok'; hits: Hit[] }
    | { kind: 'error' };

export default function CommandSearch({
    open,
    onClose,
    labels,
}: {
    open: boolean;
    onClose: () => void;
    labels: Labels;
}) {
    const router = useRouter();
    const [query, setQuery] = useState('');
    const [state, setState] = useState<State>({ kind: 'idle' });
    const [cursor, setCursor] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);

    // Panel bağlananda vəziyyət sıfırlanır. Olmasa, ikinci açılışda köhnə
    // sorğu və köhnə nəticələr görünərdi.
    useEffect(() => {
        if (!open) {
            setQuery('');
            setState({ kind: 'idle' });
            setCursor(0);
            return;
        }
        inputRef.current?.focus();
    }, [open]);

    // Panel açıqkən arxa fon sürüşməməlidir.
    useEffect(() => {
        if (!open) return;
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = previous; };
    }, [open]);

    useEffect(() => {
        const term = query.trim();
        if (term.length < 2) {
            setState({ kind: 'idle' });
            return;
        }

        const controller = new AbortController();
        // 200 ms yazı sürətinin altındadır: istifadəçi gecikməni hiss etmir,
        // amma "portfolio" yazmaq doqquz sorğu yox, bir sorğu olur.
        const timer = setTimeout(async () => {
            setState({ kind: 'loading' });
            try {
                const res = await fetch(
                    `/api/search?q=${encodeURIComponent(term)}`,
                    { signal: controller.signal },
                );
                const data = await res.json();
                if (data.error) setState({ kind: 'error' });
                else setState({ kind: 'ok', hits: data.results ?? [] });
                setCursor(0);
            } catch (err) {
                // Ləğv edilmiş sorğu xəta deyil — istifadəçi sadəcə yazmağa
                // davam edib. Onu səhv kimi göstərmək ekranı titrədərdi.
                if ((err as Error)?.name === 'AbortError') return;
                setState({ kind: 'error' });
            }
        }, 200);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query]);

    const hits = state.kind === 'ok' ? state.hits : [];

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            onClose();
            return;
        }
        if (hits.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setCursor((c) => (c + 1) % hits.length);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setCursor((c) => (c - 1 + hits.length) % hits.length);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const hit = hits[cursor];
            if (hit) {
                onClose();
                router.push(hit.href);
            }
        }
    };

    // Seçilmiş sətir siyahıdan kənara çıxanda görünən sahəyə gətirilir.
    useEffect(() => {
        listRef.current
            ?.querySelector('[data-active="true"]')
            ?.scrollIntoView({ block: 'nearest' });
    }, [cursor]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
            role="dialog"
            aria-modal="true"
            aria-label={labels.placeholder}
        >
            <button
                type="button"
                aria-hidden
                tabIndex={-1}
                onClick={onClose}
                className="absolute inset-0 cursor-default bg-ink/30"
            />

            <div
                onKeyDown={onKeyDown}
                className="relative flex w-full max-w-xl flex-col overflow-hidden rounded border border-rule-strong bg-paper-raised shadow-card"
            >
                <div className="flex items-center gap-3 border-b border-rule px-4">
                    <span className="text-ink-faint" aria-hidden>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                            <circle cx="11" cy="11" r="7" />
                            <path d="m20 20-3.5-3.5" />
                        </svg>
                    </span>
                    <input
                        ref={inputRef}
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={labels.placeholder}
                        aria-label={labels.placeholder}
                        className="w-full bg-transparent py-4 text-base text-ink outline-none placeholder:text-ink-faint"
                    />
                    {state.kind === 'loading' && (
                        <span className="meta" aria-live="polite">…</span>
                    )}
                </div>

                <div ref={listRef} className="max-h-[52vh] overflow-y-auto">
                    {state.kind === 'idle' && (
                        <p className="px-4 py-10 text-center text-sm text-ink-faint">{labels.hint}</p>
                    )}

                    {state.kind === 'error' && (
                        <p className="px-4 py-10 text-center text-sm text-warn">{labels.error}</p>
                    )}

                    {state.kind === 'ok' && hits.length === 0 && (
                        <p className="px-4 py-10 text-center text-sm text-ink-faint">{labels.empty}</p>
                    )}

                    {hits.map((hit, i) => (
                        <button
                            key={hit.id}
                            type="button"
                            data-active={i === cursor}
                            onMouseEnter={() => setCursor(i)}
                            onClick={() => { onClose(); router.push(hit.href); }}
                            className={
                                'flex w-full flex-col gap-1 border-b border-rule px-4 py-3 text-left last:border-0 '
                                + (i === cursor ? 'bg-paper-sunken' : '')
                            }
                        >
                            <div className="flex items-baseline justify-between gap-3">
                                <span className="truncate text-sm font-medium text-ink">{hit.title}</span>
                                <span className="meta shrink-0">{hit.subtype ?? hit.type}</span>
                            </div>
                            {hit.snippet && (
                                <span className="line-clamp-1 text-xs text-ink-muted">{hit.snippet}</span>
                            )}
                            {hit.matchedTags.length > 0 && (
                                <span className="meta text-accent">
                                    {labels.matchedTag}: {hit.matchedTags.slice(0, 4).join(' · ')}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-4 border-t border-rule px-4 py-2">
                    <span className="meta">↑↓ {labels.navigate}</span>
                    <span className="meta">↵ {labels.select}</span>
                    <span className="meta ml-auto">esc</span>
                </div>
            </div>
        </div>
    );
}
