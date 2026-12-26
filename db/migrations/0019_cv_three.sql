-- 0019_cv_three.sql — saytda üç CV: Full Stack, AI Engineer, Academic; köhnələr
-- SİLİNİR (2026-12-26).
--
-- TƏLƏB (2026-12-26, sahib): "köhnə cvlerimin tamam basin burax … olar getsin
-- delete ele … teze bu iki cv im … birde academic o 3 u olsun saytda".
--
-- 0014 köhnələri yalnız gizlətmişdi ("heç nə silinmir — paneldən bir kliklə geri
-- açılır"). Sahib indi onların tamam getməsini istəyir, ona görə bu dəfə sətirlər
-- silinir; faylları da `public/cv/`-dən eyni commit-də çıxıb. Silinənlər:
-- 2026-09-22 arxivindən 17 hazır fayl və paneldə sınaq üçün yaradılmış
-- generasiya versiyaları ("123", "Humbat123" …). Deploy bazanın yedəyini
-- miqrasiyadan ƏVVƏL alır — geri lazım olsa, oradadır.
--
-- Nə edir:
--   1. Üç sətirdən başqa bütün `cv_versions` sətirlərini silir. Açar
--      `cv-import.ts` ilə eynidir (kind + label + lang).
--   2. "AI Engineer" sətrini yaradır (yoxdursa); üçünün də fayl yolunu yeniləyir
--      və üçünü də ictimai edir.
--   3. "Full Stack" ingilis dilində əsas CV olaraq qalır.
--
-- Təkrar işləsə nəticə eynidir. Sonra paneldə "Arxivi idxal et" basmaq da
-- dublikat yaratmır — manifestdə məhz bu üç sətir var.

DELETE FROM cv_versions
WHERE NOT (kind = 'file' AND lang = 'en'
           AND label IN ('Full Stack', 'AI Engineer', 'Academic'));

INSERT INTO cv_versions (label, lang, kind, options, snapshot, pdf_path, docx_path, is_public)
SELECT v.label, 'en', 'file', '{}'::jsonb,
       jsonb_build_object(
           'generatedAt', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
           'lang', 'en',
           'name', 'Humbat Jamalov',
           'role', v.role,
           'contact', '[]'::jsonb,
           'summary', '',
           'sections', '[]'::jsonb,
           'skills', '[]'::jsonb
       ),
       v.pdf, NULL, true
FROM (VALUES
    ('Full Stack',  'Full Stack Engineer & Researcher', 'cv/humbat-jamalov-full-stack.pdf'),
    ('AI Engineer', 'AI Engineer',                      'cv/humbat-jamalov-ai-engineer.pdf'),
    ('Academic',    'Full Stack Engineer & Researcher', 'cv/humbat-jamalov-academic.pdf')
) AS v(label, role, pdf)
WHERE NOT EXISTS (
    SELECT 1 FROM cv_versions c
    WHERE c.kind = 'file' AND c.label = v.label AND c.lang = 'en'
);

UPDATE cv_versions
SET pdf_path = CASE label
        WHEN 'Full Stack'  THEN 'cv/humbat-jamalov-full-stack.pdf'
        WHEN 'AI Engineer' THEN 'cv/humbat-jamalov-ai-engineer.pdf'
        ELSE 'cv/humbat-jamalov-academic.pdf'
    END,
    docx_path = NULL,
    is_public = true
WHERE kind = 'file' AND lang = 'en' AND label IN ('Full Stack', 'AI Engineer', 'Academic');

-- Aktiv bayrağı ƏVVƏL hamıdan götürülür — "hər dildə bir aktiv" qismi unikal
-- indeksi (0004) aralıq vəziyyətdə iki aktivə icazə vermir.
UPDATE cv_versions SET is_active = false WHERE is_active AND label <> 'Full Stack';

UPDATE cv_versions
SET is_active = true
WHERE kind = 'file' AND lang = 'en' AND label = 'Full Stack' AND NOT is_active;
