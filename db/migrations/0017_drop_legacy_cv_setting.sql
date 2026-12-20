-- 0017_drop_legacy_cv_setting.sql — `settings.cv` açarı silindi (2026-12-21).
--
-- Açar `public/cv/`-dəki iki köhnə PDF-in adını saxlayırdı ("Humbat Jamalov.pdf",
-- "Hümbət Camalov.pdf"). Ana səhifə ona yalnız paneldə AKTİV CV versiyası
-- olmayanda — üçüncü pillə kimi — baxırdı; versiya sistemindən əvvəlki qalıq
-- idi. Fayllar, panel forması və o pillə eyni commit-də silindi, yəni açar
-- qalsaydı panelin «Digər açarlar» siyahısında heç nəyin oxumadığı dəyər kimi
-- görünərdi.
--
-- Təkrar işləsə heç nə dəyişmir.

DELETE FROM settings WHERE key = 'cv';
