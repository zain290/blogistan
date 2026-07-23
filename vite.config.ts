import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [react(), tailwindcss()],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
     allowedHosts: [
        'all',
        '.trycloudflare.com',
        'supporting-nobody-rain-paso.trycloudflare.com'
      ],
      hmr: false,
      port: 3000,
    },
    build: {
      // Target modern browsers to eliminate unnecessary polyfills
      target: ['es2020', 'chrome80', 'firefox80', 'safari14'],
      // Minify with esbuild (faster) — terser savings are marginal for this stack
      minify: 'esbuild',
      cssMinify: true,
      reportCompressedSize: false,
      // Raise the inline-asset threshold so tiny files aren't inlined into JS
      assetsInlineLimit: 4096,
      rollupOptions: {
        output: {
          manualChunks(id) {
            // ── React core (smallest, most-cached) ──────────────────────────
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-is') ||
              id.includes('node_modules/scheduler')
            ) {
              return 'vendor-react';
            }

            // ── React DOM (large, but rarely changes) ────────────────────────
            if (id.includes('node_modules/react-dom')) {
              return 'vendor-react-dom';
            }

            // ── Framer Motion (animation engine – heaviest single dep) ───────
            if (
              id.includes('node_modules/framer-motion') ||
              id.includes('node_modules/motion')
            ) {
              return 'vendor-framer-motion';
            }

            // ── Markdown rendering ────────────────────────────────────────────
            if (
              id.includes('node_modules/react-markdown') ||
              id.includes('node_modules/remark') ||
              id.includes('node_modules/rehype') ||
              id.includes('node_modules/unified') ||
              id.includes('node_modules/vfile') ||
              id.includes('node_modules/mdast') ||
              id.includes('node_modules/micromark') ||
              id.includes('node_modules/hast') ||
              id.includes('node_modules/unist')
            ) {
              return 'vendor-markdown';
            }

            // ── React Icons (large icon sprite library) ───────────────────────
            if (id.includes('node_modules/react-icons')) {
              return 'vendor-react-icons';
            }

            // ── Lucide React (icon set) ───────────────────────────────────────
            if (id.includes('node_modules/lucide-react')) {
              return 'vendor-lucide';
            }

            // ── All remaining node_modules go into a shared vendor chunk ──────
            if (id.includes('node_modules')) {
              return 'vendor-misc';
            }
          },
        },
      },
    },
  };
});
