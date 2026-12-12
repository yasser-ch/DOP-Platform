import { Link, useNavigate } from 'react-router'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { register } from '../api/endpoints'
import { ApiError, MESSAGES } from '../api/errors'
import { Alert, Banner, Breadcrumb, Button, Card, CheckboxField, Field, Input, Spinner } from '../design-system'

interface FormErrors {
  email?: string
  password?: string
  confirm?: string
  age?: string
  terms?: string
}

// Inscription (ticket S42) : validation côté client puis POST /auth/register.
// Données demandées : uniquement l'e-mail et le mot de passe (minimisation). Aucune date de naissance :
// l'âge s'atteste par une case à cocher.
function Register() {
  const [errors, setErrors] = useState<FormErrors>({})
  const [failure, setFailure] = useState('')
  const [sending, setSending] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    const confirm = String(form.get('confirm') ?? '')
    const next: FormErrors = {}
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = 'Saisissez une adresse e-mail valide.'
    if (password.length < 8 || password.length > 72) next.password = 'Le mot de passe doit contenir entre 8 et 72 caractères.'
    if (confirm !== password) next.confirm = 'Les deux mots de passe ne correspondent pas.'
    if (form.get('age') !== 'on') next.age = 'Ce service est réservé aux personnes de 18 ans ou plus.'
    if (form.get('terms') !== 'on') next.terms = 'Vous devez accepter les conditions et la politique de confidentialité pour créer un compte.'
    setErrors(next)
    setFailure('')
    if (Object.keys(next).length > 0) return

    setSending(true)
    try {
      await register({ email, password })
      navigate('/connexion', { state: { email } })
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : MESSAGES.server)
      setSending(false)
    }
  }

  return (
    <>
      <Breadcrumb items={[{ label: 'Accueil', href: '/' }, { label: 'Créer un compte' }]} />
      <Banner title="Créer un compte" subtitle="Inscrivez-vous pour accéder à votre espace" />
      <main className="ds-container" style={{ maxWidth: '34rem' }}>
        <Card>
          <p>Nous ne demandons que votre adresse e-mail et un mot de passe.</p>
          <form onSubmit={handleSubmit} noValidate>
            <Field label="Adresse e-mail" error={errors.email}>
              <Input name="email" type="email" autoComplete="email" />
            </Field>
            <Field label="Mot de passe" help="Entre 8 et 72 caractères." error={errors.password}>
              <Input name="password" type="password" autoComplete="new-password" />
            </Field>
            <Field label="Confirmation du mot de passe" error={errors.confirm}>
              <Input name="confirm" type="password" autoComplete="new-password" />
            </Field>

            <CheckboxField name="age" label="Je confirme avoir 18 ans ou plus." error={errors.age} />
            <CheckboxField
              name="terms"
              error={errors.terms}
              label={
                <>
                  J'ai lu et j'accepte les{' '}
                  <Link to="/conditions" target="_blank" rel="noopener noreferrer">
                    conditions d'utilisation
                  </Link>{' '}
                  et la{' '}
                  <Link to="/confidentialite" target="_blank" rel="noopener noreferrer">
                    politique de confidentialité
                  </Link>
                  .
                </>
              }
            />

            <Button type="submit" disabled={sending}>
              Créer mon compte
            </Button>
            {sending && <Spinner label="Création du compte…" />}
          </form>
          {failure && (
            <div style={{ marginTop: 'var(--space-4)' }}>
              <Alert tone="danger">{failure}</Alert>
            </div>
          )}
          <p style={{ marginTop: 'var(--space-4)', marginBottom: 0 }}>
            Déjà inscrit ? <Link to="/connexion">Se connecter</Link>
          </p>
        </Card>
      </main>
    </>
  )
}

export default Register
