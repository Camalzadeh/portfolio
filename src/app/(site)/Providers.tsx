"use client";
import { LanguageProvider, type UiTranslations } from "@/context/LanguageContext";
import { ThemeProvider } from "@/context/ThemeContext";

export function Providers({
    children,
    translations,
}: {
    children: React.ReactNode;
    translations: UiTranslations;
}) {
    return (
        <ThemeProvider>
            <LanguageProvider translations={translations}>
                {children}
            </LanguageProvider>
        </ThemeProvider>
    );
}
