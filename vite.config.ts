import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

/**
 * Two apps from one codebase: `vite build` is PersianMeow, `vite build --mode begociao` is Bego Ciao.
 * Each gets its own name, icons and audio (publicDir), output folder and web app manifest.
 */
const APPS = {
  persianmeow: {
    title: 'PersianMeow · Learn Persian (Farsi) free, A1 to B2',
    short: 'PersianMeow',
    description: 'Learn Persian (Farsi) free, from A1 to B2: Finglish and a real Persian voice for every word, dialogues, culture and a track for couples. In English and Italian (impara il persiano).',
    lang: 'en',
    dir: 'ltr',
    publicDir: 'public',
    theme: '#0a7b7a',
    background: '#eef3f6',
    favicon: '<link rel="icon" href="./favicon.svg" type="image/svg+xml" />',
    includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
    outDir: 'dist',
    url: 'https://persianmeow.shabnazghaffari.com/',
    ogTitle: 'PersianMeow · Learn Persian with Pishi the cat',
    keywords: 'learn Persian free, learn Persian, learn Farsi, Persian course, Farsi lessons, Persian alphabet, Finglish, Persian for beginners, Persian for couples, Nowruz, PersianMeow, impara il persiano, imparare il persiano, imparare il farsi, corso di persiano gratis',
    staticHtml: `<main style="max-width:680px;margin:0 auto;padding:24px 16px;font-family:system-ui,sans-serif;line-height:1.6">
<h1>PersianMeow: learn Persian (Farsi) with Pishi the cat</h1>
<p>A free course that teaches Persian to English and Italian speakers, from A1 to B2. Every word comes with Finglish (Persian in English letters) and recorded Persian audio, so you can start before you can read the alphabet.</p>
<ul><li>The Persian alphabet: all 32 letters and their shapes</li><li>24 units: greetings, numbers, family, food, shopping, travel, work, opinions, poetry, the news</li><li>Grammar, sentence building, real dialogues and readings</li><li>Spaced review, level tests, streaks and offline use</li></ul>
<p>Also available in Italian: <i>impara il persiano</i>. Made by Shabnaz Ghaffari.</p></main>`,
  },
  begociao: {
    title: 'Bego Ciao · بگو چائو · یادگیری ایتالیایی',
    short: 'Bego Ciao',
    description: 'ایتالیایی را از A1 تا B2 با پیتزی، پرندهٔ پیتزایی، یاد بگیر: تلفظ هر کلمه با حروف فارسی و صدای ضبط‌شده.',
    lang: 'fa',
    dir: 'rtl',
    publicDir: 'public-begociao',
    // The owner's palette (BegoCiao_assets README): terracotta and cream, the colours of Pizzi's icon.
    theme: '#E2725B',
    background: '#FFF4E0',
    favicon: '<link rel="icon" href="./favicon.ico" sizes="48x48" />',
    includeAssets: ['favicon.ico', 'apple-touch-icon.png'],
    outDir: 'dist-begociao',
    url: 'https://begociao.shabnazghaffari.com/',
    ogTitle: 'Bego Ciao · بگو چائو · یادگیری زبان ایتالیایی با پیتزی',
    keywords: 'یادگیری ایتالیایی, آموزش زبان ایتالیایی, زبان ایتالیایی رایگان, ایتالیایی برای فارسی زبانان, learn Italian for Persian speakers, Bego Ciao, بگو چائو',
    staticHtml: `<main dir="rtl" style="max-width:680px;margin:0 auto;padding:24px 16px;font-family:Tahoma,system-ui,sans-serif;line-height:1.8">
<h1>بگو چائو: یادگیری زبان ایتالیایی با پیتزی</h1>
<p>یک دورهٔ رایگان برای فارسی‌زبان‌ها که ایتالیایی را از سطح A1 تا B2 آموزش می‌دهد. تلفظ هر کلمهٔ ایتالیایی با حروف فارسی نوشته شده و صدای ضبط‌شده دارد.</p>
<ul><li>۲۴ درس: سلام و احوال‌پرسی، اعداد، خانواده، غذا، خرید، سفر، کار، فرهنگ ایتالیا، ادبیات</li><li>دستور زبان به فارسی، ساختن جمله، گفت‌وگو و متن خواندنی</li><li>مرور فاصله‌دار، آزمون سطح و استفاده بدون اینترنت</li></ul>
<p>ساختهٔ شبناز غفاری.</p></main>`,
  },
} as const

/**
 * Each build is one app. Every comparison with APP_ID (src/app.ts) in the app's own code becomes a comparison of two
 * literals ('begociao' === 'persianmeow'), so the bundler drops the other app's branches together with the pages,
 * chunks and content only they import: Bego Ciao never carries PersianMeow's mascot, cast or dictionary, and the
 * other way round (scripts/check-bego-brand.mjs checks the Bego Ciao build). Node scripts and tests read APP_ID as
 * before (src/app.ts), so they still see both apps.
 */
function appConstant(appId: string): Plugin {
  const lit = JSON.stringify(appId)
  return {
    name: 'app-constant',
    // Only when building: the dev server and the tests keep reading APP_ID from src/app.ts.
    apply: 'build',
    enforce: 'post',
    transform(code, id) {
      const file = id.split('\\').join('/')
      if (file.includes('/node_modules/') || !/\/src\/[^?]*\.(ts|vue)(\?|$)/.test(file) || !code.includes('APP_ID')) return null
      const out = code.replace(/\bAPP_ID(?=\s*[!=]==)|(?<=[!=]==\s*)\bAPP_ID\b/g, lit)
      return out === code ? null : { code: out, map: null }
    },
  }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** Canonical address, sharing previews and structured data (a free educational web app). */
function seoHead(app: (typeof APPS)[keyof typeof APPS]): string {
  const image = `${app.url}og-image.png`
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: app.short,
    alternateName: app.title,
    url: app.url,
    description: app.description,
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Web, Android, iOS',
    inLanguage: app.lang,
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    image,
    author: { '@type': 'Person', name: 'Shabnaz Ghaffari', url: 'https://www.shabnazghaffari.com/' },
  }
  return [
    `<link rel="canonical" href="${app.url}" />`,
    `<meta name="keywords" content="${esc(app.keywords)}" />`,
    `<meta name="author" content="Shabnaz Ghaffari" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${esc(app.short)}" />`,
    `<meta property="og:title" content="${esc(app.ogTitle)}" />`,
    `<meta property="og:description" content="${esc(app.description)}" />`,
    `<meta property="og:url" content="${app.url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(app.ogTitle)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:image" content="${image}" />`,
    `<script type="application/ld+json">${JSON.stringify(ld)}</script>`,
  ].join('\n    ')
}

export default defineConfig(({ mode }) => {
  const appId = mode === 'begociao' ? 'begociao' : 'persianmeow'
  const app = APPS[appId]
  return {
    // Relative base + hash routing: the build runs from any path (GitHub Pages, a subfolder, or inside the native app).
    base: './',
    publicDir: app.publicDir,
    define: { __APP_ID__: JSON.stringify(appId) },
    plugins: [
      vue(),
      appConstant(appId),
      {
        name: 'app-html',
        transformIndexHtml: (html: string, ctx?: { bundle?: Record<string, { type: string; name?: string; fileName: string }> }) =>
          html
            // main.ts starts the app (src/boot.ts) only after a move link was imported (src/lib/move.ts): fetch it at
            // once anyway, alongside the small entry, so first visits do not wait for one file after the other.
            .replace('</head>', () => {
              const boot = Object.values(ctx?.bundle ?? {}).find((c) => c.type === 'chunk' && c.name === 'boot')
              return `${boot ? `  <link rel="modulepreload" crossorigin href="./${boot.fileName}">
  ` : ''}</head>`
            })
            .replace('<!--app-seo-->', seoHead(app))
            .replace('<!--app-static-->', app.staticHtml)
            .replace(/<title>.*<\/title>/, `<title>${app.title}</title>`)
            .replace('<link rel="icon" href="./favicon.svg" type="image/svg+xml" />', app.favicon)
            .replace(/(<meta name="theme-color" content=")[^"]*"/, `$1${app.theme}"`)
            .replace(/<html lang="en">/, `<html lang="${app.lang}" dir="${app.dir}">`)
            .replace(/content="PersianMeow"/g, `content="${app.short}"`)
            .replace(/(<meta name="description" content=")[^"]*"/, `$1${app.description}"`),
        // A sitemap so search engines find the app's address (hash routes are one page to them).
        generateBundle(this: { emitFile: (f: { type: 'asset'; fileName: string; source: string }) => void }) {
          this.emitFile({
            type: 'asset',
            fileName: 'sitemap.xml',
            source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${app.url}</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>${appId === 'persianmeow' ? `<url><loc>${app.url}learn-persian/</loc><changefreq>monthly</changefreq><priority>0.9</priority></url>` : `<url><loc>${app.url}learn-italian/</loc><changefreq>monthly</changefreq><priority>0.9</priority></url>`}</urlset>\n`,
          })
        },
      },
      VitePWA({
        // Registered from main.ts, and only on the web: the native apps ship every file already.
        injectRegister: null,
        registerType: 'autoUpdate',
        includeAssets: [...app.includeAssets],
        manifest: {
          id: './',
          name: app.title,
          short_name: app.short,
          description: app.description,
          lang: app.lang,
          dir: app.dir,
          start_url: './',
          scope: './',
          display: 'standalone',
          orientation: 'portrait',
          background_color: app.background,
          theme_color: app.theme,
          categories: ['education'],
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          // The whole course is in the JS bundle, so precaching the build makes every lesson work offline.
          // Bego Ciao: Pizzi too (small WebPs, he is on almost every screen), and the cast's 21 round avatars (about
          // 100 KB in all), so the Characters page and the dialogue lines show faces at once, offline and on slow links.
          // The cast's other drawings (moods, poses) are cached as they are seen (below).
          globPatterns: ['**/*.{js,css,html,svg,png,webmanifest,woff2}', ...(appId === 'begociao' ? ['pizzi/*.webp', 'cast/*/avatar.webp'] : [])],
          // The whole course is one bundle of about 2 MB; allow up to 4 MB so it is never silently left out of the cache.
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          // The cast's faces the app shows (idle, happy, sad, confused, waving, talking, avatar) are precached for
          // offline lessons (src/lib/castMood.ts); the shocked and head-scratching faces are not used yet.
          globIgnores: ['**/node_modules/**', 'characters/*_shock*.svg', 'characters/*_happy_scratch.svg'],
          navigateFallback: 'index.html',
          // Bego Ciao lives in a subfolder of PersianMeow's site; PersianMeow's worker must leave it alone.
          navigateFallbackDenylist: appId === 'persianmeow' ? [/\/begociao(\/|$)/, /\/learn-persian(\/|$)/] : [/\/learn-italian(\/|$)/],
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              // Pronunciation clips: cached as they are played, and a unit's clips are saved when it is opened
              // (src/lib/offlineAudio.ts), so its lessons have sound offline. About 40 units' worth.
              urlPattern: ({ url }) => url.pathname.includes('/audio/') && url.pathname.endsWith('.mp3'),
              handler: 'CacheFirst',
              options: { cacheName: `${appId}-audio`, rangeRequests: true, expiration: { maxEntries: 8000, maxAgeSeconds: 60 * 60 * 24 * 365 }, cacheableResponse: { statuses: [0, 200] } },
            },
            // Bego Ciao's cast drawings (public-begociao/cast/, about 1.5 MB in all) are not precached, for learners on
            // slow connections (only the small avatars are, above): each face is kept once it has been shown, so
            // lessons seen before work offline.
            ...(appId === 'begociao' ? [{
              urlPattern: ({ url }: { url: URL }) => url.pathname.includes('/cast/') && url.pathname.endsWith('.webp'),
              handler: 'CacheFirst' as const,
              options: { cacheName: 'begociao-cast', expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 365 }, cacheableResponse: { statuses: [0, 200] } },
            }] : []),
          ],
        },
      }),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    build: {
      target: 'es2022',
      outDir: app.outDir,
      rolldownOptions: {
        treeshake: {
          // The course content (src/content/, src/courses/) is plain data: a module whose exports nothing uses is
          // dropped whole, so one app's build never carries the other's songs, cast or dictionary.
          moduleSideEffects: (id: string) => !/\/src\/(content|courses)\/[^?]*\.ts$/.test(id.split('\\').join('/')),
        },
      },
    },
  }
})
