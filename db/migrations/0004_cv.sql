-- 0004_cv.sql — CV versiyaları.
--
-- ⚠️ NİYƏ CƏDVƏL, NİYƏ `settings`-DƏ BİR AÇAR DEYİL
--
-- Tələb belədir: "hər generasiya yaddaşda versiya ilə qalsın, onlardan hansını
-- seçsəm saytda görsənsin". Yəni saxlanılan şey BİR dəyər deyil, SİYAHIDIR və
-- siyahının bir üzvü aktivdir. `settings`-dəki bir JSON açarı bunu daşıya
-- bilərdi, amma onda hər dəyişiklik bütün siyahını yenidən yazardı və "hansı
-- versiya nə vaxt yarandı" sualının cavabı olmazdı.
--
-- ---------------------------------------------------------------------------
-- ƏN VACİB QƏRAR: `snapshot`
-- ---------------------------------------------------------------------------
--
-- Versiya məzmunun ÖZÜNÜ saxlayır, ona istinad yox.
--
-- Səbəb: CV göndərilən sənəddir. Mart ayında bir işə göndərilən CV, aprel
-- ayında panelə girib bir layihənin təsvirini dəyişəndə SƏSSİZCƏ dəyişməməlidir
-- — əks halda "sənə göndərdiyim CV" ilə "linkdə duran CV" bir-birini tutmaz və
-- bunu heç kim fərq etməz.
--
-- Qiyməti: versiya köhnəlir. Element düzəldiləndə köhnə versiyalar köhnə mətni
-- saxlayır, və bu, QƏSDƏN belədir. Təzə məzmun istəyən yeni versiya yaradır.
--
-- ---------------------------------------------------------------------------
-- PDF
-- ---------------------------------------------------------------------------
--
-- PDF-i SERVER YARATMIR. Seçim sahibindir: CV səhifəsi HTML-dir və brauzerin
-- çap funksiyası ilə PDF-ə yazılır. Rədd edilən variantlar və səbəbləri:
--
--   @react-pdf/renderer  — işləyərdi (~20 MB RAM), amma `pg`-dən sonra ikinci
--                          runtime asılılığı olardı
--   Puppeteer/Chromium   — image +300 MB, render ~200 MB RAM; hostdakı tavan
--                          192m-dir, yəni partlayardı
--   Typst                — ikinci dil və ikinci şablon sistemi
--
-- Nəticə: `pdf_path` sahibin ÖZÜNÜN yüklədiyi faylı göstərir (media volume-u).
-- Boş ola bilər — o halda saytda yalnız HTML variantı görünür.

CREATE TABLE cv_versions (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    -- İnsan üçün ad: "2026 bahar, backend üçün". Sahibin özü yazır, çünki
    -- versiyaları bir-birindən ayıran şey tarix deyil, MƏQSƏDdir.
    label       text NOT NULL,

    lang        text NOT NULL CHECK (lang IN ('en', 'az')),

    -- Generasiya zamanı seçilənlər: hansı bölmələr, hansı elementlər, əlaqə
    -- sahələri. Forma buradan bərpa olunur, yəni "bunun eynisini bir dəyişikliklə
    -- təkrar yarat" mümkündür.
    options     jsonb NOT NULL DEFAULT '{}'::jsonb,

    -- Render olunacaq məzmunun DONDURULMUŞ nüsxəsi. Yuxarıdakı izaha bax.
    snapshot    jsonb NOT NULL,

    -- Sahibin brauzerdən çıxarıb geri yüklədiyi PDF. Media anbarına nisbi yol.
    -- `media/…` ilə başlamalıdır: `fixed_data/…` repo fayllarıdır və panel
    -- onlara toxunmamalıdır (bax media-store.ts).
    pdf_path    text CHECK (pdf_path IS NULL OR pdf_path LIKE 'media/%'),

    is_active   boolean NOT NULL DEFAULT false,

    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER cv_versions_set_updated_at
    BEFORE UPDATE ON cv_versions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Hər dildə YALNIZ BİR aktiv versiya ola bilər.
--
-- Bu, tətbiqdə yox, BAZADA bərkidilir. Səbəb: "əvvəlkini söndür, yenisini yandır"
-- iki UPDATE-dir və aralarında bir şey pozulsa ya iki aktiv, ya sıfır aktiv
-- versiya qalardı. Sayt isə "aktiv olan" deyib bir sətir gözləyir.
--
-- Qismi unikal indeks tam bunu edir: qeyri-aktiv sətirlərin sayı məhdud deyil.
CREATE UNIQUE INDEX cv_versions_one_active_per_lang
    ON cv_versions (lang) WHERE is_active;

CREATE INDEX cv_versions_recent_idx ON cv_versions (lang, created_at DESC);
