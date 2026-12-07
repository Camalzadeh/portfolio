-- 0013_headline_experience.sql — Təcrübə bölməsi yalnız dörd iş, Digital
-- Research Lab adı, dərc olunmuş preprint, tədqiqatçı profili (2026-12-07).
--
-- TƏLƏB (2026-12-07, sahib): sayt "Mobile & Backend Engineer" deyirdi və
-- Təcrübə bölməsində iş olmayan qeydlər vardı. Başlıq artıq "Full Stack
-- Engineer & Researcher"-dir (kodda, `site-copy.ts`). Təcrübədə yalnız bu dörd
-- iş qalır, ən yenisi əvvəldə:
--
--   1. Junior Full Stack Engineer — Digital Research Lab (eiGroup), iyul 2026 →
--   2. Founder — Maktap, iyun 2026 →
--   3. Freelance Full Stack Engineer, may 2024 – fevral 2026 (müştəri məxfidir)
--   4. IT Intern — Buta Group Azerbaijan, aprel – avqust 2024
--
-- Nə edir:
--   1. Dörd qeydi Təcrübədən "Achievements & Activities"-ə KÖÇÜRÜR (type =
--      'academic', subtype = 'extra_activities'): iki hakaton, Startup School,
--      IsDB könüllülüyü. Silinmir, gizlədilmir — sadəcə yeri dəyişir.
--   2. Maktap üçün AYRICA təcrübə qeydi yaradır (`maktap-founder`). `maktap`
--      layihə qeydi olduğu kimi qalır: biri məhsulu, digəri rolu təsvir edir.
--   3. eiGroup → "Digital Research Lab (eiGroup)"; freelance və Buta qeydlərinin
--      tarixləri və mətni.
--   4. Guardrail tədqiqatı artıq preprintdir (Zenodo, 05.12.2026): başlıq,
--      mətn, DOI linki. Üç məqaləyə `authors` və `venue` yazılır — ana səhifə
--      nəşrlər siyahısını onlardan qurur.
--   5. `settings.socials`-a Google Scholar və ORCID linkləri.
--   6. Ana səhifədə seçilmiş layihələr: Maktap, AZira, InMyTime, Signa, CLI
--      benchmark, bu sayt — və onların kart mətni (`summary`).
--
-- ---------------------------------------------------------------------------
-- SAHİBİN PANEL REDAKTƏSİ QORUNUR (0012 ilə eyni qayda)
-- ---------------------------------------------------------------------------
--
-- Mətn yalnız HƏLƏ köhnə halındadırsa dəyişir (`md5(description) = …`, başlıq
-- üçün `title = …`, details üçün köhnə dəyər). `en` tərcümə sətri `items`-dən
-- ƏVVƏL yenilənir, çünki şərt `items` dəyişəndən sonra tutmur. Yeni qeydlər
-- `ON CONFLICT DO NOTHING`, teq/media/tərcümə `WHERE EXISTS` ilə.
-- Boş bazada (CI) UPDATE-lərin heç biri uyğun gəlmir, yalnız `maktap-founder`
-- yaranır — keçir.


-- 1. TƏCRÜBƏDƏN KÖÇÜR ------------------------------------------------------

UPDATE items SET type = 'academic', subtype = 'extra_activities', updated_at = now()
WHERE type = 'experience'
  AND id IN ('hackathon-sustainable-design', 'metro-hackathon-2026', 'startup-school-3-acceleration', 'isdb-liaison-officer');


-- 2. MAKTAP — TƏCRÜBƏ QEYDİ -------------------------------------------------

INSERT INTO items (id, type, subtype, title, description, date_year, date_month, published, sort_index, details)
VALUES ('maktap-founder', 'experience', 'founder', $t$Founder — Maktap$t$,
    $t$Founded Maktap in June 2026 and run it alone: product, data, backend, Android app, design and releases.

Maktap is an information platform for Azerbaijani schools — schools, teachers, lessons, olympiad winners and news. It is built on the public school registry, which I scraped and normalised into a clean dataset. The MVP shipped in June 2026; Maktap 2.1 (September 2026) added a new design system, a dark theme, Azerbaijani, Russian and English, unified search and a mode that keeps working on weak connections.$t$,
    2026, 6, true, (SELECT coalesce(max(sort_index), 0) + 1 FROM items),
    $t${"position": "Founder", "organization": "Maktap", "place": "Baku, Azerbaijan", "duration": "Jun 2026 – present", "web_url": "https://maktap.study", "play_store_url": "https://play.google.com/store/apps/details?id=com.jamalzadeh.maktap"}$t$::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO item_translations (item_id, lang, title, description)
SELECT 'maktap-founder', 'en', $t$Founder — Maktap$t$, $t$Founded Maktap in June 2026 and run it alone: product, data, backend, Android app, design and releases.

Maktap is an information platform for Azerbaijani schools — schools, teachers, lessons, olympiad winners and news. It is built on the public school registry, which I scraped and normalised into a clean dataset. The MVP shipped in June 2026; Maktap 2.1 (September 2026) added a new design system, a dark theme, Azerbaijani, Russian and English, unified search and a mode that keeps working on weak connections.$t$
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'maktap-founder') ON CONFLICT DO NOTHING;

INSERT INTO item_translations (item_id, lang, title, description)
SELECT 'maktap-founder', 'az', $t$Qurucu — Maktap$t$, $t$Maktap-ı iyun 2026-da qurmuşam və təkbaşına aparıram: məhsul, data, backend, Android tətbiqi, dizayn və buraxılışlar.

Maktap Azərbaycan məktəbləri üçün informasiya platformasıdır — məktəblər, müəllimlər, dərslər, olimpiada qalibləri və xəbərlər. Açıq məktəb reyestri üzərində qurulub: onu toplayıb təmiz datasetə çevirmişəm. MVP iyun 2026-da çıxdı; Maktap 2.1 (sentyabr 2026) yeni dizayn sistemi, tünd tema, azərbaycan, rus və ingilis dilləri, vahid axtarış və zəif internetdə işləyən rejim gətirdi.$t$
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'maktap-founder') ON CONFLICT DO NOTHING;

INSERT INTO item_tags (item_id, tag_id)
SELECT 'maktap-founder', t.id FROM (VALUES ('startup'), ('full-stack'), ('flutter'), ('django'), ('mobile-development'), ('backend'), ('production')) AS t(id)
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'maktap-founder')
  AND EXISTS (SELECT 1 FROM tags g WHERE g.id = t.id)
ON CONFLICT DO NOTHING;


-- 3. DİGƏR ÜÇ İŞ ------------------------------------------------------------

-- eigroup-full-stack: yalnız təşkilatın adı (təsvir olduğu kimi qalır).
UPDATE item_translations SET title = $t$Junior Full Stack Engineer — Digital Research Lab (eiGroup)$t$
WHERE item_id = 'eigroup-full-stack' AND lang = 'en' AND title = $t$Junior Full Stack Engineer — eiGroup$t$;
UPDATE item_translations SET title = $t$Junior Full Stack Mühəndis — Digital Research Lab (eiGroup)$t$
WHERE item_id = 'eigroup-full-stack' AND lang = 'az' AND title = $t$Junior Full Stack Mühəndis — eiGroup$t$;
UPDATE items SET title = $t$Junior Full Stack Engineer — Digital Research Lab (eiGroup)$t$, updated_at = now()
WHERE id = 'eigroup-full-stack' AND title = $t$Junior Full Stack Engineer — eiGroup$t$;
UPDATE items SET details = details || $t${"organization": "Digital Research Lab (eiGroup)"}$t$::jsonb, updated_at = now()
WHERE id = 'eigroup-full-stack' AND details->>'organization' = 'eiGroup (Digital Research Lab)';

-- middle-mobile-fullstack-dev: mətn sahibin verdiyi faktlardan; müştərinin adı YOXDUR.
UPDATE item_translations SET description = $t$Built three production applications end to end over 1 year and 10 months, part-time and hybrid, for a client whose name stays confidential.

* **Mobile (Flutter, Clean Architecture):** three apps. The main one was a full-stack system built over a year — JWT auth, text-to-speech and media, PDF generation, Remote Config and CI/CD. The second shipped in three months with native Google sign-in, deep linking and an in-app admin panel. The third is for data visualisation.

* **Backend (Django, PostgreSQL, Redis):** RBAC admin panels, a CRM and multilingual content.

* **Integrations:** Gemini, Google Translate, AWS, Firebase Cloud Messaging and Resend.$t$
WHERE item_id = 'middle-mobile-fullstack-dev' AND lang = 'en' AND md5(description) = '4e1b21e8d49e137210dc592e07bcecbc';
UPDATE item_translations SET description = $t$Məxfi qalan müştəri üçün 1 il 10 ay ərzində, part-time və hibrid, üç istehsal tətbiqini başdan sona qurmuşam.

* **Mobil (Flutter, Clean Architecture):** üç tətbiq. Əsası bir il ərzində qurulan full-stack sistem idi — JWT, mətnin səsləndirilməsi və media, PDF, Remote Config və CI/CD. İkincisi üç ayda çıxdı: native Google girişi, deep linking və tətbiqdaxili admin panel. Üçüncüsü data vizuallaşdırması üçündür.

* **Backend (Django, PostgreSQL, Redis):** RBAC-lı admin panellər, CRM və çoxdilli kontent.

* **İnteqrasiyalar:** Gemini, Google Translate, AWS, Firebase Cloud Messaging və Resend.$t$
WHERE item_id = 'middle-mobile-fullstack-dev' AND lang = 'az' AND md5(description) = '3478a440d3ff8526381172e507a919a3';
UPDATE items SET description = $t$Built three production applications end to end over 1 year and 10 months, part-time and hybrid, for a client whose name stays confidential.

* **Mobile (Flutter, Clean Architecture):** three apps. The main one was a full-stack system built over a year — JWT auth, text-to-speech and media, PDF generation, Remote Config and CI/CD. The second shipped in three months with native Google sign-in, deep linking and an in-app admin panel. The third is for data visualisation.

* **Backend (Django, PostgreSQL, Redis):** RBAC admin panels, a CRM and multilingual content.

* **Integrations:** Gemini, Google Translate, AWS, Firebase Cloud Messaging and Resend.$t$,
    updated_at = now()
WHERE id = 'middle-mobile-fullstack-dev' AND md5(description) = '4e1b21e8d49e137210dc592e07bcecbc';
UPDATE items SET details = details || $t${"duration": "May 2024 – Feb 2026", "place": "Hybrid, Baku"}$t$::jsonb, updated_at = now()
WHERE id = 'middle-mobile-fullstack-dev' AND details->>'duration' = '1 Year 10 Months';

-- Teqlər mətnə uyğun: Whisper və Unsplash sahibin verdiyi faktlarda yoxdur.
DELETE FROM item_tags WHERE item_id = 'middle-mobile-fullstack-dev' AND tag_id IN ('whisper-ai', 'unsplash');
INSERT INTO item_tags (item_id, tag_id)
SELECT 'middle-mobile-fullstack-dev', t.id FROM (VALUES ('postgresql'), ('crm')) AS t(id)
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'middle-mobile-fullstack-dev')
  AND EXISTS (SELECT 1 FROM tags g WHERE g.id = t.id)
ON CONFLICT DO NOTHING;

-- buta-group-internship: təsvir qalır, yalnız şirkətin tam adı və tarixlər.
UPDATE items SET details = details || $t${"organization": "Buta Group Azerbaijan", "duration": "Apr 2024 – Aug 2024"}$t$::jsonb, updated_at = now()
WHERE id = 'buta-group-internship' AND details->>'organization' = 'Buta Grup';


-- 4. NƏŞRLƏR ----------------------------------------------------------------

-- context-compression-llm-guardrails: əlyazma idi, indi Zenodo preprintidir.
-- Rəqəmlər v1-in abstraktından götürülüb (DOI 10.5281/zenodo.24845443).
UPDATE item_translations SET title = $t$When to Summarise: Survival-Discounted Fold Timing for Multi-Turn LLM Guardrails$t$, description = $t$Preprint, published on Zenodo in December 2026 — the research behind the guardrail memory of the AI agent I built at Digital Research Lab (eiGroup).

An input guardrail that screens every user message with a per-token-billed LLM classifier needs conversation context to stop multi-turn attacks, and every token of that context is paid again on every later turn. Summarising older turns helps, but each refresh of the summary (a fold) is itself a paid call. The paper treats the timing of folds as an economic decision: a finite-horizon dynamic programme, re-planned every turn and discounted by a conversation-length survival curve counted on 55,295 public conversations.

In simulation the policy stays within 1.3% of an offline oracle, while a fixed window costs 6.5–26.1% more. In two replays of logged conversations through the deployed code it used 19.6% and 15.8% fewer tokens than a fixed window; in the first it cut fold calls from 655 to 14 and made no conversation costlier. On a small delayed-trigger attack corpus it caught 5 of 6 attacks, as full history did, with 3 fold calls where a fixed schedule made 178.$t$
WHERE item_id = 'context-compression-llm-guardrails' AND lang = 'en' AND md5(description) = 'bf488a183436e1537b0bccdfd8b579b2';
UPDATE item_translations SET title = $t$Nə vaxt xülasə etməli: çoxaddımlı LLM guardrail-ları üçün yaşama ehtimalı ilə endirimli fold vaxtı$t$, description = $t$Preprint, Zenodo-da dekabr 2026-da dərc olunub — Digital Research Lab-da (eiGroup) qurduğum AI agentin guardrail yaddaşının arxasındakı tədqiqat.

Hər istifadəçi mesajını tokenə görə ödənilən LLM klassifikatoru ilə yoxlayan guardrail çoxaddımlı hücumları tutmaq üçün söhbət kontekstinə ehtiyac duyur, və o kontekstin hər tokeni sonrakı hər addımda yenidən ödənilir. Köhnə addımları xülasə etmək kömək edir, amma xülasənin hər yenilənməsi (fold) özü də pullu çağırışdır. Məqalə fold-un vaxtını iqtisadi qərar kimi qoyur: hər addımda yenidən planlanan, 55 295 açıq söhbət üzərində sayılmış söhbət uzunluğu yaşama əyrisi ilə endirimli sonlu üfüqlü dinamik proqramlaşdırma.

Simulyasiyada siyasət oflayn oracle-dan 1.3%-dən çox uzaqlaşmır, sabit pəncərə isə 6.5–26.1% baha başa gəlir. Qeydə alınmış söhbətlərin deploy olunmuş kodla iki təkrarında sabit pəncərədən 19.6% və 15.8% az token işlətdi; birincidə fold çağırışlarını 655-dən 14-ə endirdi və heç bir söhbəti bahalaşdırmadı. Kiçik gecikmiş-trigger hücum korpusunda 6 hücumdan 5-ni tutdu — tam tarixçə qədər — sabit cədvəlin 178 fold çağırışı yerinə 3 çağırışla.$t$
WHERE item_id = 'context-compression-llm-guardrails' AND lang = 'az' AND md5(description) = '4d76f56bc46bd0fce9e5f12e619fc68c';
UPDATE items SET title = $t$When to Summarise: Survival-Discounted Fold Timing for Multi-Turn LLM Guardrails$t$, description = $t$Preprint, published on Zenodo in December 2026 — the research behind the guardrail memory of the AI agent I built at Digital Research Lab (eiGroup).

An input guardrail that screens every user message with a per-token-billed LLM classifier needs conversation context to stop multi-turn attacks, and every token of that context is paid again on every later turn. Summarising older turns helps, but each refresh of the summary (a fold) is itself a paid call. The paper treats the timing of folds as an economic decision: a finite-horizon dynamic programme, re-planned every turn and discounted by a conversation-length survival curve counted on 55,295 public conversations.

In simulation the policy stays within 1.3% of an offline oracle, while a fixed window costs 6.5–26.1% more. In two replays of logged conversations through the deployed code it used 19.6% and 15.8% fewer tokens than a fixed window; in the first it cut fold calls from 655 to 14 and made no conversation costlier. On a small delayed-trigger attack corpus it caught 5 of 6 attacks, as full history did, with 3 fold calls where a fixed schedule made 178.$t$,
    details = (details - 'status') || $t${"position": "Sole author", "organization": "Digital Research Lab (eiGroup)", "status": "Preprint", "score": "19.6% fewer tokens than a fixed window (replay)", "authors": "H. Jamalov", "venue": "Preprint, Zenodo, 2026", "doi": "10.5281/zenodo.24845443"}$t$::jsonb,
    date_year = 2026, date_month = 12, date_day = 5,
    updated_at = now()
WHERE id = 'context-compression-llm-guardrails' AND md5(description) = 'bf488a183436e1537b0bccdfd8b579b2';

INSERT INTO media (item_id, kind, title, external_url, sort_index)
SELECT 'context-compression-llm-guardrails', 'url', $t$Zenodo (DOI 10.5281/zenodo.24845443)$t$, $t$https://doi.org/10.5281/zenodo.24845443$t$, 0
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'context-compression-llm-guardrails')
  AND NOT EXISTS (SELECT 1 FROM media WHERE item_id = 'context-compression-llm-guardrails' AND external_url = $t$https://doi.org/10.5281/zenodo.24845443$t$);

-- Digər iki məqalə: müəlliflər və yer (ana səhifənin nəşrlər siyahısı üçün).
UPDATE items SET details = details || $t${"authors": "N. Alishzade, L. Ibadullayeva, R. Iskandarli, J. Babayev, H. Jamalov", "venue": "Artificial Intelligence for Digital Transformations (AIDT 2026), Communications in Computer and Information Science, Springer, pp. 423–438"}$t$::jsonb,
    updated_at = now()
WHERE id = 'azsl-dataset-springer-2026' AND NOT details ? 'venue';

UPDATE items SET details = details || $t${"authors": "N. Alishzade, R. Iskandarli, L. Ibadullayeva, H. Jamalov, J. Babayev, K. Imamali", "venue": "Young Researchers Conference on AI & Big Data, ADA University, Baku, 2025 (presented)"}$t$::jsonb,
    updated_at = now()
WHERE id = 'sign-language-ai-research' AND NOT details ? 'venue';


-- 5. TƏDQİQATÇI PROFİLİ -----------------------------------------------------

-- Yalnız açar hələ yoxdursa. Boş bazada `socials` sətri yoxdur — heç nə olmur.
UPDATE settings SET value = value || $t${"scholar": "https://scholar.google.com/citations?user=eK7T0uMAAAAJ"}$t$::jsonb
WHERE key = 'socials' AND jsonb_typeof(value) = 'object' AND NOT value ? 'scholar';
UPDATE settings SET value = value || $t${"orcid": "https://orcid.org/0009-0008-2837-4203"}$t$::jsonb
WHERE key = 'socials' AND jsonb_typeof(value) = 'object' AND NOT value ? 'orcid';


-- 6. SEÇİLMİŞ LAYİHƏLƏR -----------------------------------------------------

UPDATE items SET featured = false, updated_at = now()
WHERE type = 'project' AND featured AND id IN ('key-distribution-center', 'extracker', 'guardian-x', 'shhyrinth');

UPDATE items SET featured = true, sort_index = v.pos, updated_at = now()
FROM (VALUES ('maktap', 31), ('azira-mobile', 32), ('in-my-time', 33), ('signa', 34), ('claude-cli-benchmark', 35), ('portfolio-site', 36)) AS v(id, pos)
WHERE items.id = v.id AND items.type = 'project';

-- Kart mətni. Yalnız boşdursa — paneldə yazılmış `summary` üzərinə yazılmır.
UPDATE items SET summary = v.summary, updated_at = now()
FROM (VALUES
    ('maktap', $t$Built alone, from data to design: the public school registry scraped and normalised into a dataset, a backend, and a multilingual Android app on Google Play.$t$),
    ('azira-mobile', $t$Recognises 15 common crop pests from a photo with a quantised FastViT-T12 that runs on the phone (TFLite, 13 MB) — fully offline, in three languages, on Google Play.$t$),
    ('in-my-time', $t$Team lead. Real-time group scheduling and polling in Next.js, TypeScript, MongoDB and Ably, with code review and CI/CD.$t$),
    ('signa', $t$Kotlin Multiplatform scanner for nearby WiFi and Bluetooth signals with a Gemini-based security audit, built for a multiplatform contest.$t$),
    ('claude-cli-benchmark', $t$Measured the latency of a guardrailed agent turn — three one-shot CLI processes against one persistent process — and published the raw runs.$t$),
    ('portfolio-site', $t$This site: Next.js and PostgreSQL with its own admin panel, versioned migrations and push-to-deploy to a self-hosted server.$t$)
) AS v(id, summary)
WHERE items.id = v.id AND items.summary IS NULL;
