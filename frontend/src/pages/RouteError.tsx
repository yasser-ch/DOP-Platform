import { Alert, Banner, Button } from '../design-system'

// Page d'erreur générique : ne montre aucun détail technique à l'utilisateur.
// Cause la plus fréquente : un fichier de page introuvable après une mise à jour du site.
function RouteError() {
  return (
    <>
      <Banner title="Une erreur est survenue" subtitle="La page n'a pas pu être affichée." />
      <main className="ds-container">
        <Alert tone="danger">Rechargez la page. Si le problème persiste, réessayez dans quelques minutes.</Alert>
        <p style={{ marginTop: 'var(--space-5)' }}>
          <Button onClick={() => window.location.reload()}>Recharger la page</Button>{' '}
          <a href="/">Retour à l'accueil</a>
        </p>
      </main>
    </>
  )
}

export default RouteError
