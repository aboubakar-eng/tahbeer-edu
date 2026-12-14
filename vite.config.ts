import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  const isMasterExcluded = env.VITE_EXCLUDE_MASTER === 'true' || process.env.VITE_EXCLUDE_MASTER === 'true';

  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'auto',
        workbox: {
          importScripts: ['/push-sw.js'],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,json,woff,woff2,ttf}'],
          maximumFileSizeToCacheInBytes: 25000000,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//, /^\/mushaf\//, /^\/socket\.io/, /^\/__cookie_check\.html/, /^\/_aistudio/],
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          runtimeCaching: [
            {
              urlPattern: /\/mushaf\/.*\.json$/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'mushaf-data-cache',
                networkTimeoutSeconds: 8,
                expiration: {
                  maxEntries: 4,
                  maxAgeSeconds: 60 * 60 * 24 * 365
                },
                cacheableResponse: {
                  statuses: [200]
                }
              }
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365
                },
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365
                },
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            },
            {
              urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|woff|woff2|ttf|eot)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'assets-cache',
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 60 * 60 * 24 * 365
                },
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            }
          ]
        },
        manifest: {
          id: '/',
          name: 'نظام تحبير القرآني',
          short_name: 'تحبير',
          description: 'النظام الذكي الشامل لإدارة وتتبع حلقات تحفيظ القرآن الكريم والطلاب والمعلمين',
          theme_color: '#ffffff',
          background_color: '#ffffff',
          display: 'standalone',
          display_override: ['standalone', 'minimal-ui'],
          orientation: 'any',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/logo.svg',
              sizes: 'any',
              type: 'image/svg+xml',
              purpose: 'any'
            },
            {
              src: '/logo.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any maskable'
            }
          ]
        },
        devOptions: {
          enabled: false,
          type: 'module'
        }
      })
    ],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
      'import.meta.env.VITE_EXCLUDE_MASTER': JSON.stringify(isMasterExcluded ? 'true' : 'false'),
    },
    resolve: {
      alias: [
        { find: '@tahbeer/ui', replacement: path.resolve(__dirname, 'packages/ui') },
        { find: '@', replacement: path.resolve(__dirname, '.') },
        ...(isMasterExcluded
          ? [
              {
                find: /(?:.*\/)?components\/master-portal\/TahbeerMasterDashboard(?:\.tsx)?$/,
                replacement: path.resolve(__dirname, 'src/components/master-portal/TahbeerMasterDashboardStub.tsx'),
              },
            ]
          : []),
      ],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      allowedHosts: true,
    },
  };
});
