import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import './design-system'
import { router } from './routes'

const root = document.getElementById('root')
if (!root) {
  throw new Error('Élément #root introuvable dans index.html')
}

// Les anciennes adresses « #/page » (maquettes) mènent à la nouvelle route.
if (window.location.hash.startsWith('#/')) {
  void router.navigate(window.location.hash.slice(1), { replace: true })
}

// API simulée (ticket S83) : uniquement en développement et si VITE_USE_MOCKS=true.
// import.meta.env.DEV vaut false au build : tout ce bloc, et MSW avec lui, disparaît de dist/.
async function prepare() {
  if (import.meta.env.DEV && import.meta.env.VITE_USE_MOCKS === 'true') {
    const { startMocks } = await import('./mocks/browser')
    await startMocks()
  }
}

// finally : si les mocks ne démarrent pas (Service Worker refusé), l'application s'affiche quand même.
void prepare()
  .catch((error) => console.error('Mocks non démarrés : les appels partent vers le backend.', error))
  .finally(() => {
    createRoot(root).render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    )
  })
