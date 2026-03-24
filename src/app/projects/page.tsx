"use client";
import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import data from "@/data/portfolio.json";
import { useLanguage } from "@/context/LanguageContext";
import ProjectGrid from "@/components/ProjectGrid";
import { Zap, Rocket, Terminal, Layers, Globe, Smartphone, Monitor, Gamepad2, Shield } from "lucide-react";

const CATEGORIES = [
    { id: 'all', icon: <Layers size={14} />, label: 'All Projects' },
    { id: 'web', icon: <Globe size={14} />, label: 'Web' },
    { id: 'mobile', icon: <Smartphone size={14} />, label: 'Mobile' },
    { id: 'desktop', icon: <Monitor size={14} />, label: 'Desktop' },
    { id: 'game', icon: <Gamepad2 size={14} />, label: 'Games' },
    { id: 'security', icon: <Shield size={14} />, label: 'Security' },
];

export default function ProjectsPage() {
    const { t } = useLanguage();
    const [activeTab, setActiveTab] = useState('all');

    const allProjects = useMemo(() => 
        (data.projects.items as any[]).sort((a, b) => (b.date?.year || 0) - (a.date?.year || 0)), 
    []);

    const filteredProjects = useMemo(() => {
        if (activeTab === 'all') return allProjects;
        return allProjects.filter(p => {
            const topics = (p.topics || []).map((t: string) => t.toLowerCase());
            if (activeTab === 'web') return topics.includes('web') || topics.includes('frontend') || topics.includes('backend');
            if (activeTab === 'mobile') return topics.includes('mobile') || topics.includes('android');
            if (activeTab === 'desktop') return topics.includes('desktop') || topics.includes('windows') || topics.includes('macos') || topics.includes('linux');
            if (activeTab === 'game') return topics.includes('game');
            if (activeTab === 'security') return topics.includes('security');
            return false;
        });
    }, [activeTab, allProjects]);

    return (
        <main className="min-h-screen relative overflow-hidden bg-background pt-32 pb-24">
            {/* Dynamic Background Elements */}
            <div className="absolute top-0 right-0 -z-10 h-[800px] w-[800px] rounded-full bg-[radial-gradient(circle,rgba(var(--accent-color-rgb),0.05)_0%,transparent_70%)] blur-[120px]" />
            <div className="absolute bottom-0 left-0 -z-10 h-[600px] w-[600px] rounded-full bg-[radial-gradient(circle,rgba(var(--secondary-color-rgb),0.03)_0%,transparent_70%)] blur-[100px]" />

            <div className="container px-6 sm:px-12 mx-auto">
                {/* Header Section */}
                <header className="mb-16 text-center md:text-left relative">
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mb-6 flex items-center gap-4 justify-center md:justify-start"
                    >
                        <div className="h-10 w-10 flex items-center justify-center rounded-2xl bg-accent/15 text-accent shadow-lg border border-accent/20">
                            <Rocket size={24} />
                        </div>
                        <span className="text-xs font-black uppercase tracking-[5px] text-accent/80">
                            Engineering Showreel
                        </span>
                    </motion.div>
                    
                    <motion.h1
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="text-5xl md:text-7xl lg:text-8xl font-black text-text-primary tracking-tighter mb-8 max-w-4xl"
                    >
                        {t('projects.title_main')}
                        <span className="text-accent">.</span>
                    </motion.h1>
                </header>

                {/* Categories / Tabs */}
                <div className="flex overflow-x-auto gap-4 mb-16 pb-4 scrollbar-none">
                    {CATEGORIES.map((cat) => (
                        <button
                            key={cat.id}
                            onClick={() => setActiveTab(cat.id)}
                            className={`relative px-6 py-4 rounded-3xl flex items-center gap-3 transition-all duration-500 border ${
                                activeTab === cat.id 
                                ? 'bg-accent text-black border-accent' 
                                : 'bg-surface-color/50 text-text-secondary border-border hover:border-accent/40 hover:text-text-primary'
                            }`}
                        >
                            <span className={activeTab === cat.id ? 'text-black' : 'text-accent'}>
                                {cat.icon}
                            </span>
                            <span className="text-xs font-black uppercase tracking-widest whitespace-nowrap">
                                {cat.label}
                            </span>
                            {activeTab === cat.id && (
                                <motion.div layoutId="tab-bg" className="absolute inset-0 bg-accent rounded-3xl -z-10" />
                            )}
                        </button>
                    ))}
                </div>

                {/* Project Grid */}
                <AnimatePresence mode="wait">
                    <motion.div
                        key={activeTab}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.3 }}
                    >
                        <ProjectGrid projects={filteredProjects} />
                    </motion.div>
                </AnimatePresence>
                
                {/* Visual Footer/CTA */}
                <motion.footer 
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    className="mt-32 pt-16 border-t border-border/40 text-center"
                >
                    <div className="inline-flex items-center gap-3 p-4 rounded-2xl bg-white/[0.03] border border-white/5 backdrop-blur-xl">
                        <Terminal size={18} className="text-accent" />
                        <p className="text-xs font-bold text-text-secondary uppercase tracking-widest">
                            Always pushing boundaries • New projects incoming
                        </p>
                    </div>
                </motion.footer>
            </div>
        </main>
    );
}

