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

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
