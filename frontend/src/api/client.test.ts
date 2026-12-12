import { beforeEach, describe, expect, it, vi } from 'vitest'
import { request, setTokenProvider, setUnauthorizedHandler } from './client'
import { getHealth, login } from './endpoints'
import { ApiError, MESSAGES } from './errors'

const reply = (status: number, body?: unknown) => new Response(body === undefined ? '' : JSON.stringify(body), { status })

function stubFetch(response: Response) {
  const fetchMock = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const failure = (promise: Promise<unknown>) => promise.then(() => null, (error: unknown) => error as ApiError)

describe('client API', () => {
  const onUnauthorized = vi.fn()

  beforeEach(() => {
    onUnauthorized.mockClear()
    setTokenProvider(() => null)
    setUnauthorizedHandler(onUnauthorized)
  })

  it('préfixe les chemins par /api et ne met pas de jeton quand il n’y en a pas', async () => {
    const fetchMock = stubFetch(reply(200, { ok: true }))
    await expect(request('/assujettis')).resolves.toEqual({ ok: true })
    expect(fetchMock.mock.calls[0][0]).toBe('/api/assujettis')
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined()
  })

  it('ajoute le jeton Bearer', async () => {
    setTokenProvider(() => 'jeton')
    const fetchMock = stubFetch(reply(200, []))
    await request('/assujettis')
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer jeton')
  })

  it('n’envoie pas le jeton à la connexion et affiche le message du backend sur un 401', async () => {
    setTokenProvider(() => 'jeton')
    const fetchMock = stubFetch(reply(401, { error: 'Identifiants invalides' }))
    const error = await failure(login({ email: 'a@dop.example', password: 'x' }))
    expect(error).toMatchObject({ kind: 'unauthorized', message: 'Identifiants invalides' })
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined()
    expect(onUnauthorized).not.toHaveBeenCalled()
  })

  it('signale la fin de session sur un 401 authentifié', async () => {
    stubFetch(reply(401))
    const error = await failure(request('/assujettis'))
    expect(error?.message).toBe(MESSAGES.sessionExpired)
    expect(onUnauthorized).toHaveBeenCalledOnce()
  })

  it.each([
    [403, 'forbidden', MESSAGES.forbidden],
    [500, 'server', MESSAGES.server],
    [409, 'client', 'Déjà utilisé'],
  ])('traduit un %i en erreur « %s »', async (status, kind, message) => {
    stubFetch(reply(status, { error: 'Déjà utilisé' }))
    expect(await failure(request('/x'))).toMatchObject({ kind, status, message })
  })

  it('distingue serveur injoignable et délai dépassé', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    expect((await failure(request('/x')))?.kind).toBe('network')

    vi.stubGlobal('fetch', vi.fn((_url: string, init: RequestInit) =>
      new Promise((_resolve, reject) => init.signal?.addEventListener('abort', () => reject(new DOMException('abandon', 'AbortError')))),
    ))
    expect((await failure(request('/x', { timeoutMs: 5 })))?.kind).toBe('timeout')
  })

  it('traite un 503 d’Actuator comme un état de santé', async () => {
    stubFetch(reply(503, { status: 'DOWN' }))
    await expect(getHealth()).resolves.toEqual({ status: 'DOWN' })
  })
})
