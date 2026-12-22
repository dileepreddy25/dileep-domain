import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://www.dileepreddytenali.com',
  trailingSlash: 'never',
  // Emits orbit.html; vercel.json serves it at /orbit and redirects old /orbit.html links.
  build: { format: 'file' },
  vite: { plugins: [tailwindcss()] },
});
