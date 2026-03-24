"use client";
import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, Command, ArrowRight, Zap, Target, BookOpen, Terminal } from "lucide-react";
import Link from "next/link";
import portfolioData from "@/data/portfolio.json";

interface SearchResult {
    id: string;
    title: string;
    description: string;
    category: 'experience' | 'projects' | 'academic';
    path: string;
    topics?: string[];
}

export default function SearchModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
    const [query, setQuery] = useState("");

    // Aggregate all searchable items
    const allItems = useMemo(() => {
        const results: SearchResult[] = [];

        // Experience
        (portfolioData.experience?.items || []).forEach((item: any) => {
            results.push({
                id: item.id,
                title: item.title,
                description: item.description,
                category: 'experience',
                path: `/experience?id=${item.id}`,
                topics: item.topics
            });
        });

        // Projects
        (portfolioData.projects?.items || []).forEach((item: any) => {
            results.push({
                id: item.id,
                title: item.title,
                description: item.description,
                category: 'projects',
                path: `/projects/${item.id}`,
                topics: item.topics
            });
        });

        // Academic
        (portfolioData.academic?.categories || []).forEach((cat: any) => {
            (cat.items || []).forEach((item: any) => {
                results.push({
                    id: item.id,
                    title: item.title,
                    description: item.description,
                    category: 'academic',
                    path: `/academic/${cat.id}?id=${item.id}`,
                    topics: item.topics
                });
            });
        });

        return results;
    }, []);

    const filteredResults = useMemo(() => {
        if (query.length < 2) return [];
        const q = query.toLowerCase();
        return allItems.filter(item => 
            item.title.toLowerCase().includes(q) || 
            item.description.toLowerCase().includes(q) ||
            item.topics?.some(t => t.toLowerCase().includes(q))
        ).slice(0, 8);
    }, [query, allItems]);

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                onClose(); // This might toggle if called in parent, but here we just handle close with ESC
            }
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [onClose]);

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[3000] flex items-start justify-center pt-[10vh] px-4 backdrop-blur-xl bg-background/40">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/60"
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: -20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -20 }}
                        className="relative w-full max-w-2xl overflow-hidden rounded-[32px] border border-white/10 bg-surface shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] flex flex-col"
                    >
                        {/* Search Input */}
                        <div className="relative flex items-center p-6 border-b border-white/5">
                            <Search className="absolute left-10 text-text-secondary opacity-40" size={20} />
                            <input
                                autoFocus
                                type="text"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Search projects, stack, or experience..."
                                className="w-full bg-white/5 rounded-2xl py-4 pl-14 pr-24 text-lg font-bold text-text-primary placeholder:text-text-secondary placeholder:opacity-40 focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all border border-transparent focus:border-accent/20"
                            />
                            <div className="absolute right-10 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 opacity-60">
                                <Command size={12} />
                                <span className="text-[0.6rem] font-black uppercase tracking-widest text-text-secondary">ESC</span>
                            </div>
                        </div>

                        {/* Results */}
                        <div className="flex-1 overflow-y-auto max-h-[60vh] p-6 scrollbar-none">
                            {query.length < 2 ? (
                                <div className="py-12 flex flex-col items-center justify-center opacity-30 text-center">
                                    <div className="h-16 w-16 flex items-center justify-center rounded-2xl bg-white/5 mb-6">
                                        <Zap size={32} />
                                    </div>
                                    <p className="font-heading text-lg font-black uppercase tracking-[4px]">Type to find anything</p>
                                    <p className="text-sm mt-2">Search across projects, technical background and focus areas</p>
                                </div>
                            ) : filteredResults.length > 0 ? (
                                <div className="space-y-2">
                                    {filteredResults.map((result, i) => (
                                        <Link
                                            key={`${result.category}-${result.id}`}
                                            href={result.path}
                                            onClick={onClose}
                                            className="group flex items-center justify-between p-5 rounded-2xl bg-white/[0.02] border border-white/5 hover:border-accent/30 hover:bg-accent/5 transition-all active:scale-[0.98]"
                                        >
                                            <div className="flex items-center gap-5 overflow-hidden">
                                                <div className={`h-12 w-12 shrink-0 flex items-center justify-center rounded-xl bg-white/5 transition-colors group-hover:bg-accent group-hover:text-black`}>
                                                    {result.category === 'projects' ? <Zap size={20} /> : result.category === 'experience' ? <Target size={20} /> : <BookOpen size={20} />}
                                                </div>
                                                <div className="overflow-hidden">
                                                    <div className="flex items-center gap-3 mb-1">
                                                        <span className="text-[0.6rem] font-black uppercase tracking-widest text-accent">{result.category}</span>
                                                        <div className="h-1 w-1 rounded-full bg-white/20" />
                                                        <span className="text-[0.6rem] font-black uppercase tracking-widest text-text-secondary opacity-40">Entry {i+1}</span>
                                                    </div>
                                                    <h4 className="text-base font-bold text-text-primary group-hover:text-accent transition-colors line-clamp-1">{result.title}</h4>
                                                </div>
                                            </div>
                                            <ArrowRight size={18} className="text-text-secondary opacity-0 -translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                                        </Link>
                                    ))}
                                </div>
                            ) : (
                                <div className="py-12 flex flex-col items-center justify-center opacity-30 text-center">
                                    <div className="h-16 w-16 flex items-center justify-center rounded-2xl bg-red-500/10 text-red-500 mb-6">
                                        <Terminal size={32} />
                                    </div>
                                    <p className="font-heading text-lg font-black uppercase tracking-[4px]">No results found</p>
                                    <p className="text-sm mt-2">Try a different keyword or check spelling</p>
                                </div>
                            )}
                        </div>

                        {/* Search Footer */}
                        <div className="p-4 bg-white/[0.02] border-t border-white/5 flex items-center justify-center gap-8 text-[0.6rem] font-black uppercase tracking-widest text-text-secondary opacity-40">
                             <div className="flex items-center gap-2"><ArrowRight className="rotate-90" size={10} /><span>Navigate</span></div>
                             <div className="flex items-center gap-2"><Command size={10} /><span>Enter</span><span>to View</span></div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
