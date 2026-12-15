-- 0016_icpc_2027_nef.sql — ICPC Northern Eurasia Finals 2026 (Tbilisi): Honorable Mention.
--
-- TƏLƏB (2026-12-15, sahib): "gürcüstana getdik gəldik və ICPC-dən honorable
-- mention qazandıq — sayta, CV-yə, hər yerə əlavə et".
--
-- Komanda «UFAZ 5» (Gurbanov, Huseynov, Jamalov; məşqçi Gadir Rustamli)
-- Azərbaycan Regional-dan (0011) Northern Eurasia Finals-a keçdi: Tbilisi,
-- SKILLWILL, 11–13 dekabr 2026, əsas tur 13 dekabr. Ad və tarix yarışın rəsmi
-- səhifəsindən (nerc.itmo.ru/regional/nef-2026.html) və dəvət məktubundan.
-- Sertifikat hələ gəlməyib — media yoxdur; gələndə panel ilə və ya növbəti
-- miqrasiya ilə əlavə olunur.
--
-- id-dəki il ICPC mövsümüdür (0011-ə bax): 2026/27 mövsümü → `2027`.
--
-- 0011-in regional elementi "advanced to the next stage" deyirdi; indi bu
-- mərhələnin adı bəllidir. Mətn yalnız HƏLƏ 0011-dəki halındadırsa dəyişir —
-- sahib paneldən redaktə edibsə, toxunulmur. Təkrar işləsə heç nə dəyişmir.

INSERT INTO items (id, type, subtype, title, description, date_year, date_month, date_day,
                   published, sort_index, details)
VALUES (
    'icpc-2027-nef', 'academic', 'extra_activities',
    'ICPC Northern Eurasia Finals 2027',
    'Competed in the ICPC Northern Eurasia Finals at the Tbilisi site (Georgia) on 13 December 2026 as team UFAZ 5, after finishing as the top French-Azerbaijani University team at the Azerbaijan Regional Contest. The team received an Honorable Mention.',
    2026, 12, 13, true,
    (SELECT coalesce(max(sort_index), 0) + 1 FROM items),
    '{
        "organization": "ICPC Foundation / ITMO University (Northern Eurasia)",
        "position": "Contestant",
        "award": "Honorable Mention",
        "duration": "5 Hours",
        "place": "Tbilisi, Georgia"
    }'::jsonb
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO item_translations (item_id, lang, title, description)
SELECT v.item_id, v.lang, v.title, v.description
FROM (VALUES
    ('icpc-2027-nef', 'en',
     'ICPC Northern Eurasia Finals 2027',
     'Competed in the ICPC Northern Eurasia Finals at the Tbilisi site (Georgia) on 13 December 2026 as team UFAZ 5, after finishing as the top French-Azerbaijani University team at the Azerbaijan Regional Contest. The team received an Honorable Mention.'),
    ('icpc-2027-nef', 'az',
     'ICPC Şimali Avrasiya Finalı 2027',
     '13 dekabr 2026-da ICPC Northern Eurasia Finals yarışmasında Tbilisi (Gürcüstan) məntəqəsində «UFAZ 5» komandası ilə iştirak. Komanda bu mərhələyə Azərbaycan Regional yarışmasında UFAZ-ın ən yaxşı komandası kimi keçmişdi və Honorable Mention (fəxri qeyd) aldı.')
) AS v(item_id, lang, title, description)
WHERE EXISTS (SELECT 1 FROM items i WHERE i.id = v.item_id)
ON CONFLICT DO NOTHING;

INSERT INTO item_tags (item_id, tag_id)
SELECT 'icpc-2027-nef', t.id
FROM (VALUES ('icpc'), ('algorithms'), ('data-structures'), ('olympiad'),
             ('competitive-programming'), ('graphs'), ('dynamic-programming'),
             ('greedy-algorithms'), ('c++'), ('problem-solving'), ('ufaz')) AS t(id)
WHERE EXISTS (SELECT 1 FROM items x WHERE x.id = 'icpc-2027-nef')
  AND EXISTS (SELECT 1 FROM tags  y WHERE y.id = t.id)
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- Regional elementi: "next stage" → Northern Eurasia Finals (yalnız 0011 mətni qalıbsa)
-- ---------------------------------------------------------------------------

UPDATE item_translations
SET description = 'Competed in the ICPC Azerbaijan Regional Contest on 8 November 2026 and received Honors, finishing 21st. The team was the top-ranked team from the French-Azerbaijani University and advanced to the ICPC Northern Eurasia Finals, held in Tbilisi, Georgia, in December 2026, where it received an Honorable Mention.'
WHERE item_id = 'icpc-2027-regional' AND lang = 'en'
  AND description = 'Competed in the ICPC Azerbaijan Regional Contest on 8 November 2026 and received Honors, finishing 21st. The team was the top-ranked team from the French-Azerbaijani University and advanced to the next stage of the contest, held in Georgia on 11–13 December 2026.';

UPDATE item_translations
SET description = '8 noyabr 2026-da ICPC Azərbaycan Regional yarışmasında iştirak: 21-ci yer və Honors sertifikatı. Komanda UFAZ-ın ən yüksək nəticə göstərən komandası oldu və ICPC Northern Eurasia Finals-a keçdi — Tbilisi, dekabr 2026, Honorable Mention.'
WHERE item_id = 'icpc-2027-regional' AND lang = 'az'
  AND description = '8 noyabr 2026-da ICPC Azərbaycan Regional yarışmasında iştirak: 21-ci yer və Honors sertifikatı. Komanda UFAZ-ın ən yüksək nəticə göstərən komandası oldu və yarışmanın növbəti mərhələsinə keçdi — Gürcüstan, 11–13 dekabr 2026.';

UPDATE items
SET description = 'Competed in the ICPC Azerbaijan Regional Contest on 8 November 2026 and received Honors, finishing 21st. The team was the top-ranked team from the French-Azerbaijani University and advanced to the ICPC Northern Eurasia Finals, held in Tbilisi, Georgia, in December 2026, where it received an Honorable Mention.',
    updated_at = now()
WHERE id = 'icpc-2027-regional'
  AND description = 'Competed in the ICPC Azerbaijan Regional Contest on 8 November 2026 and received Honors, finishing 21st. The team was the top-ranked team from the French-Azerbaijani University and advanced to the next stage of the contest, held in Georgia on 11–13 December 2026.';
