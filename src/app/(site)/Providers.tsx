"use client";
import { LanguageProvider, type UiTranslations } from "@/context/LanguageContext";
import { SettingsProvider } from "@/context/SettingsContext";
import type { SiteSettings } from "@/lib/site-settings";
import { ThemeProvider } from "@/context/ThemeContext";

export function Providers({
    children,
    translations,
    settings,
}: {
    children: React.ReactNode;
    translations: UiTranslations;
    settings: SiteSettings;
}) {
    return (
        <ThemeProvider>
            <LanguageProvider translations={translations}>
                <SettingsProvider settings={settings}>
                    {children}
                </SettingsProvider>
            </LanguageProvider>
        </ThemeProvider>
    );
}
