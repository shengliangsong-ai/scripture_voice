import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const pkg = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, 'package.json'), 'utf8')) as {
  version?: string;
};
const buildTimestamp = `${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`;

function computeDataVersion(version: string): string {
  const hash = crypto.createHash('sha256');
  hash.update(version);
  const dataRoot = path.resolve(import.meta.dirname, 'public/data');
  for (const rel of ['books-manifest.json', 'images/manifest.json']) {
    const file = path.join(dataRoot, rel);
    if (fs.existsSync(file)) {
      hash.update(fs.readFileSync(file));
    }
  }
  for (const dir of ['books', 'content/en', 'content/zh-CN']) {
    const fullDir = path.join(dataRoot, dir);
    if (!fs.existsSync(fullDir)) continue;
    const files = fs.readdirSync(fullDir).sort();
    for (const f of files) {
      if (!f.endsWith('.json')) continue;
      const st = fs.statSync(path.join(fullDir, f));
      hash.update(`${dir}/${f}:${st.size}:${Math.trunc(st.mtimeMs)};`);
    }
  }
  return `${version}-${hash.digest('hex').slice(0, 10)}`;
}

const dataVersion = computeDataVersion(pkg.version ?? '1.4.0');

export default defineConfig(() => {
  return {
    define: {
      __APP_VERSION__: JSON.stringify(pkg.version ?? '1.2.0'),
      __BUILD_TIME__: JSON.stringify(buildTimestamp),
      __DATA_VERSION__: JSON.stringify(dataVersion),
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png'],
        manifest: {
          id: '/',
          name: 'Scripture Voice',
          short_name: 'Scripture',
          description:
            'An offline-capable Bible audio, study, and devotional reader powered by local scripture JSON and on-device OS voice synthesis.',
          theme_color: '#fdf8f6',
          background_color: '#FAFAF9',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          shortcuts: [
            {
              name: 'Matthew 1 — Gospels',
              short_name: 'Matthew 1',
              description: 'Open Gospel of Matthew, Chapter 1',
              url: '/?book=matthew&chapter=1',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Psalm 23 — Daily Comfort',
              short_name: 'Psalm 23',
              description: 'Open Psalm 23 scripture, audio & devotional',
              url: '/?book=psalm&chapter=23',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Guided Reading Plans',
              short_name: 'Plans',
              description: 'Open daily Bible reading plans & progress',
              url: '/?view=plans',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
          ],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          cleanupOutdatedCaches: true,
          skipWaiting: true,
          clientsClaim: true,
          ignoreURLParametersMatching: [/^book$/, /^chapter$/, /^verse$/, /^lang$/, /^ref$/, /^view$/, /^utm_/, /^fbclid$/],
          globPatterns: [
            '**/*.{js,css,html,ico,png,svg,woff,woff2}',
            'data/images/**/*.json',
          ],
          globIgnores: [
            '**/cn2t-*.js',
            '**/t2cn-*.js',
            '**/jspdf*.js',
            '**/html2canvas*.js',
            '**/purify*.js',
            '**/otChapterCaptions*.js',
          ],
          maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /\/assets\/.*\.js(\?.*)?$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'scripture-lazy-chunks-cache',
                expiration: {
                  maxEntries: 80,
                  maxAgeSeconds: 60 * 60 * 24 * 90,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\/data\/books-manifest\.json(\?.*)?$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'scripture-books-cache',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 90,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\/data\/books\/.*\.json(\?.*)?$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'scripture-books-cache',
                expiration: {
                  maxEntries: 150,
                  maxAgeSeconds: 60 * 60 * 24 * 90,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\/data\/(content|bible|devotionals|lyrics)\/.*\.json(\?.*)?$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'scripture-data-cache',
                expiration: {
                  maxEntries: 1000,
                  maxAgeSeconds: 60 * 60 * 24 * 90,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\/src\/assets\/images\/.*\.(jpg|jpeg|png|webp)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'scripture-artwork-cache',
                expiration: {
                  maxEntries: 1250,
                  maxAgeSeconds: 60 * 60 * 24 * 180,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\/data\/videos\/.*\.(mp4|vtt)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'scripture-videos-cache',
                rangeRequests: true,
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 60 * 60 * 24 * 90,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    build: {
      chunkSizeWarningLimit: 1200,
      rolldownOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
              return 'react-vendor';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'icons-vendor';
            }
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
