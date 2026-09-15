"use client";
import { motion } from "framer-motion";
import { Github, Globe, Download, Terminal, Gamepad2, Users, Calendar, ChevronLeft, ArrowRight, Shield, Zap, Wrench, Trophy, ExternalLink } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import Link from "next/link";

interface ProjectItem {
    id: string;
    title: string;
    // Baza sxemində təsvir NULL ola bilər, ona görə tip də onu qəbul edir.
    // Admin panelindən təsvirsiz element yaratmaq mümkün olacaq və o halda
    // səhifə sınmamalıdır.
    description: string | null;
    web_url?: string | null;
    github_url?: string | null;
    app_store_url?: string | null;
    play_store_url?: string | null;
    release_url?: string | null;
    deployed_organization?: string | null;
    status?: string | null;
    topics?: string[];
    tagIds?: string[];
    tags?: any[];
    // İl də NULL ola bilər: mənbə datasında tarixsiz elementlər var və baza
    // onları olduğu kimi saxlayır (uydurulmuş tarix yazmaqdansa).
    date?: { year: number | null; month?: number | null; day?: number | null };
    technical_details?: {
        language?: string;
        engine?: string;
        framework?: string;
        database?: string;
        realtime_engine?: string;
        testing_stack?: string;
        styling?: string;
        cryptography_engine?: string;
        deployment?: string;
        embedded_system?: string;
        ai_logic?: string;
        connectivity?: string;
        power_source?: string;
        architecture?: string;
        ui_framework?: string;
        dependency_injection?: string;
        networking?: string;
        ai_integration?: string;
    };
    key_features?: string[];
    api_endpoints?: string[];
    project_structure?: Record<string, string>;
    cryptographic_blueprint?: {
        symmetric_algorithms?: string[];
        asymmetric_layer?: string;
        block_cipher_modes?: string[];
    };
    how_to_use?: Record<string, string>;
    gameplay_features?: {
        mechanics?: string[];
        controls?: Record<string, string>;
    };
    system_workflow?: Record<string, string>;
    achievements?: string[];
    impact_goals?: string[];
    gamification_badges?: string[];
    installation?: Record<string, string>;
    team?: string[];
    project_context?: string | Record<string, string>;
    documentation?: Record<string, string>;
    data_folder?: string | null;
}

export default function ProjectDetailView({ project }: { project: ProjectItem }) {
    const { t } = useLanguage();

    if (!project) return null;

    return (
        <div className="min-h-screen bg-background pb-32">
            {/* Header Hero */}
            <header className="relative pt-32 pb-20 overflow-hidden">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-full -z-10 opacity-20">
                    <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-accent/30 blur-[120px] rounded-full" />
                    <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-secondary/20 blur-[100px] rounded-full" />
                </div>

                <div className="container px-6 mx-auto">
                    <Link href="/projects" className="inline-flex items-center gap-2 mb-12 text-sm font-black uppercase tracking-widest text-text-secondary hover:text-accent transition-colors group">
                        <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                        {t('nav.projects')}
                    </Link>

                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-12">
                        <div className="flex-1">
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="flex items-center gap-4 mb-6"
                            >
                                <div className="h-12 w-12 flex items-center justify-center rounded-2xl bg-accent/10 text-accent border border-accent/20">
                                    <Zap size={24} />
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-[0.6rem] font-black uppercase tracking-[5px] text-accent">
                                        {project.deployed_organization || "Standalone Project"}
                                    </span>
                                    {project.status && (
                                        <span className="text-[0.55rem] font-bold text-secondary uppercase tracking-[3px] mt-1">{project.status}</span>
                                    )}
                                </div>
                            </motion.div>
                            
                            <motion.h1 
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.1 }}
                                className="text-6xl md:text-8xl font-black text-text-primary tracking-tighter mb-8 leading-[0.9]"
                            >
                                {project.title}<span className="text-accent">.</span>
                            </motion.h1>

                            <motion.div 
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.2 }}
                                className="flex flex-wrap gap-3"
                            >
                                {project.topics?.map(topic => (
                                    <span key={topic} className="px-5 py-2 rounded-2xl bg-white/5 border border-[var(--border)] text-[0.7rem] font-black uppercase tracking-widest text-text-secondary">
                                        {topic}
                                    </span>
                                ))}
                            </motion.div>
                        </div>

                        <motion.div 
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.3 }}
                            className="flex flex-wrap gap-4"
                        >
                            {project.web_url && (
                                <a href={project.web_url} target="_blank" rel="noopener noreferrer" 
                                   className="flex items-center gap-3 px-8 py-4 rounded-[24px] bg-accent text-black font-black uppercase tracking-widest hover:scale-105 transition-all shadow-xl shadow-accent/20">
                                    <Globe size={18} /> Visit Website
                                </a>
                            )}
                            {project.github_url && (
                                <a href={project.github_url} target="_blank" rel="noopener noreferrer" 
                                   className="flex items-center gap-3 px-8 py-4 rounded-[24px] bg-text-primary text-background font-black uppercase tracking-widest hover:scale-105 transition-all shadow-xl">
                                    <Github size={18} /> Source Code
                                </a>
                            )}
                        </motion.div>
                    </div>
                </div>
            </header>

            {/* Main Content Sections */}
            <main className="container px-6 mx-auto mt-12">
                <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-16">
                    {/* Left Column: Extensive Details */}
                    <div className="space-y-16">
                        <section>
                            <h2 className="text-3xl font-black mb-8 flex items-center gap-4">
                                <span className="h-10 w-1 bg-accent rounded-full" />
                                Overview
                            </h2>
                            <div className="text-xl text-text-secondary leading-relaxed bg-surface-color/30 p-10 rounded-[40px] border border-[var(--border)] backdrop-blur-sm">
                                <p className="mb-8">{project.description}</p>
                                
                                {project.project_context && (
                                    <div className="border-t border-[var(--border)] pt-8 mt-4">
                                        <h4 className="text-[0.6rem] font-black uppercase tracking-[4px] text-accent mb-6">Institutional Context</h4>
                                        {typeof project.project_context === 'string' ? (
                                            <p className="text-sm italic opacity-70">{project.project_context}</p>
                                        ) : (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {Object.entries(project.project_context).map(([key, val]) => (
                                                    <div key={key} className="flex gap-4">
                                                        <span className="text-[0.55rem] font-black uppercase text-accent/50 w-24 shrink-0 tracking-widest">{key}</span>
                                                        <span className="text-sm font-bold text-text-primary">{String(val)}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </section>

                        {project.key_features && project.key_features.length > 0 && (
                            <section>
                                <h2 className="text-3xl font-black mb-8 flex items-center gap-4">
                                    <span className="h-10 w-1 bg-secondary rounded-full" />
                                    Key Capabilities
                                </h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {project.key_features.map((feature, i) => (
                                        <div key={i} className="flex items-start gap-5 p-6 rounded-[28px] bg-surface-color/40 border border-[var(--border)] hover:border-secondary/30 transition-all group">
                                            <div className="h-10 w-10 shrink-0 flex items-center justify-center rounded-xl bg-secondary/10 text-secondary group-hover:bg-secondary group-hover:text-black transition-all">
                                                <Zap size={18} />
                                            </div>
                                            <span className="text-sm font-bold text-text-secondary group-hover:text-text-primary py-2 transition-colors">{feature}</span>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}

                        {project.cryptographic_blueprint && (
                            <section>
                                <h2 className="text-3xl font-black mb-8 flex items-center gap-4">
                                    <span className="h-10 w-1 bg-purple-500 rounded-full" />
                                    Cryptographic Blueprint
                                </h2>
                                <div className="p-8 rounded-[40px] bg-gradient-to-br from-purple-500/5 to-transparent border border-purple-500/20 space-y-8">
                                    {project.cryptographic_blueprint.symmetric_algorithms && (
                                        <div>
                                            <h4 className="text-[0.6rem] font-extrabold uppercase tracking-[4px] text-purple-400 mb-4 opacity-70">Symmetric Cryptography</h4>
                                            <div className="flex flex-wrap gap-2">
                                                {project.cryptographic_blueprint.symmetric_algorithms.map(alg => (
                                                    <span key={alg} className="px-4 py-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs font-bold text-purple-300">{alg}</span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    {project.cryptographic_blueprint.asymmetric_layer && (
                                        <div>
                                            <h4 className="text-[0.6rem] font-extrabold uppercase tracking-[4px] text-purple-400 mb-4 opacity-70">Asymmetric Layer</h4>
                                            <p className="text-sm font-bold text-text-primary">{project.cryptographic_blueprint.asymmetric_layer}</p>
                                        </div>
                                    )}
                                    {project.cryptographic_blueprint.block_cipher_modes && (
                                        <div>
                                            <h4 className="text-[0.6rem] font-extrabold uppercase tracking-[4px] text-purple-400 mb-4 opacity-70">Cipher Block Modes</h4>
                                            <div className="flex flex-wrap gap-2">
                                                {project.cryptographic_blueprint.block_cipher_modes.map(mode => (
                                                    <span key={mode} className="px-4 py-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs font-bold text-purple-300">{mode}</span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </section>
                        )}

                        {project.gameplay_features && (
                            <section>
                                <h2 className="text-3xl font-black mb-8 flex items-center gap-4">
                                    <span className="h-10 w-1 bg-orange-500 rounded-full" />
                                    Gameplay Systems
                                </h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    {project.gameplay_features.mechanics && (
                                        <div className="p-8 rounded-[40px] bg-orange-500/5 border border-orange-500/20">
                                            <h4 className="text-[0.65rem] font-black uppercase tracking-[4px] text-orange-400 mb-6">Core Mechanics</h4>
                                            <ul className="space-y-4">
                                                {project.gameplay_features.mechanics.map((m, i) => (
                                                    <li key={i} className="flex items-center gap-3 text-sm font-bold text-text-secondary">
                                                        <div className="h-1.5 w-1.5 rounded-full bg-orange-500" />
                                                        {m}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                    {project.gameplay_features.controls && (
                                        <div className="p-8 rounded-[40px] bg-surface-color/40 border border-[var(--border)]">
                                            <h4 className="text-[0.65rem] font-black uppercase tracking-[4px] text-text-secondary opacity-60 mb-6">Input Schema</h4>
                                            <div className="space-y-3">
                                                {Object.entries(project.gameplay_features.controls).map(([key, val]) => (
                                                    <div key={key} className="flex items-baseline justify-between gap-4 border-b border-white/5 pb-2">
                                                        <span className="text-[0.65rem] font-black text-accent uppercase tracking-widest">{key.replace(/_/g, ' ')}</span>
                                                        <span className="text-xs font-mono text-text-primary text-right">{val}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </section>
                        )}

                        {project.system_workflow && (
                            <section>
                                <h2 className="text-3xl font-black mb-8 flex items-center gap-4">
                                    <span className="h-10 w-1 bg-blue-500 rounded-full" />
                                    System Workflow
                                </h2>
                                <div className="relative space-y-6 before:absolute before:left-4 before:top-2 before:bottom-2 before:w-[2px] before:bg-blue-500/20">
                                    {Object.entries(project.system_workflow).map(([step, desc], i) => (
                                        <div key={step} className="relative pl-12 group">
                                            <div className="absolute left-0 top-1 h-8 w-8 rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20 flex items-center justify-center text-[0.6rem] font-black z-10 group-hover:bg-blue-500 group-hover:text-black transition-all">
                                                {i + 1}
                                            </div>
                                            <div className="p-6 rounded-3xl bg-surface-color/20 border border-[var(--border)] group-hover:border-blue-500/30 transition-all">
                                                <h4 className="text-[0.6rem] font-black uppercase tracking-[3px] text-blue-400 mb-2">{step.replace(/_/g, ' ')}</h4>
                                                <p className="text-sm font-bold text-text-secondary group-hover:text-text-primary transition-colors">{desc}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}

                        {project.gamification_badges && project.gamification_badges.length > 0 && (
                            <section>
                                <h2 className="text-3xl font-black mb-8 flex items-center gap-4">
                                    <span className="h-10 w-1 bg-yellow-500 rounded-full" />
                                    Gamification & Rewards
                                </h2>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                    {project.gamification_badges.map((badge, i) => (
                                        <div key={i} className="flex flex-col items-center justify-center p-6 rounded-[32px] bg-yellow-500/5 border border-yellow-500/20 text-center group cursor-default">
                                            <div className="h-12 w-12 flex items-center justify-center rounded-2xl bg-yellow-500/10 text-yellow-500 group-hover:scale-110 transition-transform mb-4">
                                                <Trophy size={20} />
                                            </div>
                                            <span className="text-[0.65rem] font-black uppercase tracking-widest text-text-primary">{badge}</span>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}

                        {project.documentation && (
                            <section>
                                <h2 className="text-3xl font-black mb-8 flex items-center gap-4">
                                    <span className="h-10 w-1 bg-violet-500 rounded-full" />
                                    Resources & Assets
                                </h2>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {Object.entries(project.documentation).map(([key, val]) => (
                                        <a key={key} href={val} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-6 rounded-[28px] bg-violet-500/5 border border-violet-500/10 hover:border-violet-500/30 hover:bg-violet-500/10 transition-all group">
                                            <div className="flex items-center gap-4">
                                                <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-violet-500/20 text-violet-400 group-hover:bg-violet-500 group-hover:text-black transition-all">
                                                    <Download size={18} />
                                                </div>
                                                <span className="text-[0.65rem] font-black uppercase tracking-widest text-text-primary">{key.replace(/_/g, ' ')}</span>
                                            </div>
                                            <ExternalLink size={16} className="text-text-secondary opacity-0 group-hover:opacity-100 transition-opacity" />
                                        </a>
                                    ))}
                                </div>
                            </section>
                        )}

                        {project.how_to_use && (
                            <section>
                                <h2 className="text-3xl font-black mb-8 flex items-center gap-4">
                                    <span className="h-10 w-1 bg-teal-500 rounded-full" />
                                    Operational Guide
                                </h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {Object.entries(project.how_to_use).map(([step, desc], i) => (
                                        <div key={step} className="p-8 rounded-[36px] bg-teal-500/5 border border-teal-500/10 hover:border-teal-500/30 transition-all group">
                                            <div className="flex items-center gap-4 mb-4">
                                                <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-teal-500/10 text-teal-400 group-hover:bg-teal-500 group-hover:text-black transition-all text-xs font-black uppercase">
                                                    Step {i + 1}
                                                </div>
                                                <h4 className="text-[0.6rem] font-black uppercase tracking-[3px] text-teal-400 opacity-70">{step.replace(/_/g, ' ')}</h4>
                                            </div>
                                            <p className="text-sm font-bold text-text-secondary group-hover:text-text-primary transition-colors">{desc}</p>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}

                        {project.achievements && project.achievements.length > 0 && (
                            <section>
                                <h2 className="text-3xl font-black mb-8 flex items-center gap-4">
                                    <span className="h-10 w-1 bg-amber-500 rounded-full" />
                                    Project Milestones
                                </h2>
                                <div className="space-y-4">
                                    {project.achievements.map((achievement, i) => (
                                        <div key={i} className="flex items-center gap-6 p-6 rounded-[32px] bg-gradient-to-r from-amber-500/10 to-transparent border border-amber-500/20 group hover:border-amber-500/40 transition-all">
                                            <div className="h-12 w-12 flex items-center justify-center rounded-2xl bg-amber-500/20 text-amber-500 group-hover:scale-110 transition-transform">
                                                <Trophy size={20} />
                                            </div>
                                            <p className="text-sm md:text-base font-bold text-text-primary tracking-tight">{achievement}</p>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}

                        {project.impact_goals && project.impact_goals.length > 0 && (
                            <section>
                                <h2 className="text-3xl font-black mb-8 flex items-center gap-4">
                                    <span className="h-10 w-1 bg-red-500 rounded-full" />
                                    Societal & Eco Impact
                                </h2>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                    {project.impact_goals.map((goal, i) => (
                                        <div key={i} className="p-8 rounded-[40px] bg-red-500/5 border border-red-500/10 flex flex-col items-center text-center group hover:bg-red-500/10 transition-all">
                                            <div className="h-14 w-14 flex items-center justify-center rounded-3xl bg-red-500/10 text-red-400 group-hover:rotate-12 transition-transform mb-6">
                                                <Zap size={24} />
                                            </div>
                                            <p className="text-sm font-extrabold text-text-primary tracking-tight">{goal}</p>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}
                    </div>

                    {/* Right Column: Spec Sidebar */}
                    <aside className="space-y-12">
                        {project.technical_details && (
                            <div className="p-8 rounded-[40px] bg-surface-color/60 border border-[var(--border)] backdrop-blur-2xl shadow-2xl">
                                <h3 className="text-[0.65rem] font-black uppercase tracking-[5px] text-accent mb-10 pb-6 border-b border-[var(--border)]">Engine Output</h3>
                                <div className="space-y-10">
                                    <DetailRow label="Language" value={project.technical_details.language} icon={<Terminal size={14} />} />
                                    <DetailRow label="Framework / Engine" value={project.technical_details.framework || project.technical_details.engine} icon={<Zap size={14} />} />
                                    <DetailRow label="Storage" value={project.technical_details.database} icon={<Shield size={14} />} />
                                    <DetailRow label="Communication" value={project.technical_details.realtime_engine || project.technical_details.networking} icon={<Globe size={14} />} />
                                    <DetailRow label="Testing" value={project.technical_details.testing_stack} icon={<Shield size={14} />} />
                                    <DetailRow label="Styling" value={project.technical_details.styling || project.technical_details.ui_framework} icon={<Users size={14} />} />
                                    <DetailRow label="Deployment" value={project.technical_details.deployment} icon={<Wrench size={14} />} />
                                </div>
                            </div>
                        )}

                        {project.project_structure && (
                            <div className="p-10 rounded-[40px] bg-surface-color/40 border border-[var(--border)]">
                                <h3 className="text-[0.65rem] font-black uppercase tracking-[5px] text-secondary mb-8">System Hierarchy</h3>
                                <div className="space-y-6">
                                    {Object.entries(project.project_structure).map(([key, value]) => (
                                        <div key={key}>
                                            <p className="text-[0.55rem] font-extrabold uppercase tracking-widest text-text-secondary mb-2 opacity-50">{key}</p>
                                            <p className="text-sm font-bold text-text-primary">{value}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {project.installation && (
                            <div className="p-10 rounded-[40px] bg-accent/5 border border-accent/20">
                                <h3 className="text-[0.65rem] font-black uppercase tracking-[5px] text-accent mb-8">Setup Environment</h3>
                                <div className="space-y-6">
                                    {Object.entries(project.installation).map(([key, value]) => (
                                        <div key={key}>
                                            <p className="text-[0.55rem] font-extrabold uppercase tracking-widest text-accent mb-2 opacity-60">{key.replace(/_/g, ' ')}</p>
                                            <p className="text-xs font-mono bg-black/20 p-3 rounded-lg text-text-primary break-all">{value}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {project.team && (
                            <div className="p-10 rounded-[40px] bg-surface-color/20 border border-[var(--border)]">
                                <h3 className="text-[0.65rem] font-black uppercase tracking-[5px] text-text-secondary mb-8">Collaborators</h3>
                                <div className="space-y-4">
                                    {project.team.map(member => (
                                        <div key={member} className="flex items-center gap-4 group">
                                            <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-white/5 text-text-secondary group-hover:bg-accent group-hover:text-black transition-all">
                                                <Users size={16} />
                                            </div>
                                            <span className="text-sm font-bold text-text-secondary group-hover:text-text-primary transition-colors">{member}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </aside>
                </div>
            </main>
        </div>
    );
}

function DetailRow({ label, value, icon }: { label: string; value?: string; icon: any }) {
    if (!value) return null;
    return (
        <div className="flex items-start gap-5">
            <div className="p-3 rounded-xl bg-accent/10 text-accent">
                {icon}
            </div>
            <div>
                <p className="text-[0.6rem] font-black uppercase tracking-widest text-text-secondary mb-1">{label}</p>
                <p className="text-sm font-black text-text-primary">{value}</p>
            </div>
        </div>
    );
}
