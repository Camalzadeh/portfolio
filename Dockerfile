# portfolio — web image.
#
# Native modul yoxdur: parol `node:crypto` scrypt-i ilə hash-lənir, sessiya isə
# HMAC cookie-dir. Ona görə `python3/make/g++` qatı lazım deyil və image kiçik
# qalır. Yeganə runtime asılılığı `pg`-dir.
#
# QURMA VAXTI BAZA YOXDUR. `next build` burada, GitHub Actions-da işləyir və
# hostdakı PostgreSQL-ə çata bilməz. Tətbiq bunu bilir: `app/layout.tsx`-də
# `dynamic = 'force-dynamic'` var, yəni heç bir səhifə qurma zamanı prerender
# olunmur. O sətri silsən, bu Dockerfile `ECONNREFUSED` ilə düşəcək.

FROM node:22-alpine AS deps

WORKDIR /app

# Əvvəlcə yalnız manifest: mənbə dəyişəndə npm qatı təkrar qurulmasın.
# `--omit=dev` BURADA YAZILMIR — `next build` üçün TypeScript, Tailwind və
# eslint lazımdır. Runtime qatına onlardan heç nə keçmir (aşağı bax).
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund


FROM node:22-alpine AS build

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY package.json package-lock.json ./
COPY next.config.mjs tsconfig.json postcss.config.js tailwind.config.js eslint.config.mjs ./
COPY src ./src
COPY public ./public
COPY db ./db
COPY scripts ./scripts

RUN npm run build


FROM node:22-alpine AS runtime

WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    # `standalone` serveri defolt olaraq yalnız localhost-a qulaq asır;
    # konteynerdə bu, kənardan çatılmaz demək olardı.
    HOSTNAME=0.0.0.0 \
    # Yalnız bu prosesin ehtiyacı qədər heap. Boş buraxılsa Node HOSTUN RAM-ını
    # baza götürür — konteyner limitini görmür — və limitə OOM ilə çırpılır.
    #
    # ÖLÇÜLDÜ (bu image, yerli, canlı baza ilə): boşda 57.7 MB; 60 paralel
    # səhifə sorğusu altında pik 91.4 MB. 128 MB heap bundan yuxarıdır, compose
    # tavanı isə 192m — yəni heap tavana çatmamışdan əvvəl GC işə düşür.
    # Bu rəqəmi dəyişsən, compose-dakı `mem_limit`-i də dəyiş.
    NODE_OPTIONS=--max-old-space-size=128

# `standalone` Next-in izlədiyi faylları bir yerə yığır: server, onun həqiqətən
# işlətdiyi `node_modules` və `package.json`. TypeScript, eslint, tailwind bura
# DÜŞMÜR — onlar yalnız qurma qatında qaldı.
COPY --from=build /app/.next/standalone ./
# Statik artefaktlar və `public/` izlənmir, ona görə ayrıca köçürülür.
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public

# PDF generasiyasının şriftləri.
#
# ⚠️ BU SƏTİR ARTIQDIR — ÖLÇÜLDÜ, VƏ QƏSDƏN SAXLANILIR. Əvvəlcə burada
# "standalone bunları götürmür" yazılmışdı; yoxlanıldı və YANLIŞ çıxdı:
# `next build`-dən sonra `.next/standalone/src/fonts/` onsuz da mövcuddur,
# GHCR-dən çəkilmiş image-də də oradadır (2026-09-22).
#
# Səbəb yəqin ki `@vercel/nft`-in evristikasıdır: `path.join(process.cwd(),
# 'src', 'fonts')` ifadəsini həll edib qovluğu bütöv götürür. Amma bu,
# zəmanət deyil — evristika Next versiyası ilə dəyişə bilər, və dəyişsə
# `/cv/download/<id>/pdf` YALNIZ PRODUKSİYADA ENOENT verərdi; inkişaf
# mühitində işləməyə davam edərdi. 130 KB-lıq təkrar bu riski bağlayır.
COPY --from=build /app/src/fonts ./src/fonts

# Miqrasiya runner-i və SQL faylları. Bunlar tətbiqin özünə lazım deyil —
# deploy sırasında `docker compose run --rm web npm run db:migrate` ilə
# işlədilir (bax stack.env → DEPLOY_MIGRATE). `pg` modulu standalone-un
# node_modules-undadır, ona görə əlavə asılılıq gətirmir.
COPY --from=build /app/db ./db
COPY --from=build /app/scripts/migrate.mjs ./scripts/migrate.mjs

# CV arxivinin idxalı. Miqrasiyadan FƏRQLİ OLARAQ deploy zamanı ÖZÜ İŞLƏMİR —
# o, məzmun idxalıdır və məzmun avtomatik dəyişdirilməməlidir (`db:import`
# də eyni səbəbdən əldədir). Hostda bir dəfə, sahibin əli ilə işlədilir:
#
#   docker compose -f /srv/stacks/portfolio/docker-compose.yml #       run --rm web node scripts/import-cvs.mjs --dry-run
#
# Manifest (`db/cv-archive.json`) onsuz da yuxarıdakı `db` sətri ilə gəlir.
COPY --from=build /app/scripts/import-cvs.mjs ./scripts/import-cvs.mjs

# İKİ yazıla bilən yol lazımdır və hər ikisi ölçülmüş səhvdən sonra buradadır.
#
# 1. `/app/data/media` — yüklənən fayllar. Volume onun üstünə mount olunur;
#    burada yaradılmasının səbəbi odur ki, volume boş olanda da yol mövcud
#    olsun və sahibi `node` olsun, əks halda ilk yükləmə EACCES verərdi.
#
# 2. `/app/.next/cache` — Next-in prerender keşi. `unstable_cache` nəticəni
#    diskə yazır. Qovluq `root`-a məxsus olanda tətbiq QALXIR, `/healthz` 200
#    verir, amma HƏR səhifə 500-dür:
#      EACCES: permission denied, mkdir '/app/.next/cache'
#    Yəni healthcheck sağlam deyir, sayt isə işləmir — bu səhv məhz həqiqi
#    image sınananda göründü.
RUN mkdir -p /app/data/media /app/.next/cache && chown -R node:node /app/data /app/.next

USER node

EXPOSE 3000

# Bazaya toxunan yoxlama: "qalxıb amma bazasız" hal sağlam görünməsin, yoxsa
# deploy sınmış versiyanı sakitcə yerləşdirər.
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
