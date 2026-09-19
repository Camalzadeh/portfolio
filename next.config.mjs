/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  reactCompiler: false,

  // Produksiya image-i `standalone` çıxışı ilə qurulur.
  //
  // Bunsuz konteynerə BÜTÜN `node_modules` köçürülməli olardı — Next-in özü,
  // TypeScript, eslint, tailwind, hamısı. `standalone` isə serverin həqiqətən
  // işlətdiyi faylları izləyib bir qovluğa yığır. Hostda 4 GB RAM və paylaşılan
  // disk var; image ölçüsü burada dekorativ məsələ deyil.
  output: 'standalone',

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
