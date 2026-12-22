import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

/**
 * Build-time manifest plugin that scans `public/Environment/` for `.mp4` files
 * and matching poster frames in `public/Environment/posters/`, exposing them via
 * `virtual:environment-shorts` so future clips can be dropped in seamlessly.
 */
function environmentShortsManifest(): Plugin {
  const virtualModuleId = 'virtual:environment-shorts';
  const resolvedVirtualModuleId = '\0' + virtualModuleId;

  const readManifest = () => {
    const envDir = path.resolve(process.cwd(), 'public/Environment');
    const postersDir = path.resolve(envDir, 'posters');
    const webDir = path.resolve(envDir, 'web');

    const filenameSet = new Set<string>();
    if (fs.existsSync(envDir)) {
      for (const f of fs.readdirSync(envDir)) {
        if (/\.mp4$/i.test(f) && !f.startsWith('.')) {
          filenameSet.add(f);
        }
      }
    }
    if (fs.existsSync(webDir)) {
      for (const f of fs.readdirSync(webDir)) {
        if (/\.mp4$/i.test(f) && !f.startsWith('.')) {
          filenameSet.add(f);
        }
      }
    }

    const files = Array.from(filenameSet).sort();

    return files.map((filename) => {
      const base = filename.replace(/\.mp4$/i, '');
      let posterFilename: string | null = null;
      for (const ext of ['.jpg', '.jpeg', '.webp', '.png']) {
        if (fs.existsSync(path.join(postersDir, `${base}${ext}`))) {
          posterFilename = `${base}${ext}`;
          break;
        }
      }
      const webFilename = fs.existsSync(path.join(webDir, filename)) ? filename : null;
      return { filename, posterFilename, webFilename };
    });
  };

  return {
    name: 'environment-shorts-manifest',
    resolveId(id) {
      if (id === virtualModuleId) {
        return resolvedVirtualModuleId;
      }
    },
    load(id) {
      if (id === resolvedVirtualModuleId) {
        const entries = readManifest();
        return `export const ENVIRONMENT_SHORT_FILES = ${JSON.stringify(entries)};`;
      }
    },
  };
}

/**
 * Rewrites `/src/assets/...` entries inside `<link rel="preload" imagesrcset="...">`
 * to the exact hashed filenames emitted by Vite into `dist/assets/`.
 */
function rewritePreloadImageSrcSet(): Plugin {
  return {
    name: 'rewrite-preload-imagesrcset',
    enforce: 'post',
    transformIndexHtml(html, ctx) {
      if (!ctx.bundle) return html;
      const assetMap = new Map<string, string>();
      for (const item of Object.values(ctx.bundle)) {
        if (item.type === 'asset') {
          const baseName = path.basename(item.originalFileNames?.[0] || item.name || '');
          if (baseName) {
            assetMap.set(`/src/assets/images/${baseName}`, `/${item.fileName}`);
          }
        }
      }
      return html.replace(/imagesrcset="([^"]+)"/g, (_match, value: string) => {
        const rewritten = value
          .split(',')
          .map((candidate) => {
            const parts = candidate.trim().split(/\s+/);
            const mapped = assetMap.get(parts[0]);
            return mapped ? [mapped, ...parts.slice(1)].join(' ') : candidate.trim();
          })
          .join(', ');
        return `imagesrcset="${rewritten}"`;
      });
    },
  };
}

export default defineConfig(() => {
  const buildTimestamp = Date.now();
  return {
    plugins: [react(), tailwindcss(), environmentShortsManifest(), rewritePreloadImageSrcSet()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname || process.cwd(), '.'),
      },
    },
    build: {
      target: 'es2022',
      sourcemap: false,
      cssCodeSplit: true,
      chunkSizeWarningLimit: 800,
      rollupOptions: {
        output: {
          entryFileNames: `assets/[name]-[hash]-${buildTimestamp}.js`,
          chunkFileNames: `assets/[name]-[hash]-${buildTimestamp}.js`,
          assetFileNames: `assets/[name]-[hash]-${buildTimestamp}.[ext]`,
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('react') || id.includes('react-dom') || id.includes('scheduler')) {
                return 'vendor-react';
              }
              if (id.includes('motion')) {
                return 'vendor-motion';
              }
              if (id.includes('lucide-react')) {
                return 'vendor-lucide';
              }
              if (id.includes('@supabase') || id.includes('supabase')) {
                return 'vendor-supabase';
              }
            }
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      proxy: {
        '/api': {
          target: 'http://localhost:3001',
          changeOrigin: true,
        },
      },
    },
  };
});
