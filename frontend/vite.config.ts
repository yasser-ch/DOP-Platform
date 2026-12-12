import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// En développement, le navigateur ne parle qu'à une seule origine (le serveur Vite).
// Vite relaie /api/... vers l'API Gateway (localhost:8080) en retirant le préfixe /api :
// aucune configuration CORS n'est nécessaire côté backend.
// Sert le Service Worker de MSW en développement uniquement : il n'est pas dans public/,
// donc il ne se retrouve jamais dans le build de production.
const mockWorker: Plugin = {
  name: 'dop-mock-worker',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url === '/mockServiceWorker.js') req.url = '/node_modules/msw/lib/mockServiceWorker.js'
      next()
    })
  },
}

export default defineConfig({
  plugins: [react(), mockWorker],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
