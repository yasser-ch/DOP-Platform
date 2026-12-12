// Données FICTIVES pour le développement sans backend (ticket S83). Aucune donnée réelle.
import type { AssujettiResponse, Role, StatutEcheance } from '../api/types'

export interface MockAccount {
  id: number
  email: string
  password: string
  role: Role
}

// Mot de passe commun des comptes de démonstration : il n'ouvre rien en dehors des mocks.
export const MOCK_PASSWORD = 'Mocks-DOP-2026'

export const MOCK_ACCOUNTS: MockAccount[] = [
  { id: 1, email: 'declarant@dop.example', password: MOCK_PASSWORD, role: 'DECLARANT' },
  { id: 2, email: 'magistrat@dop.example', password: MOCK_PASSWORD, role: 'MAGISTRAT' },
  { id: 3, email: 'tutelle@dop.example', password: MOCK_PASSWORD, role: 'AUTORITE_TUTELLE' },
  { id: 4, email: 'admin@dop.example', password: MOCK_PASSWORD, role: 'ADMIN' },
]

function assujetti(
  id: number,
  prenom: string,
  nom: string,
  organisme: string,
  echeanceDeclaration: string,
  statutEcheance: StatutEcheance,
  joursRestants: number,
): AssujettiResponse {
  return {
    id,
    cin: `XX00000${id}`,
    nom,
    prenom,
    email: id === 1 ? 'declarant@dop.example' : `assujetti${id}@dop.example`,
    fonction: 'Fonction (exemple)',
    organisme,
    dateEntreeFonction: '2026-01-15',
    echeanceDeclaration,
    echeanceRenouvellement: '2030-01-15',
    statutEcheance,
    joursRestants,
    importedAt: '2026-11-01T09:00:00Z',
    importedBy: 'tutelle@dop.example',
  }
}

export const MOCK_LISTE: AssujettiResponse[] = [
  assujetti(1, 'Samira', 'Exemple-Alaoui', 'Ministère (exemple)', '2027-03-31', 'A_VENIR', 109),
  assujetti(2, 'Youssef', 'Exemple-Bennani', 'Collectivité territoriale (exemple)', '2026-12-30', 'PROCHE', 18),
  assujetti(3, 'Karim', 'Exemple-Idrissi', 'Établissement public (exemple)', '2026-10-15', 'DEPASSEE', -58),
  assujetti(4, 'Nadia', 'Exemple-Tazi', 'Ministère (exemple)', '2027-06-30', 'A_VENIR', 200),
]
