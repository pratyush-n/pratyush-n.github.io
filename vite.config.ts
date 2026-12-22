import { defineConfig } from 'vite'
import { render } from './src/page'

// The whole page is rendered to static HTML here, at build time, from src/content.ts.
// The browser only downloads JavaScript for the interactive pieces.
export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'prerender',
      transformIndexHtml: { order: 'pre', handler: (html) => html.replace('<!--page-->', render()) },
    },
  ],
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['onnxruntime-web'] },
  build: { target: 'es2022' },
})
