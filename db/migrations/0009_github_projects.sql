-- 0009_github_projects.sql — GitHub-da olan, saytda olmayan altı layihə.
--
-- TƏLƏB (2026-09-23, sahib): «menim github profilime bax ordan nese qesey
-- seyler varsa elave et».
--
-- ---------------------------------------------------------------------------
-- NƏ EDİLDİ VƏ NƏYƏ GÖRƏ MƏHZ BUNLAR
-- ---------------------------------------------------------------------------
--
-- `Camalzadeh` hesabında 35 publik repo var (API ilə oxundu, 2026-09-23).
-- Saytda isə altı layihə vardı. Fərqə baxıldı və üç yığına ayrıldı:
--
--   1. ONSUZ DA SAYTDADIR — in_my_time, signa, key_distribution_center,
--      extracker, guardian_x, shhyrinth
--   2. FORK, YƏNİ BAŞQASININ İŞİ — astem, research-assistant, ufaz_backEnd_php
--   3. DƏRS TAPŞIRIĞI — «Java Lessons, task N» seriyası (tic_tac_toe, streams,
--      lambdas, file_io, zoo_simulation…), dsa2_exercises, advanced_c,
--      linked_list, bookshop_simulation, csharp_tasks, online_banking_system,
--      restaurant_management_system, library_management_system, my_own_dsa,
--      multithreading_concurrency, python_chess_and_cracker, cpp_chess_engine
--
-- Aşağıdakı altısı heç birinə düşmür: hərəsi bitmiş, işlək və başqa bir şeyi
-- göstərən işdir. ⚠️ HƏR SAHƏ REPO-NUN ÖZÜNDƏN GƏLİR — README, `topics`,
-- lisenziya, yaradılma tarixi. Uydurulmuş bir cümlə yoxdur; olmayan bir şey
-- (məsələn ulduz sayı, istifadəçi rəyi) yazılmayıb.
--
-- ⚠️ SAHİB İSTƏNİLƏNİNİ PANELDƏN GİZLƏDƏ BİLƏR: `published = false`. Silmək
-- lazım deyil, çünki sətir burada YARADILIR, yəni təkrar idxal onu geri
-- gətirməz — bu, birdəfəlik miqrasiyadır.
--
-- ⚠️ TARİX = REPO-NUN YARADILMA TARİXİ (`created_at`), son push deyil. Səbəb:
-- sayt «nə vaxt işlənib» sualına cavab verir, «nə vaxt son dəfə toxunulub»
-- sualına yox — 2026-09-21-də bütün repo-lar sənəd təmizliyi üçün push
-- edilmişdi və o tarix heç nə demir.
--
-- ⚠️ TƏKRAR İŞLƏSƏ ZİYAN VERMİR: hər INSERT `ON CONFLICT DO NOTHING` ilədir,
-- yəni sahib bir elementi redaktə etdikdən sonra bu fayl yenidən işləsə,
-- redaktəsini üzərinə yazmır.

-- ---------------------------------------------------------------------------
-- 1. AZira — telefonda işləyən zərərverici tanıma
-- ---------------------------------------------------------------------------
--
-- `guardian_x`-dən AYRI sətirdir və olmalıdır: Guardian_X apparat + veb +
-- komanda layihəsidir, AZira isə modeli TELEFONUN ÖZÜNDƏ işlədən müstəqil
-- mobil tətbiqdir (FastViT, TFLite). Saytda GuardianX vardı, bu yox idi.

INSERT INTO items (id, type, subtype, title, description, date_year, date_month, published, sort_index, details)
VALUES (
    'azira-mobile', 'project', NULL,
    'AZira — On-Device Pest Recognition',
    'A Flutter application that identifies crop pests from a photograph in seconds and returns treatment guidance in Azerbaijani, English and Russian. The model runs on the phone itself, so the app stays fully functional in fields with no signal.',
    2026, 5, true, 37,
    '{
        "status": "Released",
        "topics": ["Mobile", "AI", "Offline-First", "AgriTech", "Android"],
        "github_url": "https://github.com/Camalzadeh/AZira_mobile",
        "key_features": [
            "On-device inference with a FastViT T12 model through TFLite — no server call, no signal needed",
            "Library of 20+ agricultural pests with descriptions in AZ, EN and RU",
            "Treatment guidance per pest: chemical options and agrotechnical advice",
            "PDF report generation and sharing for a detected pest",
            "Local scan history kept on the device"
        ],
        "technical_details": {
            "language": "Dart",
            "framework": "Flutter 3.35.2",
            "ai_engine": "TFLite (FastViT T12)",
            "state_management": "Riverpod",
            "storage": "Shared Preferences (offline cache)",
            "ci_cd": "GitHub Actions — APK and AAB built and published on every v* tag"
        },
        "project_context": "Built for Azerbaijani agriculture; the offline-first requirement comes from the fields themselves, where coverage is unreliable."
    }'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 2. C++ Pro Builder — VS Code genişləndirməsi
-- ---------------------------------------------------------------------------
--
-- Saytda BİR DƏNƏ DƏ alət (developer tooling) işi yox idi — hamısı tətbiq və
-- ya veb idi. Bu, başqa bir bacarığı göstərir: başqa proqramçıların gündəlik
-- işinə girən bir şey yazmaq.

INSERT INTO items (id, type, subtype, title, description, date_year, date_month, published, sort_index, details)
VALUES (
    'cpp-pro-builder', 'project', NULL,
    'C++ Pro Builder — VS Code Extension',
    'A VS Code extension that compiles single C and C++ files on Windows with no CMake and no configuration. It keeps executables out of the source tree by mirroring the source layout inside a dedicated build folder, and resolves the two failures that make single-file compilation awkward: cluttered directories and name collisions.',
    2025, 12, true, 38,
    '{
        "status": "Published (VSIX release)",
        "topics": ["Developer Tools", "C++", "VS Code", "Windows"],
        "github_url": "https://github.com/Camalzadeh/cpp-pro-builder",
        "release_url": "https://github.com/Camalzadeh/cpp-pro-builder/releases/latest",
        "key_features": [
            "Zero setup: no CMake, no build file, one keystroke (Ctrl+Alt+N)",
            "Build output mirrors the source tree — src/data/parser.cpp becomes build/cpp/data/parser.exe",
            "No collision between test.c and test.cpp in the same folder: C and C++ get separate build roots",
            "Handles file names containing spaces, which the naive compile command does not",
            "PowerShell-based compilation logic for reliable cross-folder builds"
        ],
        "technical_details": {
            "language": "TypeScript",
            "platform": "VS Code extension API",
            "shell": "PowerShell (Windows)",
            "license": "MIT"
        }
    }'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 3. Maximum Secure Static Site
-- ---------------------------------------------------------------------------

INSERT INTO items (id, type, subtype, title, description, date_year, date_month, published, sort_index, details)
VALUES (
    'max-secure-static-site', 'project', NULL,
    'MSSS — Hardened Static Access Portal',
    'A client-side access portal built from plain HTML, vanilla JavaScript and Tailwind, with a build pipeline that hardens it: obfuscation, anti-tamper shielding, closed Shadow DOM isolation and a steganographic payload carrier. The readable source and the shipped build are deliberately different artefacts.',
    2025, 10, true, 39,
    '{
        "status": "Live",
        "topics": ["Security", "Frontend", "Web", "Static Site"],
        "web_url": "https://camalzadeh.github.io/max_secure_static_site/",
        "github_url": "https://github.com/Camalzadeh/max_secure_static_site",
        "key_features": [
            "Build pipeline that obfuscates JavaScript and adds self-defending anti-tamper checks",
            "Steganographic PNG carrier generated at build time, decoded client-side",
            "Closed Shadow DOM isolation for the protected markup",
            "Security blocks bypassed on localhost so the source stays editable during development",
            "Ships as a standalone static folder — no server, deployable to GitHub Pages"
        ],
        "technical_details": {
            "language": "JavaScript (vanilla)",
            "styling": "Tailwind CSS",
            "build": "Node pipeline: Tailwind compile, steganographic asset generation, HTML minification, JS obfuscation",
            "hosting": "GitHub Pages",
            "license": "MIT"
        },
        "project_context": "An exercise in how far client-side hardening can actually go — and where it stops, since everything the browser runs is ultimately readable."
    }'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 4. AZ Names — Odoo 19 modulu
-- ---------------------------------------------------------------------------
--
-- ERP təcrübəsi CV-də vardı (Buta Grup təcrübəsi, `erp` teqi), amma saytda
-- onu göstərən BİR İŞ yox idi.

INSERT INTO items (id, type, subtype, title, description, date_year, date_month, published, sort_index, details)
VALUES (
    'odoo-az-names', 'project', NULL,
    'AZ Names — Odoo 19 Module',
    'An Odoo 19 module that imports Azerbaijani given names — the name, its meaning and the gender it belongs to — from the opendata.az portal and makes them usable inside Odoo, including as a selectable field on contact records.',
    2026, 4, true, 40,
    '{
        "status": "Working module",
        "topics": ["ERP", "Backend", "Python", "Open Data"],
        "github_url": "https://github.com/Camalzadeh/odoo_az_names",
        "key_features": [
            "One-action import from opendata.az, re-runnable to refresh the list",
            "Each name stored with its meaning and gender, browsable and searchable",
            "Own names can be added alongside the imported ones",
            "Extends res.partner so an Azerbaijani name can be selected on a contact",
            "Ships a Compose file with Odoo 19 and PostgreSQL for a one-command local run"
        ],
        "technical_details": {
            "language": "Python",
            "platform": "Odoo 19",
            "database": "PostgreSQL",
            "deployment": "Docker Compose (Odoo + PostgreSQL, addons mounted)",
            "data_source": "opendata.az",
            "license": "MIT"
        }
    }'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 5. Bu saytın özü
-- ---------------------------------------------------------------------------
--
-- ⚠️ SAYT ÖZ LAYİHƏ SİYAHISINDA YOX İDİ. Ziyarətçi ona elə indi baxır: panel,
-- baza, öz serveri və CI/CD — hamısı gözünün qabağındadır, amma heç bir yerdə
-- yazılmırdı.

INSERT INTO items (id, type, subtype, title, description, date_year, date_month, published, sort_index, details)
VALUES (
    'portfolio-site', 'project', NULL,
    'This Site — Portfolio with its own Admin Panel',
    'The site you are reading. Content lives in PostgreSQL rather than in JSON files, and is edited through an admin panel written for it: items, tags, media, translations, site map and CV versions. It builds into a container image on push and deploys itself to a self-hosted server within five minutes.',
    2026, 2, true, 41,
    '{
        "status": "Live",
        "topics": ["Full Stack", "Web", "Backend", "DevOps", "Self-Hosted"],
        "web_url": "https://jamalzadeh.inmytime.me",
        "github_url": "https://github.com/Camalzadeh/portfolio",
        "key_features": [
            "Admin panel for every piece of content — items, tags, media, EN/AZ translations, site map, CV versions",
            "CV generator: pick what goes in, freeze it as a version, print to PDF or download as Word",
            "Server-side language switching, so the Azerbaijani page is what a search engine sees",
            "Hand-written SQL and migrations — no ORM, one runtime dependency (pg)",
            "Push to main builds the image in GitHub Actions, publishes it to GHCR, and a five-minute timer on the host pulls it"
        ],
        "technical_details": {
            "language": "TypeScript",
            "framework": "Next.js 16 (App Router), React 19",
            "database": "PostgreSQL 18 (shared instance)",
            "styling": "Tailwind CSS",
            "auth": "scrypt password hash and an HMAC session cookie — no auth library",
            "ci_cd": "GitHub Actions to GHCR, pull-based deploy on the host",
            "hosting": "Self-hosted behind Caddy, in a 192 MB container"
        },
        "project_context": "Written to replace a file-based site that could not be updated without a commit."
    }'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 6. Claude CLI benchmark
-- ---------------------------------------------------------------------------
--
-- Kiçik iş, amma göstərdiyi şey böyükdür: bir iddianı ölçmək və nəticəni
-- qrafiklə dərc etmək.

INSERT INTO items (id, type, subtype, title, description, date_year, date_month, published, sort_index, details)
VALUES (
    'claude-cli-benchmark', 'project', NULL,
    'CLI Latency Benchmark — Three Processes vs One',
    'A measurement of the wall-clock latency of a guardrailed chat turn: three one-shot CLI processes against a single persistent process. Methodology, raw runs and the plotted result are published rather than summarised.',
    2026, 7, true, 42,
    '{
        "status": "Published",
        "topics": ["Benchmark", "Python", "Tooling"],
        "web_url": "https://camalzadeh.github.io/claude_cli_benchmark/",
        "github_url": "https://github.com/Camalzadeh/claude_cli_benchmark",
        "key_features": [
            "Compares process-per-turn against one persistent process on the same workload",
            "Wall-clock measurement, repeated runs, results plotted with matplotlib",
            "Raw data and the script published alongside the chart"
        ],
        "technical_details": {
            "language": "Python",
            "visualization": "matplotlib",
            "hosting": "GitHub Pages",
            "license": "MIT"
        }
    }'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- TEQLƏR
-- ---------------------------------------------------------------------------
--
-- Yalnız MÖVCUD teqlər bağlanır — yeni teq yaradılmır. Səbəb 0008-dədir:
-- teqləri elementdən yaratmaq məhz o 45 kateqoriyasız sətri doğurmuşdu.
--
-- `SELECT … WHERE EXISTS` quruluşu olmayan teqi səssizcə atlayır, yəni sahib
-- paneldən bir teqi silibsə, bu fayl yenə oturur.

INSERT INTO item_tags (item_id, tag_id)
SELECT v.item_id, v.tag_id
FROM (VALUES
    -- AZira
    ('azira-mobile', 'flutter'), ('azira-mobile', 'dart'),
    ('azira-mobile', 'riverpod'), ('azira-mobile', 'machine-learning'),
    ('azira-mobile', 'computer-vision'), ('azira-mobile', 'mobile-development'),
    ('azira-mobile', 'agritech'), ('azira-mobile', 'pest-detection'),
    ('azira-mobile', 'clean-architecture'),

    -- C++ Pro Builder
    ('cpp-pro-builder', 'c++'), ('cpp-pro-builder', 'c'),
    ('cpp-pro-builder', 'typescript'), ('cpp-pro-builder', 'production'),
    ('cpp-pro-builder', 'software-engineering'),

    -- MSSS
    ('max-secure-static-site', 'javascript'), ('max-secure-static-site', 'html'),
    ('max-secure-static-site', 'css'), ('max-secure-static-site', 'tailwind-css'),
    ('max-secure-static-site', 'cybersecurity'), ('max-secure-static-site', 'frontend'),
    ('max-secure-static-site', 'web'), ('max-secure-static-site', 'github'),

    -- Odoo AZ Names
    ('odoo-az-names', 'python'), ('odoo-az-names', 'erp'),
    ('odoo-az-names', 'postgresql'), ('odoo-az-names', 'docker'),
    ('odoo-az-names', 'backend'), ('odoo-az-names', 'api'),

    -- bu sayt
    ('portfolio-site', 'typescript'), ('portfolio-site', 'next-js'),
    ('portfolio-site', 'react'), ('portfolio-site', 'postgresql'),
    ('portfolio-site', 'tailwind-css'), ('portfolio-site', 'docker'),
    ('portfolio-site', 'ghcr'), ('portfolio-site', 'github-actions'),
    ('portfolio-site', 'full-stack'), ('portfolio-site', 'backend'),
    ('portfolio-site', 'frontend'), ('portfolio-site', 'production'),
    ('portfolio-site', 'web'),

    -- benchmark
    ('claude-cli-benchmark', 'python'), ('claude-cli-benchmark', 'data-analytics'),
    ('claude-cli-benchmark', 'artificial-intelligence')
) AS v(item_id, tag_id)
WHERE EXISTS (SELECT 1 FROM items i WHERE i.id = v.item_id)
  AND EXISTS (SELECT 1 FROM tags t WHERE t.id = v.tag_id)
ON CONFLICT DO NOTHING;
