-- 0014_cv_full_stack_academic.sql — saytda yalnız iki CV: iş (Full Stack) və
-- akademik; köhnələr gizlənir (2026-12-07).
--
-- TƏLƏB (2026-12-07, sahib): yeni CV-lər 0013 ilə `public/cv/`-yə və
-- `db/cv-archive.json`-a düşdü, amma `cv_versions` sətirləri panel
-- düyməsini ("Arxivi idxal et") gözləyirdi. Deploy-dan sonra saytın əsas CV-si
-- hələ də köhnə "Kompakt — Elachi" idi. Sahibin sözü: "saytda elachidi … gic
-- gic cvleri … yaratda qoy ora".
--
-- Bu dəfə addım düyməyə qalmır, çünki sahib onu açıq istədi: sayt iki CV
-- göstərməlidir və başqa heç nə.
--
-- Nə edir:
--   1. "Full Stack" və "Academic" (`file`, en) sətirlərini yaradır; varsa,
--      fayl yolunu yeniləyir. Açar `cv-import.ts` ilə eynidir (kind + label +
--      lang), yəni sonra düyməyə basmaq dublikat yaratmır.
--   2. Qalan BÜTÜN versiyaları gizlədir və söndürür (`is_public`, `is_active`
--      = false). Heç nə silinmir — paneldən bir kliklə geri açılır.
--   3. "Full Stack"-i ingilis dilində əsas edir. Azərbaycan dilində aktiv CV
--      qalmır; ana səhifə onda ingiliscəyə düşür (`page.tsx`).
--
-- Təkrar işləsə nəticə eynidir.

INSERT INTO cv_versions (label, lang, kind, options, snapshot, pdf_path, docx_path, is_public)
SELECT v.label, 'en', 'file', '{}'::jsonb,
       jsonb_build_object(
           'generatedAt', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
           'lang', 'en',
           'name', 'Humbat Jamalov',
           'role', 'Full Stack Engineer & Researcher',
           'contact', '[]'::jsonb,
           'summary', '',
           'sections', '[]'::jsonb,
           'skills', '[]'::jsonb
       ),
       v.pdf, NULL, true
FROM (VALUES
    ('Full Stack', 'cv/humbat-jamalov-full-stack.pdf'),
    ('Academic',   'cv/humbat-jamalov-academic.pdf')
) AS v(label, pdf)
WHERE NOT EXISTS (
    SELECT 1 FROM cv_versions c
    WHERE c.kind = 'file' AND c.label = v.label AND c.lang = 'en'
);

UPDATE cv_versions
SET pdf_path = CASE label
        WHEN 'Full Stack' THEN 'cv/humbat-jamalov-full-stack.pdf'
        ELSE 'cv/humbat-jamalov-academic.pdf'
    END,
    docx_path = NULL,
    is_public = true
WHERE kind = 'file' AND lang = 'en' AND label IN ('Full Stack', 'Academic');

-- Köhnələr: gizlət və söndür. Aktiv bayrağı ƏVVƏL hamıdan götürülür — "hər
-- dildə bir aktiv" qismi unikal indeksi (0004) aralıq vəziyyətdə iki aktivə
-- icazə vermir.
UPDATE cv_versions
SET is_public = false
WHERE is_public
  AND NOT (kind = 'file' AND lang = 'en' AND label IN ('Full Stack', 'Academic'));

UPDATE cv_versions SET is_active = false WHERE is_active;

UPDATE cv_versions
SET is_active = true
WHERE kind = 'file' AND lang = 'en' AND label = 'Full Stack';
