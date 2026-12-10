import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import warpLogHandler from './api/warp-log.js'

// Runs the /api/warp-log relay while you use `npm run dev`
// (and `npm run preview`), so Warp import works on your own PC too.
// When the site is hosted on Vercel, Vercel runs api/warp-log.js itself.
function localApi() {
  const mount = (server) => {
    server.middlewares.use('/api/warp-log', (req, res) => {
      warpLogHandler(req, res)
    })
  }
  return {
    name: 'local-warp-log-api',
    configureServer: mount,
    configurePreviewServer: mount,
  }
}

// Let ngrok tunnels reach the dev / preview server. ngrok gives a new
// address each time (e.g. wiry-sandworm-hush.ngrok-free.dev); a leading
// "." allows every subdomain, so no edit is needed when it changes.
const NGROK_HOSTS = ['.ngrok-free.dev', '.ngrok-free.app', '.ngrok.app', '.ngrok.dev', '.ngrok.io']

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), localApi()],
  server: { allowedHosts: NGROK_HOSTS },
  preview: { allowedHosts: NGROK_HOSTS },
  // './' makes the built site work from any folder,
  // which is what GitHub Pages needs.
  base: './',
})
