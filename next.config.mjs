/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  reactCompiler: false,

  experimental: {
    serverActions: {
      // Defolt hədd 1 MB-dır və admin panelində fayl yükləmək üçün AZDIR:
      // mövcud sertifikat PDF-lərinin özü bu həddi keçir. 16 MB `media-store.ts`
      // -dəki yoxlama ilə eynidir; ikisi fərqli olsa, böyük fayl Next-in
      // özündən oxunmaz bir səhvlə qayıdardı, bizim aydın mesajımızla yox.
      //
      // Bu, Node-dan keçən YEGANƏ böyük ötürmədir və yalnız yükləmə anındadır.
      // Faylların verilməsi Caddy-dədir.
      bodySizeLimit: '16mb',
    },
  },
};

export default nextConfig;
