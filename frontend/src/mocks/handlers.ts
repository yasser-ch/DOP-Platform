// Simulation de l'API. Les réponses (codes, messages) imitent auth-service et assujettis-service.
import { delay, http, HttpResponse } from 'msw'
import type { LoginRequest, RegisterRequest, Role, VerificationResponse } from '../api/types'
import { MOCK_ACCOUNTS, MOCK_LISTE } from './data'

const TTL_SECONDS = 15 * 60
const LATENCY_MS = 300
// Adresse qui simule une panne du serveur, pour tester les messages d'erreur des écrans.
const BROKEN_EMAIL = 'panne@dop.example'

// Comptes en mémoire : les inscriptions sont perdues au rechargement de la page.
const accounts = [...MOCK_ACCOUNTS]

function error(status: number, message: string) {
  return HttpResponse.json({ error: message }, { status })
}

function base64Url(value: object): string {
  return btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

// Faux JWT : mêmes champs que JwtService (sub, role, iat, exp), mais non signé.
function createToken(email: string, role: Role): string {
  const now = Math.floor(Date.now() / 1000)
  return `${base64Url({ alg: 'HS256', typ: 'JWT' })}.${base64Url({ iss: 'dop-mocks', sub: email, role, iat: now, exp: now + TTL_SECONDS })}.mock-signature`
}

function readToken(request: Request): { sub: string; role: Role } | null {
  const [scheme, token] = (request.headers.get('Authorization') ?? '').split(' ')
  if (scheme !== 'Bearer' || !token?.endsWith('.mock-signature')) return null
  try {
    const claims = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return claims.exp * 1000 > Date.now() ? claims : null
  } catch {
    return null
  }
}

export const handlers = [
  http.post('/api/auth/register', async ({ request }) => {
    await delay(LATENCY_MS)
    const { email = '', password = '' } = (await request.json()) as Partial<RegisterRequest>
    const normalized = email.trim().toLowerCase()
    if (normalized === BROKEN_EMAIL) return error(503, 'Service indisponible')
    if (!/^\S+@\S+\.\S+$/.test(normalized) || password.length < 8 || password.length > 72) {
      return error(400, 'Données invalides')
    }
    if (accounts.some((account) => account.email === normalized)) return error(409, 'Inscription impossible avec cet email')
    const account = { id: accounts.length + 1, email: normalized, password, role: 'DECLARANT' as const }
    accounts.push(account)
    return HttpResponse.json({ id: account.id, email: account.email, role: account.role }, { status: 201 })
  }),

  http.post('/api/auth/login', async ({ request }) => {
    await delay(LATENCY_MS)
    const { email = '', password = '' } = (await request.json()) as Partial<LoginRequest>
    const normalized = email.trim().toLowerCase()
    if (normalized === BROKEN_EMAIL) return error(503, 'Service indisponible')
    const account = accounts.find((item) => item.email === normalized && item.password === password)
    if (!account) return error(401, 'Identifiants invalides')
    return HttpResponse.json({ accessToken: createToken(account.email, account.role), tokenType: 'Bearer', expiresIn: TTL_SECONDS })
  }),

  http.get('/api/assujettis', async ({ request }) => {
    await delay(LATENCY_MS)
    const user = readToken(request)
    if (!user) return error(401, 'Authentification requise')
    if (user.role !== 'AUTORITE_TUTELLE' && user.role !== 'ADMIN') return error(403, 'Accès refusé')
    return HttpResponse.json(MOCK_LISTE)
  }),

  http.get('/api/assujettis/me/verification', async ({ request }) => {
    await delay(LATENCY_MS)
    const user = readToken(request)
    if (!user) return error(401, 'Authentification requise')
    if (user.role !== 'DECLARANT') return error(403, 'Accès refusé')
    const found = MOCK_LISTE.find((item) => item.email === user.sub)
    const body: VerificationResponse = found
      ? {
          assujetti: true,
          accesFormulaire: true,
          message: `Vous figurez sur la liste des assujettis : vous devez déposer votre déclaration avant le ${found.echeanceDeclaration}.`,
          echeanceDeclaration: found.echeanceDeclaration,
          echeanceRenouvellement: found.echeanceRenouvellement,
          statutEcheance: found.statutEcheance,
        }
      : {
          assujetti: false,
          accesFormulaire: false,
          message: "Vous ne figurez pas sur la liste des assujettis : aucune déclaration n'est requise pour le moment.",
        }
    return HttpResponse.json(body)
  }),
]
