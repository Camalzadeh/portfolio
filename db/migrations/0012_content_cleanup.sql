-- 0012_content_cleanup.sql — saytın kontentinin təmizlənməsi (2026-11-28).
--
-- TƏLƏB (2026-11-28, sahib): «saytda çox dəxlisiz şeylər qoyulub … yazılarda,
-- təcrübədə çoxlu səhvlər var … getdin, hamısını düzəlt».
--
-- Dörd iş görür:
--   1. Zəif və ya əleyhinə işləyən 8 elementi GİZLƏDİR (published = false,
--      silmir — paneldən geri açmaq olar). Ən vacibi `oracle`: imtahan
--      nəticələri 54/100 və 20/100, keçid 60 idi.
--   2. Faktiki səhvləri düzəldir və şişirtmələri çıxarır (18 element).
--   3. Saytda olmayanları əlavə edir: eiGroup, guardrail tədqiqatı, Springer
--      məqaləsi, AI Academy, Maktap, Metro hakatonu, IsDB, IELTS.
--   4. Hər dərc olunan elementə AZ tərcüməsi yazır (əvvəl 45-dən 2-də vardı).
--
-- ---------------------------------------------------------------------------
-- SAHİBİN PANEL REDAKTƏSİ QORUNUR
-- ---------------------------------------------------------------------------
--
-- Mətn düzəlişi yalnız təsvir HƏLƏ köhnə halındadırsa düşür: `WHERE
-- md5(description) = <köhnə mətnin md5-i>`. Sahib paneldən təsviri dəyişibsə,
-- sətir uyğun gəlmir və toxunulmur. `en` tərcümə sətri də eyni şərtlə
-- yenilənir (bu bazada `en` = `items.description`, sayt `en`-i oxumur, amma
-- panel göstərir). AZ sətirləri `ON CONFLICT DO NOTHING` — mövcud AZ sətri
-- üzərinə yazılmır. Yeni elementlər `ON CONFLICT DO NOTHING`.
--
-- Boş bazada (CI) heç bir UPDATE uyğun gəlmir, AZ/teq/media `WHERE EXISTS`
-- ilə atlanır, yalnız yeni elementlər yaranır — keçir.


-- 1. GİZLƏT ---------------------------------------------------------------

UPDATE items SET published = false, updated_at = now()
WHERE published AND id IN ('oracle', 'hackerrank', 'testdome', 'turkcell', 'aegee-youth-forum', 'math-camp-2024', 'miuul-data-science-ai-bootcamp', 'sumgayit-cup-programming');


-- 2. DÜZƏLT (en sətri əvvəl — items-in md5 şərti ondan sonra dəyişir) --------


-- middle-mobile-fullstack-dev
UPDATE item_translations SET description = $t$Built three production applications end to end over 1 year and 10 months, part-time and hybrid, for a client under NDA.

* **Mobile (Flutter, Riverpod):** Clean Architecture with a State → Repository → Cache → local database (Hive/SQFLite) → REST flow; JWT auth, text-to-speech and media, PDF generation, Remote Config, native Google sign-in and deep linking.

* **Backend (Django, PostgreSQL, Redis):** RBAC admin panels (Jazzmin/Unfold), a CRM, multilingual content and model inheritance in the data layer; integrations with Gemini, Google Translate, OpenAI Whisper, AWS, Firebase Cloud Messaging and Resend.

* **Release:** CI/CD pipelines, Firebase Analytics and Authentication, and store releases on Google Play and the App Store, including APNs.$t$, title = $t$Freelance Full Stack Engineer$t$
WHERE item_id = 'middle-mobile-fullstack-dev' AND lang = 'en' AND md5(description) = 'd91a1f79a99f0a4ce4a64f5ff9a5e8b4';
UPDATE items SET description = $t$Built three production applications end to end over 1 year and 10 months, part-time and hybrid, for a client under NDA.

* **Mobile (Flutter, Riverpod):** Clean Architecture with a State → Repository → Cache → local database (Hive/SQFLite) → REST flow; JWT auth, text-to-speech and media, PDF generation, Remote Config, native Google sign-in and deep linking.

* **Backend (Django, PostgreSQL, Redis):** RBAC admin panels (Jazzmin/Unfold), a CRM, multilingual content and model inheritance in the data layer; integrations with Gemini, Google Translate, OpenAI Whisper, AWS, Firebase Cloud Messaging and Resend.

* **Release:** CI/CD pipelines, Firebase Analytics and Authentication, and store releases on Google Play and the App Store, including APNs.$t$,
    title = $t$Freelance Full Stack Engineer$t$,
    details = (details - 'score') || $t${"position": "Freelance Full Stack Engineer", "organization": "Freelance — client under NDA", "award": "3 production apps"}$t$::jsonb,
    updated_at = now()
WHERE id = 'middle-mobile-fullstack-dev' AND md5(description) = 'd91a1f79a99f0a4ce4a64f5ff9a5e8b4';

-- university-transcripts
UPDATE item_translations SET description = $t$Official transcripts of the BSc in Computer Science at UFAZ, a double degree with the University of Strasbourg taught in English. Average after six semesters: 14.48/20 (98/100 on the UFAZ scale). Strongest courses: Software Engineering 20/20, Algebra, Probability & Statistics 19.46, Network Algorithms 18.68, Mathematics 3 18.58, Data Structures & Algorithms 1 18.28, Object-Oriented Programming 2 17.97, Cryptography 17.0.$t$, title = $t$University Transcripts (L0–L2)$t$
WHERE item_id = 'university-transcripts' AND lang = 'en' AND md5(description) = 'e2b9329d67e294b41dc55e9efe815259';
UPDATE items SET description = $t$Official transcripts of the BSc in Computer Science at UFAZ, a double degree with the University of Strasbourg taught in English. Average after six semesters: 14.48/20 (98/100 on the UFAZ scale). Strongest courses: Software Engineering 20/20, Algebra, Probability & Statistics 19.46, Network Algorithms 18.68, Mathematics 3 18.58, Data Structures & Algorithms 1 18.28, Object-Oriented Programming 2 17.97, Cryptography 17.0.$t$,
    title = $t$University Transcripts (L0–L2)$t$,
    details = details || $t${"score": "GPA 14.48/20 (98/100)", "duration": "2023 – 2027"}$t$::jsonb,
    updated_at = now()
WHERE id = 'university-transcripts' AND md5(description) = 'e2b9329d67e294b41dc55e9efe815259';

-- software-engineering-recommendation
UPDATE item_translations SET description = $t$Recommendation letter from Prof. Igor S. Peretta, PhD (Federal University of Uberlândia; visiting professor at UFAZ), who taught my Software Engineering course, where I scored 20/20. The letter describes my analytical skills and my ability to work through complex engineering topics with precision.$t$
WHERE item_id = 'software-engineering-recommendation' AND lang = 'en' AND md5(description) = '6e2f6c1ec46de843f0db26146de280e2';
UPDATE items SET description = $t$Recommendation letter from Prof. Igor S. Peretta, PhD (Federal University of Uberlândia; visiting professor at UFAZ), who taught my Software Engineering course, where I scored 20/20. The letter describes my analytical skills and my ability to work through complex engineering topics with precision.$t$,
    details = (details - 'duration') || $t${"score": "20/20 (course grade)", "position": "Student"}$t$::jsonb,
    updated_at = now()
WHERE id = 'software-engineering-recommendation' AND md5(description) = '6e2f6c1ec46de843f0db26146de280e2';

-- sign-language-ai-research
UPDATE item_translations SET description = $t$Co-authored and presented a study at the Young Researchers Conference on Artificial Intelligence & Big Data at ADA University in April 2025. The paper proposes an adaptive loss — cross-entropy plus a class-specific term driven by epoch-wise confusion matrices — that penalises confusable sign pairs. Against a SlowFast baseline trained with cross-entropy, accuracy rose from 88.4% to 91.5% and word error rate fell from 24.7% to 18.9%. A teacher–student collaboration at UFAZ supervised by Nigar Alishzade.$t$
WHERE item_id = 'sign-language-ai-research' AND lang = 'en' AND md5(description) = '9a7a3e7aa103421391986b0b4b24da66';
UPDATE items SET description = $t$Co-authored and presented a study at the Young Researchers Conference on Artificial Intelligence & Big Data at ADA University in April 2025. The paper proposes an adaptive loss — cross-entropy plus a class-specific term driven by epoch-wise confusion matrices — that penalises confusable sign pairs. Against a SlowFast baseline trained with cross-entropy, accuracy rose from 88.4% to 91.5% and word error rate fell from 24.7% to 18.9%. A teacher–student collaboration at UFAZ supervised by Nigar Alishzade.$t$,
    details = details || $t${"position": "Co-author (4th of 6)", "award": "Conference presentation"}$t$::jsonb,
    date_year = 2025, date_month = 4,
    updated_at = now()
WHERE id = 'sign-language-ai-research' AND md5(description) = '9a7a3e7aa103421391986b0b4b24da66';

-- codestar
UPDATE item_translations SET description = $t$Completed Codestar's Fundamentals of Programming and Algorithms course, planned for six months, in one month under Rustam Atakisiyev: C++, data structures, object-oriented programming and competitive-programming techniques.$t$
WHERE item_id = 'codestar' AND lang = 'en' AND md5(description) = 'c75dfeec79cb1c3a641d1e9c24b7600a';
UPDATE items SET description = $t$Completed Codestar's Fundamentals of Programming and Algorithms course, planned for six months, in one month under Rustam Atakisiyev: C++, data structures, object-oriented programming and competitive-programming techniques.$t$,
    updated_at = now()
WHERE id = 'codestar' AND md5(description) = 'c75dfeec79cb1c3a641d1e9c24b7600a';

-- icpc-2024-qualification
UPDATE item_translations SET description = $t$My first ICPC season: the Azerbaijan Qualification round in October 2023, finishing 67th with the High Achievement certificate. Five hours of team problem solving in C++.$t$
WHERE item_id = 'icpc-2024-qualification' AND lang = 'en' AND md5(description) = '5804f5e982c53eeffb2065460c8714cc';
UPDATE items SET description = $t$My first ICPC season: the Azerbaijan Qualification round in October 2023, finishing 67th with the High Achievement certificate. Five hours of team problem solving in C++.$t$,
    updated_at = now()
WHERE id = 'icpc-2024-qualification' AND md5(description) = '5804f5e982c53eeffb2065460c8714cc';

-- icpc-2025-qualification
UPDATE item_translations SET description = $t$ICPC Azerbaijan Qualification, October 2024: 18th place and the Second Award — up from 67th the year before.$t$
WHERE item_id = 'icpc-2025-qualification' AND lang = 'en' AND md5(description) = '68e3ef24d62ae5dfa324735ec0d3cd04';
UPDATE items SET description = $t$ICPC Azerbaijan Qualification, October 2024: 18th place and the Second Award — up from 67th the year before.$t$,
    updated_at = now()
WHERE id = 'icpc-2025-qualification' AND md5(description) = '68e3ef24d62ae5dfa324735ec0d3cd04';

-- icpc-2025-republican
UPDATE item_translations SET description = $t$ICPC Azerbaijan Regional Contest, October 2024, held at Baku Engineering University: Third Award and an Honorable Mention certificate.$t$
WHERE item_id = 'icpc-2025-republican' AND lang = 'en' AND md5(description) = '7ff345bd27230dc1cf7fab575e496e6f';
UPDATE items SET description = $t$ICPC Azerbaijan Regional Contest, October 2024, held at Baku Engineering University: Third Award and an Honorable Mention certificate.$t$,
    updated_at = now()
WHERE id = 'icpc-2025-republican' AND md5(description) = '7ff345bd27230dc1cf7fab575e496e6f';

-- icpc-2026-qualification
UPDATE item_translations SET description = $t$ICPC Azerbaijan Qualification, 26 October 2025: Honorable Mention.$t$
WHERE item_id = 'icpc-2026-qualification' AND lang = 'en' AND md5(description) = 'aebb33572c307ab45640e7be4e14018e';
UPDATE items SET description = $t$ICPC Azerbaijan Qualification, 26 October 2025: Honorable Mention.$t$,
    date_day = 26,
    updated_at = now()
WHERE id = 'icpc-2026-qualification' AND md5(description) = 'aebb33572c307ab45640e7be4e14018e';

-- buta-group-internship
UPDATE item_translations SET description = $t$Four-month virtual internship (VTP'9 NANO) at Buta Grup: built responsive web pages in JavaScript and worked on corporate IT tasks with ERP and CRM systems and no-code tools.$t$
WHERE item_id = 'buta-group-internship' AND lang = 'en' AND md5(description) = '81343cdf36a8f6a778d2768184751f95';
UPDATE items SET description = $t$Four-month virtual internship (VTP'9 NANO) at Buta Grup: built responsive web pages in JavaScript and worked on corporate IT tasks with ERP and CRM systems and no-code tools.$t$,
    details = (details - 'score'),
    updated_at = now()
WHERE id = 'buta-group-internship' AND md5(description) = '81343cdf36a8f6a778d2768184751f95';

-- pigma-quiz-organization
UPDATE item_translations SET description = $t$As Chief of Staff of the UFAZ Math Club, organised the Pigma Quiz Competition: co-wrote the mathematics questions, coordinated the people involved and served as a proctor on the day.$t$
WHERE item_id = 'pigma-quiz-organization' AND lang = 'en' AND md5(description) = '870ad64679f92740a7ca242913f7d6ea';
UPDATE items SET description = $t$As Chief of Staff of the UFAZ Math Club, organised the Pigma Quiz Competition: co-wrote the mathematics questions, coordinated the people involved and served as a proctor on the day.$t$,
    updated_at = now()
WHERE id = 'pigma-quiz-organization' AND md5(description) = '870ad64679f92740a7ca242913f7d6ea';

-- advanced-backend-programming
UPDATE item_translations SET description = $t$Nine-month mentorship programme in backend engineering with Ilkin Mehdiyev (Senior Software Engineer), in a small selected group: Java fundamentals and advanced Java, Spring Boot APIs, clean code and backend architecture.$t$
WHERE item_id = 'advanced-backend-programming' AND lang = 'en' AND md5(description) = '6b92a725abec908fead2be9b4d0ef7b3';
UPDATE items SET description = $t$Nine-month mentorship programme in backend engineering with Ilkin Mehdiyev (Senior Software Engineer), in a small selected group: Java fundamentals and advanced Java, Spring Boot APIs, clean code and backend architecture.$t$,
    details = (details - 'score') || $t${"award": "Completed"}$t$::jsonb,
    updated_at = now()
WHERE id = 'advanced-backend-programming' AND md5(description) = '6b92a725abec908fead2be9b4d0ef7b3';

-- abb-math-challenge
UPDATE item_translations SET description = $t$Selected through the ABB Math Challenge for a 10-day olympiad mathematics training programme taught by instructors from Russia: game theory, graph theory, number theory, probability, computational geometry and algorithms, with a contest every day.$t$
WHERE item_id = 'abb-math-challenge' AND lang = 'en' AND md5(description) = 'f51edd0c774465ca5f5796daed9b8b0b';
UPDATE items SET description = $t$Selected through the ABB Math Challenge for a 10-day olympiad mathematics training programme taught by instructors from Russia: game theory, graph theory, number theory, probability, computational geometry and algorithms, with a contest every day.$t$,
    details = (details - 'score'),
    updated_at = now()
WHERE id = 'abb-math-challenge' AND md5(description) = 'f51edd0c774465ca5f5796daed9b8b0b';

-- limitless-mathematicians
UPDATE item_translations SET description = $t$Selected two years in a row for ADA University's Limitless Mathematicians programme. First year (2022): geometry, number theory and algorithms with Prof. Yagub Aliyev — 3rd place in the final evaluation. Second year (2023): cryptography and probability with ADA faculty — 2nd place.$t$
WHERE item_id = 'limitless-mathematicians' AND lang = 'en' AND md5(description) = '5aeb73dd720ee4432afafa5fdacc90a5';
UPDATE items SET description = $t$Selected two years in a row for ADA University's Limitless Mathematicians programme. First year (2022): geometry, number theory and algorithms with Prof. Yagub Aliyev — 3rd place in the final evaluation. Second year (2023): cryptography and probability with ADA faculty — 2nd place.$t$,
    details = (details - 'score'),
    updated_at = now()
WHERE id = 'limitless-mathematicians' AND md5(description) = '5aeb73dd720ee4432afafa5fdacc90a5';

-- advanced-computer-science
UPDATE item_translations SET description = $t$Advanced Computer Science Skills programme by IDDA, Digital Azerbaijan and Constructor University. Phase I, 12 days at ADA University: ranked 5th of more than 100 participants. Phase II, three months online: progress certificate. Topics included dynamic programming, suffix arrays, tries and treaps, flows and matchings, the convex hull trick, number theory, sqrt decomposition and game theory.$t$, title = $t$Advanced Computer Science Skills — Top 5$t$
WHERE item_id = 'advanced-computer-science' AND lang = 'en' AND md5(description) = 'f09f7fd68aac140ee831e088eed356e9';
UPDATE items SET description = $t$Advanced Computer Science Skills programme by IDDA, Digital Azerbaijan and Constructor University. Phase I, 12 days at ADA University: ranked 5th of more than 100 participants. Phase II, three months online: progress certificate. Topics included dynamic programming, suffix arrays, tries and treaps, flows and matchings, the convex hull trick, number theory, sqrt decomposition and game theory.$t$,
    title = $t$Advanced Computer Science Skills — Top 5$t$,
    updated_at = now()
WHERE id = 'advanced-computer-science' AND md5(description) = 'f09f7fd68aac140ee831e088eed356e9';

-- udemy
UPDATE item_translations SET description = $t$Four Udemy courses: Flutter & Dart (Maximilian Schwarzmüller); Advanced Flutter — Clean Architecture, SOLID and monorepos (Kanan Yusubov); Software Architecture (Andrii Sviatobatko); and Java Technical Interview — Java internals and Spring (Andrii Piatakha).$t$
WHERE item_id = 'udemy' AND lang = 'en' AND md5(description) = '6451e4d4edf84dcd86d7b0e1f105cb45';
UPDATE items SET description = $t$Four Udemy courses: Flutter & Dart (Maximilian Schwarzmüller); Advanced Flutter — Clean Architecture, SOLID and monorepos (Kanan Yusubov); Software Architecture (Andrii Sviatobatko); and Java Technical Interview — Java internals and Spring (Andrii Piatakha).$t$,
    updated_at = now()
WHERE id = 'udemy' AND md5(description) = '6451e4d4edf84dcd86d7b0e1f105cb45';

-- worldskills-azerbaijan-web
UPDATE item_translations SET description = $t$Qualified for the national round of WorldSkills Azerbaijan in Web Technologies: two days of competition tasks covering UI design, frontend development (HTML, CSS, JavaScript, React) and backend logic.$t$
WHERE item_id = 'worldskills-azerbaijan-web' AND lang = 'en' AND md5(description) = 'd4c6db1dccad6be2a25ca005142aafaf';
UPDATE items SET description = $t$Qualified for the national round of WorldSkills Azerbaijan in Web Technologies: two days of competition tasks covering UI design, frontend development (HTML, CSS, JavaScript, React) and backend logic.$t$,
    updated_at = now()
WHERE id = 'worldskills-azerbaijan-web' AND md5(description) = 'd4c6db1dccad6be2a25ca005142aafaf';

-- hackathon-sustainable-design
UPDATE item_translations SET description = $t$3rd place and a 1,000 AZN prize at a two-day hackathon on sustainable innovation run by Siemens and ERP-Systems, with team Guardian-X. During the event we extended GuardianX into a multi-app ecosystem; I built its mobile app and presented it to the jury.$t$
WHERE item_id = 'hackathon-sustainable-design' AND lang = 'en' AND md5(description) = 'e640f660adc8798ac37cd210ac783ff0';
UPDATE items SET description = $t$3rd place and a 1,000 AZN prize at a two-day hackathon on sustainable innovation run by Siemens and ERP-Systems, with team Guardian-X. During the event we extended GuardianX into a multi-app ecosystem; I built its mobile app and presented it to the jury.$t$,
    updated_at = now()
WHERE id = 'hackathon-sustainable-design' AND md5(description) = 'e640f660adc8798ac37cd210ac783ff0';

-- İşarə dili məqaləsinin PDF-i IEEE-də dərc olunmayıb — başlıq düzəlir.
UPDATE media SET title = 'Conference paper (PDF)'
WHERE item_id = 'sign-language-ai-research' AND title = 'IEEE Conference Paper';


-- 3. YENİ ELEMENTLƏR ------------------------------------------------------

INSERT INTO items (id, type, subtype, title, description, date_year, date_month, published, sort_index, details)
VALUES ('eigroup-full-stack', 'experience', 'part-time', $t$Junior Full Stack Engineer — eiGroup$t$,
    $t$Full stack engineer on a .NET and React HR platform, part-time alongside university — intern from July 2026, junior from October 2026. Built the platform's context-aware AI agent: it runs as a subprocess, reaches the product only through MCP tools with the signed-in user's own permissions, and is wrapped in guardrails. Researched and shipped the guardrail's memory, a rolling conversation summary whose timing is chosen by a dynamic-programming policy; on a replay of 342 recorded conversations it used 19.6% fewer guardrail tokens. Now building agents that learn from pull-request history and work items, so that a business analyst can ship frontend features from a single prompt.$t$,
    2026, 7, true, (SELECT coalesce(max(sort_index), 0) + 1 FROM items),
    $t${"position": "Junior Full Stack Engineer", "organization": "eiGroup (Digital Research Lab)", "place": "Baku, Azerbaijan", "duration": "Jul 2026 – present"}$t$::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO item_translations (item_id, lang, title, description)
SELECT 'eigroup-full-stack', 'en', $t$Junior Full Stack Engineer — eiGroup$t$, $t$Full stack engineer on a .NET and React HR platform, part-time alongside university — intern from July 2026, junior from October 2026. Built the platform's context-aware AI agent: it runs as a subprocess, reaches the product only through MCP tools with the signed-in user's own permissions, and is wrapped in guardrails. Researched and shipped the guardrail's memory, a rolling conversation summary whose timing is chosen by a dynamic-programming policy; on a replay of 342 recorded conversations it used 19.6% fewer guardrail tokens. Now building agents that learn from pull-request history and work items, so that a business analyst can ship frontend features from a single prompt.$t$
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'eigroup-full-stack') ON CONFLICT DO NOTHING;

INSERT INTO item_tags (item_id, tag_id)
SELECT 'eigroup-full-stack', t.id FROM (VALUES ('ei-group'), ('full-stack'), ('react'), ('artificial-intelligence'), ('generative-ai'), ('backend'), ('research'), ('production')) AS t(id)
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'eigroup-full-stack')
  AND EXISTS (SELECT 1 FROM tags g WHERE g.id = t.id)
ON CONFLICT DO NOTHING;

INSERT INTO items (id, type, subtype, title, description, date_year, date_month, published, sort_index, details)
VALUES ('context-compression-llm-guardrails', 'academic', 'research', $t$When to Summarise: Context Compression for Multi-Turn LLM Guardrails$t$,
    $t$Research behind the guardrail memory of an AI agent at eiGroup. A safety classifier that needs conversational context pays for it on every turn, so the system keeps a rolling LLM summary of older turns plus a short verbatim window, and a dynamic-programming policy over a conversation-length survival curve — fitted on 55,295 public conversations — decides when a summarisation call is worth paying for. In simulation the policy stays within 1.006–1.022× of the offline optimum; on a replay of 342 recorded conversations it used 19.6% fewer guardrail tokens and cut summarisation calls from 655 to 14. Manuscript in preparation.$t$,
    2026, 7, true, (SELECT coalesce(max(sort_index), 0) + 1 FROM items),
    $t${"position": "Author", "organization": "eiGroup (Digital Research Lab)", "status": "Manuscript in preparation", "score": "19.6% fewer guardrail tokens"}$t$::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO item_translations (item_id, lang, title, description)
SELECT 'context-compression-llm-guardrails', 'en', $t$When to Summarise: Context Compression for Multi-Turn LLM Guardrails$t$, $t$Research behind the guardrail memory of an AI agent at eiGroup. A safety classifier that needs conversational context pays for it on every turn, so the system keeps a rolling LLM summary of older turns plus a short verbatim window, and a dynamic-programming policy over a conversation-length survival curve — fitted on 55,295 public conversations — decides when a summarisation call is worth paying for. In simulation the policy stays within 1.006–1.022× of the offline optimum; on a replay of 342 recorded conversations it used 19.6% fewer guardrail tokens and cut summarisation calls from 655 to 14. Manuscript in preparation.$t$
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'context-compression-llm-guardrails') ON CONFLICT DO NOTHING;

INSERT INTO item_tags (item_id, tag_id)
SELECT 'context-compression-llm-guardrails', t.id FROM (VALUES ('research'), ('artificial-intelligence'), ('generative-ai'), ('cybersecurity'), ('ei-group')) AS t(id)
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'context-compression-llm-guardrails')
  AND EXISTS (SELECT 1 FROM tags g WHERE g.id = t.id)
ON CONFLICT DO NOTHING;

INSERT INTO items (id, type, subtype, title, description, date_year, date_month, published, sort_index, details)
VALUES ('azsl-dataset-springer-2026', 'academic', 'research', $t$A Community-Driven Dataset and Protocol for Azerbaijani Sign Language Recognition$t$,
    $t$Co-authored paper presented at AIDT-26 (Artificial Intelligence for Digital Transformations, UFAZ, June 2026) and published by Springer in Communications in Computer and Information Science (2026). It describes a community-built dataset and collection protocol for Azerbaijani Sign Language recognition, aimed at digital inclusion through human-centred AI. Authors: N. Alishzade, L. Ibadullayeva, R. Iskandarli, J. Babayev, H. Jamalov. Pages 423–438.$t$,
    2026, 6, true, (SELECT coalesce(max(sort_index), 0) + 1 FROM items),
    $t${"position": "Co-author", "organization": "Springer — Communications in Computer and Information Science", "place": "AIDT-26, UFAZ, Baku", "award": "Published", "doi": "10.1007/978-3-032-31319-5_28"}$t$::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO item_translations (item_id, lang, title, description)
SELECT 'azsl-dataset-springer-2026', 'en', $t$A Community-Driven Dataset and Protocol for Azerbaijani Sign Language Recognition$t$, $t$Co-authored paper presented at AIDT-26 (Artificial Intelligence for Digital Transformations, UFAZ, June 2026) and published by Springer in Communications in Computer and Information Science (2026). It describes a community-built dataset and collection protocol for Azerbaijani Sign Language recognition, aimed at digital inclusion through human-centred AI. Authors: N. Alishzade, L. Ibadullayeva, R. Iskandarli, J. Babayev, H. Jamalov. Pages 423–438.$t$
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'azsl-dataset-springer-2026') ON CONFLICT DO NOTHING;

INSERT INTO media (item_id, kind, title, external_url, sort_index)
SELECT 'azsl-dataset-springer-2026', 'url', $t$Springer (DOI 10.1007/978-3-032-31319-5_28)$t$, $t$https://link.springer.com/chapter/10.1007/978-3-032-31319-5_28$t$, 0
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'azsl-dataset-springer-2026')
  AND NOT EXISTS (SELECT 1 FROM media WHERE item_id = 'azsl-dataset-springer-2026' AND external_url = $t$https://link.springer.com/chapter/10.1007/978-3-032-31319-5_28$t$);

INSERT INTO item_tags (item_id, tag_id)
SELECT 'azsl-dataset-springer-2026', t.id FROM (VALUES ('research'), ('sign-language'), ('computer-vision'), ('deep-learning'), ('artificial-intelligence'), ('ufaz'), ('conference')) AS t(id)
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'azsl-dataset-springer-2026')
  AND EXISTS (SELECT 1 FROM tags g WHERE g.id = t.id)
ON CONFLICT DO NOTHING;

INSERT INTO items (id, type, subtype, title, description, date_year, date_month, published, sort_index, details)
VALUES ('ai-academy', 'academic', 'courses', $t$AI Academy — Artificial Intelligence Programme$t$,
    $t$Artificial intelligence programme in Baku, April – December 2026: a mathematics module (linear algebra, calculus, probability), then software engineering, machine learning and deep learning. Mathematics module: 96.02/100 — Calculus 100, Probability 94.66, Linear Algebra 93.4.$t$,
    2026, 4, true, (SELECT coalesce(max(sort_index), 0) + 1 FROM items),
    $t${"organization": "AI Academy", "place": "Baku, Azerbaijan", "duration": "Apr – Dec 2026", "score": "Mathematics module 96.02/100"}$t$::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO item_translations (item_id, lang, title, description)
SELECT 'ai-academy', 'en', $t$AI Academy — Artificial Intelligence Programme$t$, $t$Artificial intelligence programme in Baku, April – December 2026: a mathematics module (linear algebra, calculus, probability), then software engineering, machine learning and deep learning. Mathematics module: 96.02/100 — Calculus 100, Probability 94.66, Linear Algebra 93.4.$t$
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'ai-academy') ON CONFLICT DO NOTHING;

INSERT INTO item_tags (item_id, tag_id)
SELECT 'ai-academy', t.id FROM (VALUES ('artificial-intelligence'), ('machine-learning'), ('deep-learning'), ('math'), ('probability'), ('python')) AS t(id)
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'ai-academy')
  AND EXISTS (SELECT 1 FROM tags g WHERE g.id = t.id)
ON CONFLICT DO NOTHING;

INSERT INTO items (id, type, subtype, title, description, date_year, date_month, published, sort_index, details)
VALUES ('maktap', 'project', NULL, $t$Maktap — School Information Platform for Azerbaijan$t$,
    $t$A platform for Azerbaijani schools — schools, teachers, lessons, olympiad winners and news — that I built alone, from the data to the design. The public school registry was scraped and normalised into a clean dataset, then a backend and an Android app were built on top of it; the MVP shipped in June 2026. Maktap 2.1 added a new design system, a dark theme, Azerbaijani, Russian and English, unified search, favourites, nearby schools and a mode that keeps working on weak connections.$t$,
    2026, 6, true, (SELECT coalesce(max(sort_index), 0) + 1 FROM items),
    $t${"status": "Released", "position": "Founder", "web_url": "https://maktap.study", "play_store_url": "https://play.google.com/store/apps/details?id=com.jamalzadeh.maktap", "topics": ["Mobile", "Backend", "Data", "EdTech"]}$t$::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO item_translations (item_id, lang, title, description)
SELECT 'maktap', 'en', $t$Maktap — School Information Platform for Azerbaijan$t$, $t$A platform for Azerbaijani schools — schools, teachers, lessons, olympiad winners and news — that I built alone, from the data to the design. The public school registry was scraped and normalised into a clean dataset, then a backend and an Android app were built on top of it; the MVP shipped in June 2026. Maktap 2.1 added a new design system, a dark theme, Azerbaijani, Russian and English, unified search, favourites, nearby schools and a mode that keeps working on weak connections.$t$
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'maktap') ON CONFLICT DO NOTHING;

INSERT INTO item_tags (item_id, tag_id)
SELECT 'maktap', t.id FROM (VALUES ('flutter'), ('dart'), ('django'), ('postgresql'), ('mobile-development'), ('backend'), ('full-stack'), ('production'), ('startup')) AS t(id)
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'maktap')
  AND EXISTS (SELECT 1 FROM tags g WHERE g.id = t.id)
ON CONFLICT DO NOTHING;

INSERT INTO items (id, type, subtype, title, description, date_year, date_month, published, sort_index, details)
VALUES ('metro-hackathon-2026', 'experience', 'hackathon', $t$Baku Metro Hackathon$t$,
    $t$Selected among 1,201 applicants for the hackathon of the Baku Metro, competing as team Koroğlu.$t$,
    2026, 5, true, (SELECT coalesce(max(sort_index), 0) + 1 FROM items),
    $t${"position": "Participant", "organization": "Baku Metro", "place": "Baku, Azerbaijan", "award": "Selected from 1,201 applicants"}$t$::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO item_translations (item_id, lang, title, description)
SELECT 'metro-hackathon-2026', 'en', $t$Baku Metro Hackathon$t$, $t$Selected among 1,201 applicants for the hackathon of the Baku Metro, competing as team Koroğlu.$t$
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'metro-hackathon-2026') ON CONFLICT DO NOTHING;

INSERT INTO item_tags (item_id, tag_id)
SELECT 'metro-hackathon-2026', t.id FROM (VALUES ('hackathon'), ('competition')) AS t(id)
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'metro-hackathon-2026')
  AND EXISTS (SELECT 1 FROM tags g WHERE g.id = t.id)
ON CONFLICT DO NOTHING;

INSERT INTO items (id, type, subtype, title, description, date_year, date_month, published, sort_index, details)
VALUES ('isdb-liaison-officer', 'experience', 'volunteering', $t$Liaison Officer — Islamic Development Bank$t$,
    $t$Volunteer liaison officer for the Islamic Development Bank (IsDB) in June 2026.$t$,
    2026, 6, true, (SELECT coalesce(max(sort_index), 0) + 1 FROM items),
    $t${"position": "Liaison Officer (volunteer)", "organization": "Islamic Development Bank (IsDB)", "place": "Baku, Azerbaijan"}$t$::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO item_translations (item_id, lang, title, description)
SELECT 'isdb-liaison-officer', 'en', $t$Liaison Officer — Islamic Development Bank$t$, $t$Volunteer liaison officer for the Islamic Development Bank (IsDB) in June 2026.$t$
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'isdb-liaison-officer') ON CONFLICT DO NOTHING;

INSERT INTO item_tags (item_id, tag_id)
SELECT 'isdb-liaison-officer', t.id FROM (VALUES ('organization'), ('leadership')) AS t(id)
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'isdb-liaison-officer')
  AND EXISTS (SELECT 1 FROM tags g WHERE g.id = t.id)
ON CONFLICT DO NOTHING;

INSERT INTO items (id, type, subtype, title, description, date_year, date_month, published, sort_index, details)
VALUES ('ielts-academic-2026', 'academic', 'certifications', $t$IELTS Academic — 6.5$t$,
    $t$IELTS Academic, November 2026: overall 6.5 — Listening 6.0, Reading 6.5, Writing 6.0, Speaking 7.0.$t$,
    2026, 11, true, (SELECT coalesce(max(sort_index), 0) + 1 FROM items),
    $t${"organization": "IELTS (British Council / IDP)", "score": "6.5 overall", "place": "Baku, Azerbaijan"}$t$::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO item_translations (item_id, lang, title, description)
SELECT 'ielts-academic-2026', 'en', $t$IELTS Academic — 6.5$t$, $t$IELTS Academic, November 2026: overall 6.5 — Listening 6.0, Reading 6.5, Writing 6.0, Speaking 7.0.$t$
WHERE EXISTS (SELECT 1 FROM items WHERE id = 'ielts-academic-2026') ON CONFLICT DO NOTHING;


-- 4. AZ TƏRCÜMƏLƏR ---------------------------------------------------------

INSERT INTO item_translations (item_id, lang, title, description)
SELECT v.item_id, 'az', v.title, v.description
FROM (VALUES
    ('eigroup-full-stack', $t$Junior Full Stack Mühəndis — eiGroup$t$, $t$.NET və React üzərində qurulmuş HR platformasında full stack mühəndis; universitetlə yanaşı part-time — iyul 2026-dan təcrübəçi, oktyabr 2026-dan junior. Platformanın kontekstdən xəbərdar AI agentini yazmışam: agent ayrıca prosesdə işləyir, məhsula yalnız MCP alətləri vasitəsilə və istifadəçinin öz icazələri ilə çatır, ətrafında guardrail-lər var. Guardrail-ın yaddaşını araşdırıb tətbiq etmişəm: söhbətin xülasəsi nə vaxt yenilənəcəyini dinamik proqramlaşdırma siyasəti seçir; 342 real söhbətin təkrarında guardrail tokenləri 19.6% azaldı. İndi pull request tarixçəsindən və iş tapşırıqlarından öyrənən agentlər qururuq ki, biznes analitik frontend funksiyasını bir promptla təhvil verə bilsin.$t$),
    ('context-compression-llm-guardrails', $t$Nə vaxt xülasə etməli: çoxaddımlı LLM guardrail-ları üçün kontekst sıxılması$t$, $t$eiGroup-dakı AI agentin guardrail yaddaşının arxasındakı tədqiqat. Söhbət kontekstinə ehtiyacı olan təhlükəsizlik klassifikatoru bunun pulunu hər addımda ödəyir. Ona görə sistem köhnə addımların yenilənən LLM xülasəsini və qısa hərfi pəncərəni saxlayır; xülasə çağırışının nə vaxt sərfəli olduğuna isə söhbət uzunluğunun yaşama əyrisi (55 295 açıq söhbət üzərində qurulub) üzərində dinamik proqramlaşdırma siyasəti qərar verir. Simulyasiyada siyasət oflayn optimumdan 1.006–1.022 dəfə uzaqdadır; 342 real söhbətin təkrarında guardrail tokenləri 19.6% azaldı, xülasə çağırışları 655-dən 14-ə endi. Məqalə hazırlanır.$t$),
    ('azsl-dataset-springer-2026', $t$Azərbaycan işarə dilinin tanınması üçün icma tərəfindən yaradılmış dataset və protokol$t$, $t$AIDT-26 konfransında (Artificial Intelligence for Digital Transformations, UFAZ, iyun 2026) təqdim olunmuş və Springer-in Communications in Computer and Information Science seriyasında dərc edilmiş (2026) həmmüəllifli məqalə. Azərbaycan işarə dilinin tanınması üçün icma ilə birlikdə toplanmış dataseti və toplama protokolunu təsvir edir; məqsəd insanyönümlü AI vasitəsilə rəqəmsal inklüzivlikdir. Müəlliflər: N. Alishzade, L. Ibadullayeva, R. Iskandarli, J. Babayev, H. Jamalov. Səhifələr 423–438.$t$),
    ('ai-academy', $t$AI Academy — Süni İntellekt proqramı$t$, $t$Bakıda süni intellekt proqramı, aprel – dekabr 2026: əvvəl riyaziyyat modulu (xətti cəbr, analiz, ehtimal), sonra proqram mühəndisliyi, maşın öyrənməsi və dərin öyrənmə. Riyaziyyat modulu: 96.02/100 — Analiz 100, Ehtimal 94.66, Xətti cəbr 93.4.$t$),
    ('maktap', $t$Maktap — Azərbaycan məktəbləri üçün informasiya platforması$t$, $t$Azərbaycan məktəbləri üçün platforma — məktəblər, müəllimlər, dərslər, olimpiada qalibləri və xəbərlər. Datadan dizayna qədər hamısını təkbaşına qurmuşam. Açıq məktəb reyestri toplanıb təmiz datasetə çevrildi, üzərində backend və Android tətbiqi quruldu; MVP iyun 2026-da çıxdı. Maktap 2.1 yeni dizayn sistemi, tünd tema, azərbaycan, rus və ingilis dilləri, vahid axtarış, sevimlilər, yaxınlıqdakı məktəblər və zəif internetdə işləyən rejim gətirdi.$t$),
    ('metro-hackathon-2026', $t$Bakı Metropoliteni hakatonu$t$, $t$Bakı Metropoliteninin hakatonuna 1 201 müraciətçi arasından seçildim, «Koroğlu» komandası ilə yarışdım.$t$),
    ('isdb-liaison-officer', $t$Əlaqələndirici — İslam İnkişaf Bankı$t$, $t$İyun 2026-da İslam İnkişaf Bankı (IsDB) üçün könüllü əlaqələndirici.$t$),
    ('ielts-academic-2026', $t$IELTS Academic — 6.5$t$, $t$IELTS Academic, noyabr 2026: ümumi 6.5 — Dinləmə 6.0, Oxu 6.5, Yazı 6.0, Danışıq 7.0.$t$),
    ('middle-mobile-fullstack-dev', $t$Freelance Full Stack Mühəndis$t$, $t$NDA altında olan müştəri üçün 1 il 10 ay ərzində, part-time və hibrid, üç istehsal tətbiqini başdan sona qurmuşam: Flutter və Riverpod ilə Clean Architecture (State → Repository → Cache → lokal baza → REST), JWT, mətnin səsləndirilməsi, PDF, Remote Config, Google ilə giriş və deep linking; Django, PostgreSQL və Redis üzərində RBAC-lı admin panellər, CRM və çoxdilli kontent; Gemini, Google Translate, Whisper, AWS, FCM və Resend inteqrasiyaları; CI/CD və Google Play ilə App Store-a buraxılış.$t$),
    ('university-transcripts', $t$Universitet transkriptləri (L0–L2)$t$, $t$UFAZ-da Kompüter Elmləri üzrə bakalavr — Strasbourg Universiteti ilə ikili diplom, tədris dili ingiliscə. Altı semestrin ortalaması: 14.48/20 (UFAZ şkalası ilə 98/100). Ən güclü fənlər: Proqram mühəndisliyi 20/20, Cəbr, ehtimal və statistika 19.46, Şəbəkə alqoritmləri 18.68, Riyaziyyat 3 18.58, Verilənlər strukturları və alqoritmlər 1 18.28, OOP 2 17.97, Kriptoqrafiya 17.0.$t$),
    ('software-engineering-recommendation', $t$Akademik tövsiyə: Proqram mühəndisliyi$t$, $t$Prof. Igor S. Peretta-dan (Uberlândia Federal Universiteti; UFAZ-da qonaq professor) tövsiyə məktubu. Onun Proqram mühəndisliyi kursundan 20/20 almışam. Məktub analitik bacarıqlarımı və mürəkkəb mühəndislik mövzularını dəqiqliklə mənimsəməyimi təsvir edir.$t$),
    ('sign-language-ai-research', $t$İşarə dilində siniflərarası oxşarlığın adaptiv itki funksiyası ilə həlli$t$, $t$ADA Universitetində keçirilən Süni İntellekt və Böyük Data üzrə Gənc Tədqiqatçılar Konfransında (aprel 2025) təqdim olunmuş həmmüəllifli tədqiqat. Məqalə bir-birinə bənzəyən işarə cütlərini cəzalandıran adaptiv itki funksiyası təklif edir: cross-entropy üstəgəl hər epoxanın qarışıqlıq matrisindən gələn sinfə xas termin. Cross-entropy ilə öyrədilmiş SlowFast modeli ilə müqayisədə dəqiqlik 88.4%-dən 91.5%-ə qalxdı, söz xətası 24.7%-dən 18.9%-ə düşdü. UFAZ-da müəllim–tələbə əməkdaşlığı, rəhbər: Nigar Alishzade.$t$),
    ('codestar', $t$Codestar: sürətləndirilmiş proqramlaşdırma kursu$t$, $t$Codestar-ın altı aya planlaşdırılmış Proqramlaşdırmanın əsasları və alqoritmlər kursunu Rüstəm Atakişiyevin rəhbərliyi ilə bir ayda bitirdim: C++, verilənlər strukturları, obyekt yönümlü proqramlaşdırma və yarış proqramlaşdırması üsulları.$t$),
    ('icpc-2024-qualification', $t$ICPC Azərbaycan Seçmə Turu 2024$t$, $t$İlk ICPC mövsümüm: oktyabr 2023-də Azərbaycan seçmə turu, 67-ci yer və High Achievement sertifikatı. C++ ilə beş saatlıq komanda yarışı.$t$),
    ('icpc-2025-qualification', $t$ICPC Azərbaycan Seçmə Turu 2025$t$, $t$ICPC Azərbaycan seçmə turu, oktyabr 2024: 18-ci yer və İkinci Mükafat — bir il əvvəlki 67-ci yerdən irəli.$t$),
    ('icpc-2025-republican', $t$ICPC Azərbaycan Regional Yarışması 2025$t$, $t$ICPC Azərbaycan Regional yarışması, oktyabr 2024, Bakı Mühəndislik Universiteti: Üçüncü Mükafat və Honorable Mention sertifikatı.$t$),
    ('icpc-2026-qualification', $t$ICPC Azərbaycan Seçmə Turu 2026$t$, $t$ICPC Azərbaycan seçmə turu, 26 oktyabr 2025: Honorable Mention.$t$),
    ('buta-group-internship', $t$Virtual təcrübə proqramı (VTP’9 NANO)$t$, $t$Buta Grup-da dörd aylıq virtual təcrübə: JavaScript ilə responsiv veb səhifələr qurdum, ERP və CRM sistemləri və no-code alətləri ilə korporativ IT tapşırıqları üzərində işlədim.$t$),
    ('pigma-quiz-organization', $t$Pigma Quiz yarışması$t$, $t$UFAZ Riyaziyyat Klubunun Chief of Staff-ı kimi Pigma Quiz yarışmasını təşkil etdim: riyaziyyat suallarını birgə yazdım, iştirakçılar arasında koordinasiyanı apardım və yarış günü nəzarətçi oldum.$t$),
    ('advanced-backend-programming', $t$Java ilə qabaqcıl backend proqramlaşdırma$t$, $t$İlkin Mehdiyevin (Senior Software Engineer) rəhbərliyi ilə seçilmiş kiçik qrupda doqquz aylıq backend mentorluq proqramı: Java əsasları və qabaqcıl Java, Spring Boot API-ləri, təmiz kod və backend arxitekturası.$t$),
    ('abb-math-challenge', $t$ABB Math Challenge$t$, $t$ABB Math Challenge vasitəsilə Rusiyadan gələn müəllimlərin apardığı 10 günlük olimpiada riyaziyyatı təliminə seçildim: oyunlar nəzəriyyəsi, qraflar, ədədlər nəzəriyyəsi, ehtimal, hesablama həndəsəsi və alqoritmlər, hər gün yarış.$t$),
    ('limitless-mathematicians', $t$Limitless Mathematicians proqramı$t$, $t$ADA Universitetinin Limitless Mathematicians proqramına iki il ardıcıl seçildim. Birinci il (2022): Prof. Yaqub Əliyev ilə həndəsə, ədədlər nəzəriyyəsi və alqoritmlər — yekun qiymətləndirmədə 3-cü yer. İkinci il (2023): ADA müəllimləri ilə kriptoqrafiya və ehtimal — 2-ci yer.$t$),
    ('advanced-computer-science', $t$Advanced Computer Science Skills — Top 5$t$, $t$IDDA, Rəqəmsal Azərbaycan və Constructor University-nin Advanced Computer Science Skills proqramı. I mərhələ, ADA Universitetində 12 gün: 100-dən çox iştirakçı arasında 5-ci yer. II mərhələ, üç ay onlayn: irəliləyiş sertifikatı. Mövzular: dinamik proqramlaşdırma, suffix massivləri, trie və treap, axınlar və cütləşmələr, convex hull trick, ədədlər nəzəriyyəsi, sqrt dekompozisiya və oyunlar nəzəriyyəsi.$t$),
    ('udemy', $t$Udemy: mobil, arxitektura və backend$t$, $t$Dörd Udemy kursu: Flutter və Dart (Maximilian Schwarzmüller); Advanced Flutter — Clean Architecture, SOLID və monorepo (Kənan Yusubov); Proqram arxitekturası (Andrii Sviatobatko); Java texniki müsahibəsi — Java daxili mexanizmləri və Spring (Andrii Piatakha).$t$),
    ('worldskills-azerbaijan-web', $t$WorldSkills Azerbaijan: Veb texnologiyaları$t$, $t$WorldSkills Azerbaijan-ın Veb texnologiyaları üzrə respublika mərhələsinə keçdim: iki gün ərzində UI dizayn, frontend (HTML, CSS, JavaScript, React) və backend məntiqi üzrə yarış tapşırıqları.$t$),
    ('hackathon-sustainable-design', $t$Sustainable Design Hakatonu$t$, $t$Siemens və ERP-Systems-in davamlı innovasiya mövzusunda iki günlük hakatonunda Guardian-X komandası ilə 3-cü yer və 1 000 AZN mükafat. Yarış zamanı GuardianX-i çox tətbiqli ekosistemə genişləndirdik; mobil tətbiqi mən qurdum və münsiflərə təqdim etdim.$t$),
    ('startup-school-3-acceleration', $t$Startup School 3 və Yaşıl və Rəqəmsal İpək Yolu$t$, $t$Beynəlxalq «Yaşıl və Rəqəmsal İpək Yolu» akselerasiya proqramının bir hissəsi olan Startup School 3-də Demo Day finalçısı. AI ilə zərərverici aşkarlanması üçün GuardianX MVP-ni — mobil tətbiq və veb platforma — sıfırdan qurdum. Yerli və xarici mentorlarla 45 saatlıq onlayn təlim keçdim, biznes modeli və təqdimat üzərində Alperen Zeki Gökmen ilə işlədim.$t$),
    ('coursera', $t$Maşın öyrənməsi — Stanford və DeepLearning.AI$t$, $t$İqtisadiyyat Nazirliyi yanında 4Sİ Mərkəzi, Təhsilin İnkişafı Fondu və Coursera-nın birgə layihəsi olan «4Sİ Akademiyası»na seçildim və tam təqaüdlə Coursera-ya giriş qazandım. Endryu Nqın tədris etdiyi Stanford və DeepLearning.AI kursunu bitirdim: xətti reqressiya, logistik reqressiya və modelin optimallaşdırılması.$t$),
    ('icsc-2025-qualification', $t$Beynəlxalq Kompüter Elmləri Yarışması 2025$t$, $t$2025 Beynəlxalq Kompüter Elmləri Yarışmasının (ICSC) seçmə turunda iştirak etdim; bütün testlərdən keçən kod üçün xüsusi qeyd aldım və Pre-Final mərhələsinə keçdim.$t$),
    ('math-competition-bhos', $t$BHOS riyaziyyat yarışması — «Bu bizə harda lazım olacaq?»$t$, $t$Bakı Ali Neft Məktəbinin Riyaziyyat Klubunun «Bu bizə harda lazım olacaq?» yarışmasında 3-cü yer. Yarış nəzəri riyaziyyatın real məsələlərə tətbiqini yoxlayırdı.$t$),
    ('scientific-conference-heydar-aliyev-100', $t$III Tələbə Respublika Elmi-Praktik Konfransı$t$, $t$Ümummilli Lider Heydər Əliyevin 100 illiyinə həsr olunmuş III Tələbə Respublika Elmi-Praktik Konfransında 1-ci yer. Tədqiqatım «Modul arifmetikası və qalıqlı bölmə» haqqında idi: hazırda əsasən universitetdə keçilən modul arifmetikasının məntiqi təfəkkürü inkişaf etdirmək üçün orta məktəbdə daha erkən tədris olunmasını əsaslandırdım.$t$),
    ('azira-mobile', $t$AZira — telefonda zərərverici tanıma$t$, $t$Şəkildən bir neçə saniyəyə kənd təsərrüfatı zərərvericisini tanıyan və azərbaycan, ingilis və rus dillərində mübarizə tövsiyəsi verən Flutter tətbiqi. Model telefonun özündə işləyir, ona görə tətbiq internet olmayan sahədə də tam işləyir.$t$),
    ('claude-cli-benchmark', $t$CLI gecikmə ölçməsi — üç proses və bir proses$t$, $t$Guardrail-lı çat addımının real gecikməsinin ölçülməsi: üç birdəfəlik CLI prosesi bir daimi prosesə qarşı. Metodologiya, xam nəticələr və qrafik ümumiləşdirilmədən dərc olunub.$t$),
    ('guardian-x', $t$Guardian_X — AI ilə kənd təsərrüfatı$t$, $t$Məhsulu qorumaq üçün kənd təsərrüfatı texnologiyası: AI ilə zərərvericiləri aşkarlayır, fermerə real vaxtda data vizuallaşdırması və avtomatik dərmanlama cədvəli verir.$t$),
    ('in-my-time', $t$In My Time$t$, $t$Hamı üçün ən uyğun görüş vaxtını tapan birgə planlama və səsvermə tətbiqi. İştirakçıların boş vaxtlarını birləşdirir və ən yaxşı aralıqları canlı yeniləmə ilə göstərir.$t$),
    ('key-distribution-center', $t$WeCrypt (açar paylama mərkəzi)$t$, $t$Kriptoqrafik bütövlüyə fokuslanan, başdan-sona şifrələnmiş mesajlaşma platforması. Simmetrik və asimmetrik şifrələməni birləşdirən öz açar paylama mərkəzi (KDC) məntiqini tətbiq edir.$t$),
    ('odoo-az-names', $t$AZ Names — Odoo 19 modulu$t$, $t$opendata.az portalından Azərbaycan adlarını — adı, mənasını və cinsini — idxal edib Odoo-da istifadəyə verən Odoo 19 modulu; adlar kontakt kartında seçilə bilən sahə kimi də görünür.$t$),
    ('portfolio-site', $t$Bu sayt — öz admin paneli olan portfolio$t$, $t$Oxuduğunuz sayt. Kontent JSON fayllarında yox, PostgreSQL-də saxlanır və bu sayt üçün yazılmış admin panelindən redaktə olunur: elementlər, teqlər, media, tərcümələr, sayt xəritəsi və CV versiyaları. Hər push-da konteyner image-ə yığılır və beş dəqiqə ərzində öz serverinə özü deploy olunur.$t$),
    ('signa', $t$Signa$t$, $t$Kotlin Multiplatform ilə qurulmuş, platformalararası siqnal monitorinqi və analizi aləti. Ətrafdakı radio siqnallarını (WiFi/Bluetooth) real vaxtda aşkarlayır, izləyir və Gemini AI ilə təhlükəsizlik auditi aparır.$t$),
    ('cpp-pro-builder', $t$C++ Pro Builder — VS Code genişləndirməsi$t$, $t$Windows-da tək C və C++ fayllarını CMake-siz və konfiqurasiyasız kompilyasiya edən VS Code genişləndirməsi. İcra fayllarını mənbə qovluğunun quruluşunu təkrarlayan ayrıca build qovluğunda saxlayır və tək fayl kompilyasiyasının iki problemini — dağınıq qovluqları və ad toqquşmalarını — həll edir.$t$),
    ('extracker', $t$ExTracker — sürücülük təcrübəsi izləyicisi$t$, $t$Sürücülərə səfərləri qeyd etməyə, sürücülük vərdişlərini təhlil etməyə və nailiyyət qazanmağa kömək edən veb tətbiq. Hava, tıxac və yanacaq səmərəliliyi üzrə interaktiv analitika var.$t$),
    ('max-secure-static-site', $t$MSSS — möhkəmləndirilmiş statik giriş portalı$t$, $t$Sadə HTML, JavaScript və Tailwind ilə qurulmuş müştəri tərəfli giriş portalı; build prosesi onu möhkəmləndirir: obfuskasiya, müdaxiləyə qarşı qoruma, qapalı Shadow DOM izolyasiyası və steqanoqrafik yükdaşıyıcı. Oxunaqlı mənbə ilə buraxılan build qəsdən fərqli artefaktlardır.$t$),
    ('shhyrinth', $t$Shhyrinth$t$, $t$LibGDX ilə yazılmış 2D sehrli labirint oyunu. Oyunçu sehrbazı idarə edir, 5 çətinlik səviyyəsində düşmənlə dolu labirintlərdən element gücləri və iksirlərlə keçir.$t$)
) AS v(item_id, title, description)
WHERE EXISTS (SELECT 1 FROM items i WHERE i.id = v.item_id)
ON CONFLICT DO NOTHING;
