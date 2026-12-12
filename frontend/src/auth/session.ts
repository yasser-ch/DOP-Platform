// Session de connexion : lecture du jeton. Le jeton reste en mémoire, jamais dans le navigateur (S42).
import type { LoginResponse, Role } from '../api/types'

export interface Session {
  token: string
  email: string
  role: Role
  /** Instant d'expiration, en millisecondes. */
  expiresAt: number
}

export const ROLE_LABELS: Record<Role, string> = {
  DECLARANT: 'Déclarant',
  MAGISTRAT: 'Magistrat',
  AUTORITE_TUTELLE: 'Autorité de tutelle',
  ADMIN: 'Administrateur',
}

// Décode la charge utile du JWT pour l'affichage. La signature n'est PAS vérifiée ici :
// seul le backend peut le faire, et c'est lui qui contrôle les droits à chaque requête.
function readClaims(token: string): { sub?: unknown; role?: unknown } {
  const payload = token.split('.')[1] ?? ''
  const bytes = Uint8Array.from(atob(payload.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0))
  return JSON.parse(new TextDecoder().decode(bytes)) as { sub?: unknown; role?: unknown }
}

/** Retourne null si la réponse du serveur ne contient pas un jeton exploitable. */
export function createSession({ accessToken, expiresIn }: LoginResponse): Session | null {
  try {
    const { sub, role } = readClaims(accessToken)
    if (typeof sub !== 'string' || typeof role !== 'string' || !(role in ROLE_LABELS)) return null
    // Durée relative donnée par le serveur : insensible à une horloge du poste mal réglée.
    return { token: accessToken, email: sub, role: role as Role, expiresAt: Date.now() + expiresIn * 1000 }
  } catch {
    return null
  }
}
