// Vite config for a demo site deployed to GitHub Pages (pairs with templates/deploy.yml).
// BASE_PATH is set by the workflow from the repo's Pages settings: '/' with a custom domain
// (e.g. https://<name>.actoelevate.com), '/<repo>/' on <user>.github.io. Locally it defaults to '/'.
// Never hard-code the base anywhere else: use import.meta.env.BASE_URL in code and %BASE_URL% in index.html.
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react(), tailwindcss()],
})
