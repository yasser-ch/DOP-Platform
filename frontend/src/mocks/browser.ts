import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

// Démarre le Service Worker de MSW. Les requêtes non simulées (fichiers, santé) passent normalement.
export function startMocks() {
  return setupWorker(...handlers).start({ onUnhandledRequest: 'bypass' })
}
