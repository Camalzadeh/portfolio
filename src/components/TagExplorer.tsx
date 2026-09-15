"use client";
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, ChevronRight, Terminal } from 'lucide-react';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';

interface TagExplorerProps {
    selectedTag: any | null;
    setSelectedTag: (tag: any | null) => void;
}

export default function TagExplorer({ selectedTag, setSelectedTag }: TagExplorerProps) {
    const { t } = useLanguage();
    const [matchingItems, setMatchingItems] = useState<any[]>([]);

    // Uyğun elementlər SERVERDƏN gəlir.
    //
    // Əvvəl bu komponent bütün dataset-i `portfolio` prop-u ilə alırdı və
    // brauzerdə süzürdü — yəni panel heç açılmasa da, otuz yeddi elementin
    // hamısı hər səhifədə yüklənirdi. Panel isə cəmi dörd sahə göstərir.
    //
    // İndi sorğu yalnız teqə vurulanda gedir. Akademik alt-kateqoriya da
    // bazadan gəlir; köhnə kod onu `item.path`-i bölərək təxmin edirdi.
    useEffect(() => {
        if (!selectedTag) { setMatchingItems([]); return; }

        let cancelled = false;
        (async () => {
            try {
                const res = await fetch(`/api/items?tag=${encodeURIComponent(selectedTag.id)}`);
                const data = await res.json();
                // Panel bu arada bağlanıbsa və ya başqa teq seçilibsə, gec gələn
                // cavab ekranı əvəz etməsin.
                if (!cancelled) setMatchingItems(data.items ?? []);
            } catch {
                if (!cancelled) setMatchingItems([]);
            }
        })();

        return () => { cancelled = true; };
    }, [selectedTag]);

    const getItemUrl = (item: any) => {
        if (item.category === 'academic') {
            return `/academic/${item.catSubtype}?id=${item.id}`;
        }
        return `/${item.category}?id=${item.id}`;
    };

    return (
        <AnimatePresence mode="wait">
            {selectedTag && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setSelectedTag(null)}
                        className="fixed inset-0 z-[1100] bg-black/60 backdrop-blur-md cursor-pointer pointer-events-auto"
                    />
                    
                    {/* Panel */}
                    <motion.div
                        initial={{ opacity: 0, y: '100%', scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: '100%', scale: 0.98 }}
                        transition={{ 
                            type: "spring", 
                            damping: 25, 
                            stiffness: 220,
                            mass: 0.8
                        }}
                        className="fixed bottom-0 left-0 right-0 z-[1102] flex max-h-[85vh] flex-col overflow-hidden bg-surface border-t border-white/10 rounded-t-[40px] shadow-[0_-20px_100px_rgba(0,0,0,0.5)] md:bottom-12 md:left-1/2 md:right-auto md:w-[95%] md:max-w-2xl md:-translate-x-1/2 md:rounded-[40px] md:border pointer-events-auto"
                    >
                        <div className="relative shrink-0 p-6 md:p-8 md:pb-6">
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-5">
                                    <div className="relative flex h-12 w-12 md:h-14 md:w-14 items-center justify-center rounded-[18px] bg-accent/10 p-3 border border-accent/20 shadow-[0_10px_30px_rgba(var(--accent-color-rgb),0.2)]">
                                        {selectedTag.path ? (
                                            <img src={`/${selectedTag.path}`} alt="" className="h-full w-full object-contain" />
                                        ) : (
                                            <Search size={22} className="text-accent" />
                                        )}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-3 mb-1">
                                            <span className="text-[0.6rem] font-black uppercase tracking-[3px] text-accent/80">{selectedTag.type || 'Skill'}</span>
                                            <div className="h-1 w-1 rounded-full bg-white/20" />
                                            <span className="text-[0.6rem] font-black uppercase tracking-[3px] text-text-secondary opacity-60">
                                                {matchingItems.length} {t('skills.matching_results') || 'Results'}
                                            </span>
                                        </div>
                                        <h3 className="font-heading text-2xl md:text-3xl font-black text-text-primary tracking-tighter">{selectedTag.name}</h3>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setSelectedTag(null)}
                                    className="rounded-full bg-white/5 p-2.5 text-text-secondary transition-all hover:bg-white/10 hover:text-white hover:rotate-90"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                            <div className="mt-6 h-[1px] w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                        </div>

                        <div className="flex-1 overflow-y-auto px-6 pb-12 md:px-12 scrollbar-none">
                            <div className="space-y-4">
                                {matchingItems.length > 0 ? (
                                    matchingItems.map((item: any, i: number) => (
                                        <motion.div
                                            initial={{ opacity: 0, x: -10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: i * 0.05 }}
                                            key={item.id}
                                        >
                                            <Link
                                                href={getItemUrl(item)}
                                                onClick={() => setSelectedTag(null)}
                                                className="group flex items-center justify-between rounded-[28px] border border-white/5 bg-white/[0.02] p-5 md:p-6 transition-all duration-500 hover:scale-[1.02] hover:border-accent/30 hover:bg-accent/[0.03] active:scale-[0.98]"
                                            >
                                                <div className="flex flex-col gap-2 pr-6">
                                                    <div className="flex items-center gap-3">
                                                        <div className="rounded-full bg-accent/10 px-3 py-1 text-[0.6rem] font-black uppercase tracking-widest text-accent">
                                                            {item.category}
                                                        </div>
                                                        {item.catSubtype && (
                                                            <span className="text-[0.65rem] font-bold text-text-secondary opacity-40 uppercase tracking-widest">{item.catSubtype}</span>
                                                        )}
                                                    </div>
                                                    <h4 className="text-xl font-bold text-text-primary transition-colors group-hover:text-accent line-clamp-1">{item.title}</h4>
                                                </div>
                                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/5 text-text-secondary group-hover:bg-accent group-hover:text-black transition-all shadow-sm">
                                                    <ChevronRight size={20} />
                                                </div>
                                            </Link>
                                        </motion.div>
                                    ))
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-20 opacity-30">
                                        <Terminal size={48} className="mb-6" />
                                        <p className="font-heading text-lg font-bold uppercase tracking-[4px] text-center">
                                            {t('skills.no_items') || 'No items found'}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="h-2 w-full bg-gradient-to-r from-transparent via-accent/30 to-transparent" />
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
