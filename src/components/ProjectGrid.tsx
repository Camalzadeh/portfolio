import { Github, Globe, ExternalLink, Download, Layers, Shield, Terminal, Zap, Users, Gamepad2, Info, ArrowRight, ChevronDown, ChevronUp, Search } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import TagExplorer from "./TagExplorer";
import portfolioData from "@/data/portfolio.json";

interface ProjectItem {
    id: string;
    title: string;
    description: string;
    web_url?: string;
    github_url?: string;
    app_store_url?: string;
    play_store_url?: string;
    release_url?: string;
    deployed_organization?: string;
    status?: string;
    topics?: string[];
    tagIds?: string[];
    tags?: any[];
    date?: { year: number; month?: number | null };
    technical_details?: {
        language?: string;
        engine?: string;
        build_tool?: string;
        compatibility?: string[];
    };
    gameplay_features?: {
        mechanics?: string[];
        controls?: Record<string, string>;
    };
    team?: string[];
    project_context?: string;
}

export default function ProjectGrid({ projects }: { projects: ProjectItem[] }) {
    const { t } = useLanguage();
    const [selectedTag, setSelectedTag] = useState<any | null>(null);

    if (!projects || projects.length === 0) return (
        <div className="py-20 text-center opacity-30">
            <Terminal size={48} className="mx-auto mb-6" />
            <p className="text-xl font-black uppercase tracking-[5px]">Transmission Lost</p>
        </div>
    );

    return (
        <div className="relative">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                {projects.map((project, index) => (
                    <ProjectCard key={project.id} project={project} index={index} onTagClick={setSelectedTag} />
                ))}
            </div>

            {/* SHARED TAG EXPLORER */}
            <TagExplorer 
                selectedTag={selectedTag} 
                setSelectedTag={setSelectedTag} 
                portfolio={portfolioData} 
            />
        </div>
    );
}

function ProjectCard({ project, index, onTagClick }: { project: ProjectItem, index: number, onTagClick: (tag: any) => void }) {
    const { t } = useLanguage();
    const [isExpanded, setIsExpanded] = useState(false);

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ 
                duration: 0.8, 
                delay: index * 0.05,
                ease: [0.16, 1, 0.3, 1] 
            }}
            className="group relative flex flex-col h-full rounded-[40px] border border-[var(--border)] bg-surface-color/40 backdrop-blur-3xl overflow-hidden hover:border-accent/40 transition-all duration-700 hover:bg-surface-hover shadow-2xl"
        >
            {/* Top Indicator & Status */}
            <div className="p-8 pb-4 flex justify-between items-start">
                <div className="flex flex-wrap gap-2">
                    {project.topics?.map((topic) => (
                        <span key={topic} className="px-3 py-1.5 rounded-xl bg-accent/10 border border-accent/20 text-[0.6rem] font-black uppercase tracking-[2px] text-accent">
                            {topic}
                        </span>
                    ))}
                </div>
                {project.status && (
                    <span className="px-3 py-1.5 rounded-xl bg-secondary/10 border border-secondary/20 text-[0.6rem] font-bold text-secondary uppercase animate-pulse tracking-widest">
                        {project.status}
                    </span>
                )}
            </div>

            {/* Title & Info */}
            <div className="px-8 pb-4 flex-1">
                <h3 className="text-3xl font-black text-text-primary group-hover:text-accent transition-colors duration-500 mb-4 leading-[1.1] tracking-tight">
                    {project.title}
                </h3>
                
                <div className="relative mb-6">
                    <p className={`text-[0.95rem] text-text-secondary leading-relaxed transition-all duration-700 font-medium ${isExpanded ? '' : 'line-clamp-3'}`}>
                        {project.description}
                    </p>
                    {project.description.length > 120 && (
                        <button 
                            onClick={() => setIsExpanded(!isExpanded)}
                            className="text-[0.65rem] font-black uppercase tracking-[3px] text-accent mt-3 flex items-center gap-1.5 hover:opacity-70 transition-opacity"
                        >
                            {isExpanded ? <><ChevronUp size={12} /> {t('common.show_less')}</> : <><ChevronDown size={12} /> {t('common.show_more')}</>}
                        </button>
                    )}
                </div>
                
                {/* Links Section */}
                <div className="flex flex-wrap gap-3 mb-10">
                    <Link href={`/projects/${project.id}`} 
                          className="flex items-center gap-3 px-6 py-3 rounded-2xl bg-text-primary text-background text-[0.7rem] font-black uppercase tracking-[2px] hover:scale-105 active:scale-95 transition-all shadow-xl dark:shadow-white/5">
                        {t('common.view_more')} <ArrowRight size={16} />
                    </Link>

                    {project.web_url && (
                        <a href={project.web_url} target="_blank" rel="noopener noreferrer" 
                           className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-accent text-black text-[0.7rem] font-black uppercase tracking-[2px] hover:scale-105 active:scale-95 transition-all shadow-xl shadow-accent/20">
                            <Globe size={16} /> Live
                        </a>
                    )}
                    {project.github_url && (
                        <a href={project.github_url} target="_blank" rel="noopener noreferrer" 
                           className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-surface-color border border-[var(--border)] text-text-primary text-[0.7rem] font-black uppercase tracking-[2px] hover:bg-surface-hover transition-all">
                            <Github size={16} /> Code
                        </a>
                    )}
                </div>
            </div>

            {/* Tech Stack - All Tags showing */}
            <div className="px-8 pb-10 mt-auto">
                <div className="flex flex-wrap gap-2.5 mb-8">
                    {project.tags?.map(tag => (
                        <button 
                            key={tag.id} 
                            onClick={() => onTagClick(tag)}
                            className="group/tag flex items-center gap-2.5 px-3 py-2 rounded-xl bg-surface-color/40 border border-[var(--border)] hover:border-accent/40 hover:bg-accent/[0.05] transition-all duration-300"
                        >
                            <img src={`/${tag.path}`} alt="" className="w-4 h-4 object-contain opacity-60 group-hover/tag:opacity-100 group-hover/tag:scale-110 transition-all dark:invert-[0.1]" />
                            <span className="text-[0.65rem] font-bold text-text-secondary group-hover/tag:text-text-primary tracking-wide">{tag.name}</span>
                        </button>
                    ))}
                </div>

                <div className="grid grid-cols-2 gap-8 pt-8 border-t border-[var(--border)]">
                    {project.technical_details && (
                        <div className="space-y-1.5">
                            <p className="text-[0.55rem] font-black text-text-secondary uppercase tracking-[3px] opacity-40">Core Engine</p>
                            <p className="text-[0.85rem] text-text-primary font-black truncate tracking-tight">
                                {project.technical_details.engine || (project.technical_details as any).framework}
                            </p>
                        </div>
                    )}
                    {project.technical_details && (
                        <div className="space-y-1.5">
                            <p className="text-[0.55rem] font-black text-text-secondary uppercase tracking-[3px] opacity-40">Language</p>
                            <p className="text-[0.85rem] text-text-primary font-black truncate tracking-tight">
                                {project.technical_details.language}
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Background Decorative Element */}
            <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-accent/5 blur-[80px] rounded-full group-hover:bg-accent/10 transition-all duration-1000" />
        </motion.div>
    );
}
