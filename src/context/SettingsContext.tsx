"use client";
import React, { createContext, useContext } from 'react';

import { EMPTY_SETTINGS, type SiteSettings } from '@/lib/site-settings';

// `settings` cədvəlindəki sətirlər. Serverdə oxunur, buradan paylanır.
//
// Əvvəl bunlar `@/data/socials.json` və `@/data/cv_config.json` fayllarından
// import olunurdu. Cədvəl mərhələ 1-də doldurulmuşdu və admin panelində
// redaktə oluna bilirdi, amma saytda HEÇ NƏ dəyişmirdi — komponentlər hələ
// faylları oxuyurdu. Bu, `ui_translations` ilə eyni boşluğun ikinci nüsxəsi
// idi.
//
// Formanın özü və onu yoxlayan funksiya `@/lib/site-settings`-dədir: o, server
// tərəfindən çağırılır və bu "use client" faylında qala bilməz.

const SettingsContext = createContext<SiteSettings>(EMPTY_SETTINGS);

export function SettingsProvider({
    children,
    settings,
}: {
    children: React.ReactNode;
    settings: SiteSettings;
}) {
    return <SettingsContext.Provider value={settings}>{children}</SettingsContext.Provider>;
}

// Hər sahə istəyə bağlıdır və komponentlər boş dəyərə dözür. Səbəb: parametr
// paneldən SİLİNƏ bilər, və silinmiş sosial link saytı sındırmamalıdır —
// sadəcə o düymə görünməməlidir.
export function useSettings(): SiteSettings {
    return useContext(SettingsContext);
}

export type { SiteSettings };
