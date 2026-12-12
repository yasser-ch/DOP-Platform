import type { ComponentType } from 'react'
import { createBrowserRouter } from 'react-router'
import App from './App'
import { Spinner } from './design-system'
import NotFound from './pages/NotFound'
import RouteError from './pages/RouteError'

// Chaque page est dans son propre fichier JavaScript, téléchargé à la première visite.
function page(load: () => Promise<{ default: ComponentType }>) {
  return async () => ({ Component: (await load()).default })
}

const loading = (
  <div className="gov-loading">
    <Spinner label="Chargement de la page…" />
  </div>
)

// La protection des routes selon le rôle viendra ici avec le ticket S43 (DODP-57).
export const router = createBrowserRouter([
  {
    path: '/',
    Component: App,
    // Dernier recours : si la mise en page elle-même échoue.
    errorElement: <RouteError />,
    hydrateFallbackElement: loading,
    children: [
      {
        // Les erreurs des pages s'affichent sous l'en-tête, qui reste utilisable.
        errorElement: <RouteError />,
        children: [
          { index: true, lazy: page(() => import('./pages/Home')) },
          { path: 'espace-declarant', lazy: page(() => import('./pages/Declarant')) },
          { path: 'assujettis', lazy: page(() => import('./pages/Assujettis')) },
          { path: 'connexion', lazy: page(() => import('./pages/Login')) },
          { path: 'inscription', lazy: page(() => import('./pages/Register')) },
          { path: 'aide', lazy: page(() => import('./pages/Aide')) },
          { path: 'mentions-legales', lazy: page(() => import('./pages/Mentions')) },
          { path: 'confidentialite', lazy: page(() => import('./pages/Confidentialite')) },
          { path: 'conditions', lazy: page(() => import('./pages/Conditions')) },
          { path: 'cookies', lazy: page(() => import('./pages/Cookies')) },
          { path: 'licences', lazy: page(() => import('./pages/Licences')) },
          { path: 'desabonnement', lazy: page(() => import('./pages/Desabonnement')) },
          { path: 'suppression-donnees', lazy: page(() => import('./pages/SuppressionDonnees')) },
          { path: '*', Component: NotFound },
        ],
      },
    ],
  },
  // Guide de style : hors de la mise en page commune.
  { path: '/ui', lazy: page(() => import('./pages/UiGuide')), errorElement: <RouteError />, hydrateFallbackElement: loading },
])
