import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { Alert, AppHeader, Button, ButtonLink, CheckboxField, CookieBanner, Field, Input, Modal, NewsCarousel, Select, Spinner, StatusBadge, Table, Tile } from './index'

const withRouter = (element: ReactElement) => render(<MemoryRouter>{element}</MemoryRouter>)

describe('formulaires', () => {
  it('Button ne soumet pas un formulaire par défaut', () => {
    render(<Button>Valider</Button>)
    expect(screen.getByRole('button', { name: 'Valider' }).getAttribute('type')).toBe('button')
  })

  it('Field relie le libellé, l’aide et l’erreur au champ', () => {
    render(
      <Field label="Adresse e-mail" help="Pour vous connecter." error="Adresse invalide.">
        <Input type="email" />
      </Field>,
    )
    const input = screen.getByLabelText('Adresse e-mail')
    expect(input.getAttribute('aria-invalid')).toBe('true')
    const described = input.getAttribute('aria-describedby')!.split(' ').map((id) => document.getElementById(id)?.textContent)
    expect(described).toEqual(['Pour vous connecter.', 'Adresse invalide.'])
  })

  it('CheckboxField n’est jamais cochée par défaut', async () => {
    render(<CheckboxField label="J’accepte" />)
    const box = screen.getByRole<HTMLInputElement>('checkbox', { name: 'J’accepte' })
    expect(box.checked).toBe(false)
    await userEvent.click(box)
    expect(box.checked).toBe(true)
  })

  it('Select propose ses options', () => {
    render(
      <Select aria-label="Statut" defaultValue="b">
        <option value="a">A</option>
        <option value="b">B</option>
      </Select>,
    )
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Statut' }).value).toBe('b')
  })
})

describe('affichage', () => {
  it('Alert annonce les erreurs comme urgentes et le reste poliment', () => {
    render(
      <>
        <Alert tone="danger">Erreur</Alert>
        <Alert tone="success">Réussi</Alert>
      </>,
    )
    expect(screen.getByRole('alert').textContent).toContain('Erreur')
    expect(screen.getByRole('status').textContent).toContain('Réussi')
  })

  it('Spinner, StatusBadge et Table exposent leur texte', () => {
    render(
      <>
        <Spinner label="Envoi en cours" />
        <StatusBadge tone="warning">Échéance proche</StatusBadge>
        <Table caption="Assujettis">
          <tbody>
            <tr>
              <td>Exemple</td>
            </tr>
          </tbody>
        </Table>
      </>,
    )
    expect(screen.getByRole('status').textContent).toContain('Envoi en cours')
    expect(screen.getByText('Échéance proche').className).toContain('ds-badge--warning')
    expect(screen.getByRole('table', { name: 'Assujettis' })).toBeTruthy()
  })

  it('Modal s’ouvre avec un titre accessible', () => {
    render(
      <Modal open onClose={() => {}} title="Confirmer">
        Texte
      </Modal>,
    )
    expect(screen.getByRole('dialog', { name: 'Confirmer' })).toBeTruthy()
  })
})

describe('navigation', () => {
  it('ButtonLink et Tile sont des liens du routeur', () => {
    withRouter(
      <>
        <ButtonLink href="/aide">Aide</ButtonLink>
        <Tile title="Mon compte" href="/connexion">
          Accéder
        </Tile>
      </>,
    )
    expect(screen.getByRole('link', { name: 'Aide' }).getAttribute('href')).toBe('/aide')
    expect(screen.getByRole('link', { name: /Mon compte/ }).getAttribute('href')).toBe('/connexion')
  })

  it('AppHeader ouvre une rubrique et la referme avec Échap', async () => {
    withRouter(<AppHeader menu={[{ label: 'Aide et textes', items: [{ href: '/aide', label: 'Aide' }] }]} />)
    const trigger = screen.getByRole('button', { name: 'Aide et textes' })
    await userEvent.click(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    await userEvent.keyboard('{Escape}')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  })

  it('AppHeader remplace « Connexion » par l’utilisateur connecté', async () => {
    const onLogout = vi.fn()
    withRouter(<AppHeader menu={[{ label: 'M', items: [] }]} user={{ email: 'a@dop.example', role: 'Déclarant' }} onLogout={onLogout} />)
    expect(screen.queryByRole('link', { name: 'Connexion' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Déconnexion' }))
    expect(onLogout).toHaveBeenCalledOnce()
  })

  it('NewsCarousel change d’actualité et peut être mis en pause', async () => {
    const slide = (title: string) => ({ title, date: '', summary: '', href: '/aide', image: 'x', alt: title })
    withRouter(<NewsCarousel slides={[slide('Première'), slide('Seconde')]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Actualité suivante' }))
    expect(screen.getByRole('heading', { name: 'Seconde' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Lecture' })).toBeTruthy()
  })

  it('CookieBanner donne le même style à « Refuser » et « Accepter »', () => {
    const labels = { title: 'Cookies', text: 'Texte', accept: 'Accepter', refuse: 'Refuser', more: 'En savoir plus' }
    withRouter(<CookieBanner labels={labels} policyHref="/cookies" onAccept={() => {}} onRefuse={() => {}} />)
    expect(screen.getByRole('button', { name: 'Refuser' }).className).toBe(screen.getByRole('button', { name: 'Accepter' }).className)
  })
})
