import { describe, expect, it, vi } from 'vitest'
import { createSession } from './session'

const jwt = (claims: object) => `x.${btoa(JSON.stringify(claims)).replace(/=+$/, '')}.y`

describe('session', () => {
  it('lit l’e-mail et le rôle, et calcule l’expiration', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_000)
    const session = createSession({ accessToken: jwt({ sub: 'a@dop.example', role: 'DECLARANT' }), tokenType: 'Bearer', expiresIn: 900 })
    expect(session).toMatchObject({ email: 'a@dop.example', role: 'DECLARANT', expiresAt: 901_000 })
  })

  it.each(['illisible', jwt({ sub: 'a@dop.example', role: 'INCONNU' }), jwt({ role: 'ADMIN' })])('refuse un jeton inexploitable', (accessToken) => {
    expect(createSession({ accessToken, tokenType: 'Bearer', expiresIn: 900 })).toBeNull()
  })
})
