"use client";
import React from "react";
import { motion } from "framer-motion";
import { ChevronRight, ArrowDown, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

export default function Hero() {
  const { t } = useLanguage();

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        delayChildren: 0.3,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  const itemTransition = { duration: 0.8, ease: "easeOut" as const };

  return (
    <section className="relative overflow-hidden pt-[120px] pb-[80px] md:pt-[160px] md:pb-[120px]">
      {/* Dynamic Background Elements */}
      <div className="absolute top-0 left-1/2 -z-10 h-[800px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(var(--accent-color-rgb),0.1)_0%,transparent_70%)] blur-[120px] animate-pulse" />
      <div className="absolute top-[20%] right-[-10%] -z-10 h-[500px] w-[500px] rounded-full bg-[radial-gradient(circle,rgba(var(--secondary-color-rgb),0.07)_0%,transparent_70%)] blur-[100px]" />

      <div className="container relative z-10 mx-auto px-6 sm:px-12">
        <div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-2">
          {/* Left Column: Personal Photo (Now Circular) */}
          <motion.div
            initial={{ opacity: 0, rotateY: -15, x: -50 }}
            animate={{ opacity: 1, rotateY: 0, x: 0 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            className="hidden perspective-1000 lg:block lg:order-1"
          >
            <div className="relative transform-gpu group h-[600px] flex items-center justify-center">
              {/* Outer Glow */}
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-accent/30 to-secondary/30 opacity-20 blur-[100px] group-hover:opacity-40 transition-opacity duration-1000" />
              
              {/* Image Container (CIRCULAR) */}
              <div className="relative aspect-square w-full max-w-[480px] overflow-hidden rounded-full border-[12px] border-[var(--border)] bg-surface-color shadow-2xl transition-all duration-700 group-hover:scale-[1.02] group-hover:border-accent/30 z-10">
                <img 
                  src="/IMG_8616.jpg" 
                  alt={t('hero.firstName')}
                  className="h-full w-full object-cover grayscale-[5%] contrast-[1.05] transition-transform duration-1000 group-hover:scale-110"
                />
                
                {/* Subtle Overlay Gradient (at the very bottom only) */}
                <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black/20 to-transparent opacity-40" />
              </div>

              {/* Floating Badge (Status) - Now OUTSIDE the image container */}
              <div className="absolute top-[10%] right-[-4%] z-30 backdrop-blur-3xl bg-surface-color/80 border border-accent/20 rounded-[22px] px-6 py-3.5 text-right shadow-[0_20px_50px_rgba(0,0,0,0.3)] group-hover:-translate-y-2 transition-all duration-500 hover:scale-105 cursor-default">
                <p className="text-[0.55rem] font-black uppercase tracking-[3px] text-accent opacity-70 mb-1.5">{t('hero.status_label')}</p>
                <div className="flex items-center gap-3 justify-end">
                  <span className="h-2 w-2 rounded-full bg-accent animate-pulse shadow-[0_0_12px_rgba(var(--accent-color-rgb),0.5)]" />
                  <p className="text-xs font-black text-text-primary uppercase tracking-widest">{t('hero.status_value')}</p>
                </div>
              </div>

              {/* Bottom Stats Panel (Floating OUTSIDE on Circle border) */}
              <div className="absolute bottom-[2%] left-1/2 -translate-x-1/2 w-[92%] z-30 backdrop-blur-3xl bg-surface-color/90 border border-[var(--border)] rounded-[32px] p-6 shadow-[0_30px_70px_-15px_rgba(0,0,0,0.5)] group-hover:-translate-y-3 transition-all duration-700">
                <div className="grid grid-cols-2 gap-8 divide-x divide-[var(--border)]">
                  <div className="flex flex-col gap-1 pl-2">
                    <p className="text-[0.55rem] font-black uppercase tracking-[4px] text-text-secondary opacity-60">{t('hero.stats_apps')}</p>
                    <p className="font-heading text-3xl font-black text-text-primary tracking-tighter">
                      {t('hero.stats_apps_value')}<span className="text-accent text-xl ml-0.5">+</span>
                    </p>
                  </div>
                  <div className="flex flex-col gap-1 pl-8">
                    <p className="text-[0.55rem] font-black uppercase tracking-[4px] text-text-secondary opacity-60">{t('hero.stats_years')}</p>
                    <p className="font-heading text-3xl font-black text-text-primary tracking-tighter">
                      {t('hero.stats_years_value')}<span className="text-accent text-xl ml-0.5">+</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Decorative elements */}
              <div className="absolute -z-10 -bottom-10 -left-10 h-32 w-32 rounded-full bg-accent/20 blur-3xl animate-pulse" />
              <div className="absolute -z-10 -top-10 -right-10 h-32 w-32 rounded-full bg-secondary/10 blur-3xl" />
            </div>
          </motion.div>

          {/* Right Column: Textual Content */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="flex flex-col gap-10 lg:order-2"
          >
            <motion.div variants={itemVariants} transition={itemTransition} className="flex flex-col gap-8">
              <div className="inline-flex items-center gap-4 self-start rounded-full border border-[var(--border)] bg-surface-color/40 px-6 py-3 backdrop-blur-xl shadow-sm">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75"></span>
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-accent"></span>
                </span>
                <span className="text-[0.75rem] font-black uppercase tracking-[4px] text-accent">
                  {t('hero.badge')}
                </span>
              </div>

              <h1 className="font-heading text-[clamp(4rem,10vw,7.5rem)] font-bold leading-[0.85] tracking-tighter text-text-primary">
                {t('hero.firstName')} <br />
                <span className="bg-gradient-to-r from-accent via-secondary to-accent bg-[length:200%_auto] bg-clip-text text-transparent animate-gradient">
                  {t('hero.lastName')}
                </span>
              </h1>

              <p className="max-w-2xl text-xl leading-relaxed text-text-secondary md:text-2xl font-medium tracking-tight">
                {t('hero.description')}
              </p>
            </motion.div>

            <motion.div variants={itemVariants} transition={itemTransition} className="flex flex-wrap items-center gap-8">
              <Link
                href="/projects"
                className="group relative flex h-20 items-center gap-5 overflow-hidden rounded-full bg-accent px-12 text-[0.95rem] font-black uppercase tracking-[3px] text-black shadow-[0_20px_40px_rgba(var(--accent-color-rgb),0.2)] transition-all hover:-translate-y-2 hover:scale-105 active:scale-95"
              >
                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
                <span className="relative z-10">{t('hero.cta_projects')}</span>
                <ArrowRight size={22} className="relative z-10 transition-transform group-hover:translate-x-2" />
              </Link>
              
              <Link
                href="#contact"
                className="group flex h-20 items-center gap-5 rounded-full border-2 border-[var(--border)] bg-surface-color/40 px-12 text-[0.95rem] font-black uppercase tracking-[3px] text-text-primary backdrop-blur-xl transition-all hover:bg-surface-hover hover:border-accent/40 active:scale-95"
              >
                <span>{t('nav.contact')}</span>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
