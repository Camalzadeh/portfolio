-- 0015_cv_no_word_files.sql — hazır CV-lərin Word nüsxələri silindi (2026-12-08).
--
-- TƏLƏB (2026-12-08, sahib): "word saxlamağa heç ehtiyac yox, sil hamısını".
-- `public/cv/*.docx` faylları image-dən çıxarıldı və `db/cv-archive.json`-da
-- `docx` sahəsi yoxdur. Bu miqrasiya bazada onlara istinadı silir: əks halda
-- `/cv/download/<id>/docx` olmayan fayla yönləndirərdi.
--
-- Yalnız `cv/…` (image-dəki fayllar). Paneldən yüklənən `media/…` sənədlərinə
-- toxunulmur. `file` növündə PDF qalır, yəni `cv_versions_file_has_document`
-- yoxlaması pozulmur. Təkrar işləsə heç nə dəyişmir.

UPDATE cv_versions
SET docx_path = NULL
WHERE docx_path LIKE 'cv/%';
