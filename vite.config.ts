import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Preloads the two Latin font files every screen uses, so they don't arrive
 * late and force a re-layout. (The venue data is deliberately not preloaded:
 * on a slow connection it would compete with the app's own JavaScript.)
 */
function preloadFonts(): Plugin {
  return {
    name: 'mira-preload-fonts',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        return Object.values(ctx.bundle ?? {})
          .map((f) => f.fileName)
          .filter((f) => /(plus-jakarta-sans|fredoka)-latin-wght-normal-[\w-]+\.woff2$/.test(f))
          .map((f) => ({
            tag: 'link',
            attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${f}`, crossorigin: '' },
            injectTo: 'head' as const,
          }));
      },
    },
  };
}

/**
 * `vite preview` serves the static place pages, each screen's copy of the app
 * page and each language's app page at the same clean addresses as the hosting
 * config (/tempat/<slug>, /en/tempat/<slug>, /jelajahi, /en/peta), so local
 * runs and the e2e suite see what the live site serves.
 */
function staticPageUrls(): Plugin {
  return {
    name: 'mira-static-page-urls',
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        const place = /^(\/(?:en|su|zh|ko|ja))?\/tempat(?:\/([a-z0-9-]+))?\/?(\?.*)?$/.exec(req.url ?? '');
        const screen = /^(\/(?:en|su|zh|ko|ja))?\/(jelajahi|peta|tersimpan)(\/[^.?]+)?\/?(\?.*)?$/.exec(req.url ?? '');
        const app = /^\/(en|su|zh|ko|ja)(?:\/[^.?]*)?(\?.*)?$/.exec(req.url ?? '');
        if (place) req.url = `${place[1] ?? ''}${place[2] ? `/tempat/${place[2]}` : '/tempat'}.html${place[3] ?? ''}`;
        // Only Tersimpan has screens below it (add, edit).
        else if (screen && (!screen[3] || screen[2] === 'tersimpan')) req.url = `${screen[1] ?? ''}/${screen[2]}.html${screen[4] ?? ''}`;
        else if (app) req.url = `/${app[1]}/index.html${app[2] ?? ''}`;
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), preloadFonts(), staticPageUrls()],
  build: {
    // The venue dataset is its own lazily loaded chunk (~1 MB raw, much smaller gzipped).
    chunkSizeWarningLimit: 1600,
    // Fonts stay separate files: the hosting CSP (font-src 'self') blocks data: URLs.
    assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined),
  },
  preview: {
    // Local preview only: lets the e2e suite load the app inside a sandboxed
    // iframe (opaque origin) to prove the storage fallback. Hosting config is separate.
    cors: true,
  },
  test: {
    // Pure logic tests; the UI is covered end-to-end by Playwright (e2e/).
    environment: 'node',
    include: ['tests/unit/**/*.test.{ts,tsx}'],
    restoreMocks: true,
  },
});
