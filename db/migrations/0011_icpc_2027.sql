-- 0011_icpc_2027.sql — ICPC 2027 mövsümü: Qualification və Regional nəticələri.
--
-- TƏLƏB (2026-11-28, sahib): yeni ICPC sertifikatları gəldi, «seliqe ile saytda
-- yerlesdir». Komanda Regional-da UFAZ-ın birinci komandası oldu və növbəti
-- mərhələyə keçdi (Gürcüstan, 11–13 dekabr 2026).
--
-- ---------------------------------------------------------------------------
-- İL — MÖVSÜMDÜR, YARIŞIN İLİ DEYİL
-- ---------------------------------------------------------------------------
--
-- Sertifikat faylları ICPC-nin mövsüm adı ilə gəlir: `2027-ICPC …` faylının
-- içində «The 2026 ICPC Azerbaijan Qualification, 11 October 2026» yazılıb.
-- Saytdakı köhnə elementlər də belədir (`icpc-2026-qualification` = oktyabr
-- 2025). Ona görə id və başlıq `2027`-dir, tarix sütunları isə yarışın öz
-- günüdür — sertifikatdan oxundu.
--
-- ---------------------------------------------------------------------------
-- TƏKRAR İŞLƏSƏ VƏ BOŞ BAZADA ZİYAN VERMİR
-- ---------------------------------------------------------------------------
--
-- Elementlər `ON CONFLICT DO NOTHING` ilədir: sahib paneldən redaktə edibsə,
-- üzərinə yazılmır. Media və teqlər `WHERE EXISTS` ilədir (0008-in dərsi:
-- `ON CONFLICT` xarici açarı tutmur) — boş bazada (CI) teq yoxdur, sətir
-- səssizcə atlanır. Media üçün unikal açar yoxdur, ona görə `NOT EXISTS`
-- eyni faylın ikinci dəfə yazılmasının qarşısını alır.

INSERT INTO items (id, type, subtype, title, description, date_year, date_month, date_day,
                   published, sort_index, details, legacy_folder)
VALUES
(
    'icpc-2027-qualification', 'academic', 'extra_activities',
    'ICPC Azerbaijan Qualification 2027',
    'Competed in the Azerbaijan Qualification round of the International Collegiate Programming Contest (ICPC) on 11 October 2026. The team finished 27th and received the Third Award together with a High Honor certificate, qualifying for the Azerbaijan Regional Contest.',
    2026, 10, 11, true,
    (SELECT coalesce(max(sort_index), 0) + 1 FROM items),
    '{
        "organization": "ICPC Foundation / Azerbaijan Higher Education Institutions",
        "position": "Contestant",
        "award": "Third Award · High Honor",
        "score": "27th Place",
        "duration": "5 Hours",
        "place": "French-Azerbaijani University"
    }'::jsonb,
    'fixed_data/academic/extra_activities/icpc_2027_qualification'
),
(
    'icpc-2027-regional', 'academic', 'extra_activities',
    'ICPC Azerbaijan Regional Contest 2027',
    'Competed in the ICPC Azerbaijan Regional Contest on 8 November 2026 and received Honors, finishing 21st. The team was the top-ranked team from the French-Azerbaijani University and advanced to the next stage of the contest, held in Georgia on 11–13 December 2026.',
    2026, 11, 8, true,
    (SELECT coalesce(max(sort_index), 0) + 2 FROM items),
    '{
        "organization": "ICPC Foundation / Azerbaijan Higher Education Institutions",
        "position": "Contestant",
        "award": "Honors · Top UFAZ team",
        "score": "21st Place",
        "duration": "5 Hours",
        "place": "French-Azerbaijani University"
    }'::jsonb,
    'fixed_data/academic/extra_activities/icpc_2027_regional'
)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- TƏRCÜMƏLƏR — sayt 'az' sətrini oxuyur (ac8b7b6), yoxdursa panel onu
-- «tərcüməsiz» kimi göstərir.
-- ---------------------------------------------------------------------------

INSERT INTO item_translations (item_id, lang, title, description)
SELECT v.item_id, v.lang, v.title, v.description
FROM (VALUES
    ('icpc-2027-qualification', 'en',
     'ICPC Azerbaijan Qualification 2027',
     'Competed in the Azerbaijan Qualification round of the International Collegiate Programming Contest (ICPC) on 11 October 2026. The team finished 27th and received the Third Award together with a High Honor certificate, qualifying for the Azerbaijan Regional Contest.'),
    ('icpc-2027-qualification', 'az',
     'ICPC Azərbaycan Seçmə Turu 2027',
     'Beynəlxalq Tələbə Proqramlaşdırma Yarışmasının (ICPC) Azərbaycan seçmə turunda 11 oktyabr 2026-da iştirak. Komanda 27-ci yeri tutdu, Üçüncü Mükafat və High Honor sertifikatı aldı və Azərbaycan Regional yarışmasına vəsiqə qazandı.'),
    ('icpc-2027-regional', 'en',
     'ICPC Azerbaijan Regional Contest 2027',
     'Competed in the ICPC Azerbaijan Regional Contest on 8 November 2026 and received Honors, finishing 21st. The team was the top-ranked team from the French-Azerbaijani University and advanced to the next stage of the contest, held in Georgia on 11–13 December 2026.'),
    ('icpc-2027-regional', 'az',
     'ICPC Azərbaycan Regional Yarışması 2027',
     '8 noyabr 2026-da ICPC Azərbaycan Regional yarışmasında iştirak: 21-ci yer və Honors sertifikatı. Komanda UFAZ-ın ən yüksək nəticə göstərən komandası oldu və yarışmanın növbəti mərhələsinə keçdi — Gürcüstan, 11–13 dekabr 2026.')
) AS v(item_id, lang, title, description)
WHERE EXISTS (SELECT 1 FROM items i WHERE i.id = v.item_id)
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- MEDİA — fayllar repo-dadır (`public/fixed_data/…`), image ilə gedir.
-- ---------------------------------------------------------------------------

INSERT INTO media (item_id, kind, title, storage_path, sort_index)
SELECT v.item_id, 'pdf', v.title, v.path, v.ord
FROM (VALUES
    ('icpc-2027-qualification', 'ICPC 2027 Qualification — Third Award',
     'fixed_data/academic/extra_activities/icpc_2027_qualification/2027-ICPC Azerbaijan Qualification-Humbat Jamalov-MEDAL.pdf', 0),
    ('icpc-2027-qualification', 'ICPC 2027 Qualification — High Honor',
     'fixed_data/academic/extra_activities/icpc_2027_qualification/2027-ICPC Azerbaijan Qualification-Humbat Jamalov-HONORABLE.pdf', 1),
    ('icpc-2027-qualification', 'ICPC 2027 Qualification — 27th Place',
     'fixed_data/academic/extra_activities/icpc_2027_qualification/2027-ICPC Azerbaijan Qualification-Humbat Jamalov-PLACE.pdf', 2),
    ('icpc-2027-qualification', 'ICPC 2027 Qualification — Certificate of Achievement',
     'fixed_data/academic/extra_activities/icpc_2027_qualification/2027-ICPC Azerbaijan Qualification-Humbat Jamalov-CHALLENGE.pdf', 3),
    ('icpc-2027-regional', 'ICPC 2027 Regional — Honors',
     'fixed_data/academic/extra_activities/icpc_2027_regional/2027-ICPC Azerbaijan-Humbat Jamalov-MEDAL.pdf', 0),
    ('icpc-2027-regional', 'ICPC 2027 Regional — 21st Place',
     'fixed_data/academic/extra_activities/icpc_2027_regional/2027-ICPC Azerbaijan-Humbat Jamalov-PLACE.pdf', 1)
) AS v(item_id, title, path, ord)
WHERE EXISTS (SELECT 1 FROM items i WHERE i.id = v.item_id)
  AND NOT EXISTS (SELECT 1 FROM media m WHERE m.item_id = v.item_id AND m.storage_path = v.path);

-- ---------------------------------------------------------------------------
-- TEQLƏR — yalnız mövcud olanlar (köhnə ICPC elementlərinin teqləri)
-- ---------------------------------------------------------------------------

INSERT INTO item_tags (item_id, tag_id)
SELECT i.id, t.id
FROM (VALUES ('icpc-2027-qualification'), ('icpc-2027-regional')) AS i(id)
CROSS JOIN (VALUES ('icpc'), ('algorithms'), ('data-structures'), ('olympiad'),
                   ('competitive-programming'), ('graphs'), ('dynamic-programming'),
                   ('greedy-algorithms'), ('c++'), ('problem-solving'), ('ufaz')) AS t(id)
WHERE EXISTS (SELECT 1 FROM items x WHERE x.id = i.id)
  AND EXISTS (SELECT 1 FROM tags  y WHERE y.id = t.id)
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- AZira — Play Store linki (tətbiq 2026-05-dən mağazadadır)
-- ---------------------------------------------------------------------------
--
-- 0009 yalnız GitHub linkini yazmışdı. Sahib paneldən özü link qoyubsa,
-- toxunulmur: `WHERE … IS NULL`.

UPDATE items
SET details = details || '{"play_store_url": "https://play.google.com/store/apps/details?id=com.jamalzadeh.azira"}'::jsonb,
    updated_at = now()
WHERE id = 'azira-mobile'
  AND details->>'play_store_url' IS NULL;
