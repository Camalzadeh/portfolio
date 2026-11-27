-- 0010_domain_move.sql — saytlar yeni domenlərə köçdü (2026-11-27).
--
-- TƏLƏB (2026-11-27, sahib): sayt `jamalzadeh.inmytime.me`-dən
-- `jamalzadeh.me`-yə keçir, qalan saytlar da öz adlarını aldı:
--
--   jamalzadeh.inmytime.me        -> jamalzadeh.me
--   kdc.inmytime.me               -> kdc.jamalzadeh.me
--   maktap.inmytime.me            -> maktap.study
--   research-assistant.inmytime.me -> ai-academy.jamalzadeh.me/research-assistant/
--   ml-final-project.inmytime.me  -> ai-academy.jamalzadeh.me/ml-final-project/
--   code.inmytime.me              -> code.jamalzadeh.me
--
-- `inmytime.me` və `astem.inmytime.me` dəyişmir (Vercel-dədir).
--
-- ---------------------------------------------------------------------------
-- NİYƏ 0006 VƏ 0009 REDAKTƏ OLUNMUR
-- ---------------------------------------------------------------------------
--
-- Onlar hostda artıq tətbiq olunub və runner checksum-u yoxlayır — məzmunu
-- dəyişən tətbiq olunmuş fayl deploy-u DAYANDIRIR. Ona görə köhnə ünvan
-- onlarda qalır və boş bazada da əvvəlcə köhnə yazılır, sonra bu fayl düzəldir.
--
-- ---------------------------------------------------------------------------
-- YALNIZ KÖHNƏ DƏYƏRİ SAXLAYAN SƏTİR DƏYİŞİR
-- ---------------------------------------------------------------------------
--
-- `sites.url` və `items.details->>'web_url'` paneldən redaktə olunur. Sahib
-- ünvanı özü artıq dəyişibsə (və ya başqa bir şey yazıbsa), bu fayl ona
-- toxunmur: `WHERE` dəqiq köhnə dəyəri tələb edir. Sondakı `/` fərq sayılmır
-- (`https://kdc.inmytime.me/` da köhnə dəyərdir).
--
-- ⚠️ BOŞ BAZADA DA OTURMALIDIR. CI miqrasiyaları idxaldan ƏVVƏL, boş bazada
-- işlədir (0008-in 2026-09-25 dərsi). Burada yalnız `UPDATE … WHERE` var —
-- uyğun sətir yoxdursa heç nə etmir, xarici açar yazılmır. Təkrar işləsə də
-- ziyansızdır: ikinci dəfə köhnə dəyər tapılmır.
--
-- Köhnə adlar hostda yenilərinə yönləndirilir, yəni bu fayl işləməsə də
-- linklər ölmür — sadəcə saytda köhnə ad görünür.

-- ---------------------------------------------------------------------------
-- 1. `/sites` siyahısı
-- ---------------------------------------------------------------------------

UPDATE sites AS s
SET url = m.new_url
FROM (VALUES
    ('https://jamalzadeh.inmytime.me',         'https://jamalzadeh.me'),
    ('https://kdc.inmytime.me',                'https://kdc.jamalzadeh.me'),
    ('https://maktap.inmytime.me',             'https://maktap.study'),
    ('https://research-assistant.inmytime.me', 'https://ai-academy.jamalzadeh.me/research-assistant/'),
    ('https://ml-final-project.inmytime.me',   'https://ai-academy.jamalzadeh.me/ml-final-project/'),
    ('https://code.inmytime.me',               'https://code.jamalzadeh.me')
) AS m(old_url, new_url)
WHERE rtrim(s.url, '/') = m.old_url;

-- ---------------------------------------------------------------------------
-- 2. Layihələrin sayt linki (`items.details.web_url`)
-- ---------------------------------------------------------------------------
--
-- 0009 `portfolio-site` üçün köhnə ünvanı yazıb. Digər layihələr idxaldan
-- gəlir və eyni ünvanları daşıya bilər — eyni qayda ilə onlar da düzəlir.

UPDATE items AS i
SET details = jsonb_set(i.details, '{web_url}', to_jsonb(m.new_url))
FROM (VALUES
    ('https://jamalzadeh.inmytime.me',         'https://jamalzadeh.me'),
    ('https://kdc.inmytime.me',                'https://kdc.jamalzadeh.me'),
    ('https://maktap.inmytime.me',             'https://maktap.study'),
    ('https://research-assistant.inmytime.me', 'https://ai-academy.jamalzadeh.me/research-assistant/'),
    ('https://ml-final-project.inmytime.me',   'https://ai-academy.jamalzadeh.me/ml-final-project/'),
    ('https://code.inmytime.me',               'https://code.jamalzadeh.me')
) AS m(old_url, new_url)
WHERE rtrim(i.details ->> 'web_url', '/') = m.old_url;
