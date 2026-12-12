import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { ApiError, MESSAGES } from '../api/errors'
import { useAuth } from '../auth/AuthContext'
import { Alert, Banner, Breadcrumb, Button, Card, Field, Input, Spinner } from '../design-system'

// Connexion (ticket S42). La saisie du code OTP relève de S86.
function Login() {
  const { user, login, logout } = useAuth()
  const navigate = useNavigate()
  const registered = useLocation().state as { email?: string } | null
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [failure, setFailure] = useState('')
  const [sending, setSending] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    const next: typeof errors = {}
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = 'Saisissez une adresse e-mail valide.'
    if (!password) next.password = 'Saisissez votre mot de passe.'
    setErrors(next)
    setFailure('')
    if (Object.keys(next).length > 0) return

    setSending(true)
    try {
      await login(email, password)
      navigate('/', { replace: true })
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : MESSAGES.server)
      setSending(false)
    }
  }

  return (
    <>
      <Breadcrumb items={[{ label: 'Accueil', href: '/' }, { label: 'Connexion' }]} />
      <Banner title="Connexion" subtitle="Accédez à votre espace" />
      <main className="ds-container" style={{ maxWidth: '34rem' }}>
        {registered && !user && (
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <Alert tone="success" title="Compte créé">
              Vous pouvez maintenant vous connecter.
            </Alert>
          </div>
        )}
        <Card>
          {user && !sending ? (
            <>
              <p>Vous êtes connecté avec {user.email}.</p>
              <Button variant="secondary" onClick={logout}>
                Se déconnecter
              </Button>
            </>
          ) : (
            <>
              <form onSubmit={handleSubmit} noValidate>
                <Field label="Adresse e-mail" error={errors.email}>
                  <Input name="email" type="email" autoComplete="email" defaultValue={registered?.email} />
                </Field>
                <Field label="Mot de passe" error={errors.password}>
                  <Input name="password" type="password" autoComplete="current-password" />
                </Field>
                <Button type="submit" disabled={sending}>
                  Se connecter
                </Button>
                {sending && <Spinner label="Connexion en cours…" />}
              </form>
              {failure && (
                <div style={{ marginTop: 'var(--space-4)' }}>
                  <Alert tone="danger">{failure}</Alert>
                </div>
              )}
              <p style={{ marginTop: 'var(--space-4)', marginBottom: 0 }}>
                Pas encore de compte ? <Link to="/inscription">Créer un compte</Link>
              </p>
            </>
          )}
        </Card>
      </main>
    </>
  )
}

export default Login
