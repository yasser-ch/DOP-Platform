# frontend

Interface web de la plateforme DOP : React 18 + TypeScript (strict) + Vite.
Choix documentés dans [`docs/decisions/`](../docs/decisions/) : framework (0002), design system (0003), conformité des données (0004), refonte institutionnelle (0005).

L'interface est pour l'instant un ensemble de **maquettes** (données fictives, formulaires non reliés à l'API), sauf l'inscription, la connexion et le test de santé de l'accueil qui appelle `/api/actuator/health`. Les vrais écrans suivent les tickets Jira (routage S81, connexion S42, etc.).

## Prérequis

- Node 20.19+ (Node 22 recommandé, utilisé en CI et dans le Dockerfile)
- Pour que le test de santé réponde en local : l'API Gateway démarrée sur `localhost:8080`

## Commandes

```bash
npm install      # installe les dépendances (npm ci pour une installation reproductible)
npm run dev      # serveur de développement sur http://localhost:5173
npm run dev:mocks # même serveur avec l'API simulée (sans backend)
npm run build    # vérification TypeScript puis build de production dans dist/
npm run lint     # ESLint (TypeScript, hooks React, accessibilité)
npm test         # tests Vitest + Testing Library
```

## Pages et routage

Routage avec React Router (`src/routes.tsx`) : chaque page est chargée à la demande, l'en-tête et le pied de page sont communs, une adresse inconnue affiche la page 404 et une erreur de chargement ou d'affichage affiche une page d'erreur. La protection des routes par rôle relève du ticket S43. Le guide de style est sur `/ui`.

| Adresse | Page |
|---|---|
| `/` | Accueil |
| `/espace-declarant` | Espace déclarant (situation, échéances) |
| `/assujettis` | Liste des assujettis (recherche, filtre) |
| `/connexion`, `/inscription` | Connexion, inscription (consentements et âge) |
| `/aide`, `/mentions-legales` | Aide et FAQ, mentions légales |
| `/confidentialite`, `/conditions`, `/cookies` | Politique de confidentialité, conditions d'utilisation, cookies |
| `/licences` | Licences et crédits (polices, images) |
| `/desabonnement` | Se désabonner des e-mails |
| `/suppression-donnees` | Demande de suppression des données |

Les textes juridiques sont des **textes de maquette** à compléter et valider par l'équipe avant toute mise en ligne.

## Structure

```
frontend/
├── index.html            # point d'entrée HTML (icône d'onglet)
├── public/               # fichiers servis tels quels : sceau, images d'illustration, licence de la police
├── vite.config.ts        # config Vite (plugin React + proxy /api)
├── tsconfig.json         # TypeScript en mode strict
├── nginx.conf            # config nginx de l'image Docker (proxy /api + fallback SPA)
├── Dockerfile            # build Node 22, puis nginx non-root sur le port 8080
└── src/
    ├── main.tsx          # monte le routeur
    ├── routes.tsx        # table des routes (pages chargées à la demande)
    ├── App.tsx           # mise en page commune : en-tête, pied de page, bannière de cookies
    ├── consent.tsx       # consentement au stockage non essentiel
    ├── accessibility.ts  # préférences d'affichage (taille du texte, contraste)
    ├── i18n.tsx          # aperçu FR / AR (en-tête, pied de page, accueil)
    ├── api/              # couche d'accès à l'API (seul endroit qui connaît /api)
    ├── design-system/    # tokens CSS, composants, polices, motifs
    └── pages/            # pages (maquettes)
```

## API simulée (mocks)

`npm run dev:mocks` active des mocks [MSW](https://mswjs.io) (`VITE_USE_MOCKS=true`, fichier `.env.mocks`). Ils sont désactivés par défaut et n'existent pas dans le build de production.

Simulés : `/auth/register`, `/auth/login`, `/assujettis`, `/assujettis/me/verification`. Comptes fictifs : `declarant@dop.example`, `magistrat@dop.example`, `tutelle@dop.example`, `admin@dop.example` (mot de passe dans `src/mocks/data.ts`). L'adresse `panne@dop.example` simule une panne du serveur.

## Appeler l'API

Les composants n'écrivent jamais de `fetch` ni de chemin d'API : ils importent les fonctions de `src/api/endpoints.ts`.
Les erreurs arrivent sous forme d'`ApiError` (`kind` : `network`, `timeout`, `unauthorized`, `forbidden`, `server`, `client`) avec un message prêt à afficher en français.
Le jeton JWT n'est pas géré ici : le contexte d'authentification le fournit avec `setTokenProvider` et se déconnecte via `setUnauthorizedHandler` en cas de 401.

## Authentification

Le jeton JWT est conservé **en mémoire uniquement** (`src/auth/AuthContext.tsx`) : recharger la page déconnecte. La déconnexion est automatique à l'expiration (15 minutes) ou sur un 401. Le rôle lu dans le jeton sert à l'affichage ; les droits sont contrôlés par le backend. La protection des routes relève de S43 et le code OTP de S86.

## Qualité et sécurité

La CI (`.github/workflows/frontend.yml`) enchaîne `npm audit --audit-level=high` (échec sur une vulnérabilité HIGH ou CRITICAL), le lint, les tests, le build et la vérification que les mocks sont absents de `dist/`. TypeScript reste en version 6.0 tant que typescript-eslint ne prend pas en charge la version 7.

## Fonctionnement du proxy `/api`

Règle du projet : le front n'appelle **jamais** autre chose que `/api/...`. Le navigateur ne parle donc qu'à une seule origine, ce qui évite toute configuration CORS.

- **Développement** : Vite relaie `/api/xxx` vers `http://localhost:8080/xxx` (API Gateway) en retirant le préfixe `/api` (voir `vite.config.ts`).
- **Production (Docker)** : nginx relaie `/api/xxx` vers `http://api-gateway:8080/xxx` (voir `nginx.conf`) et renvoie `index.html` pour toute route inconnue. Le conteneur doit donc être sur le même réseau Docker que le service `api-gateway`.

Exemple : `GET /api/actuator/health` atteint `GET /actuator/health` sur l'API Gateway.

## Données personnelles et conformité

- **Pas de donnée inutile** : l'inscription ne demande que l'e-mail et le mot de passe. L'âge (18 ans ou plus) s'atteste par une case à cocher, sans date de naissance.
- **Consentements** : aucune case n'est cochée par défaut. L'inscription exige l'acceptation des conditions et de la politique de confidentialité ; les rappels par e-mail sont facultatifs.
- **Stockage navigateur** : voir la page `/cookies`. Aucun suivi, aucune mesure d'audience, aucun service tiers (les polices sont hébergées avec le site). La mémorisation des préférences d'affichage n'a lieu qu'avec le consentement de l'utilisateur ; le jeton de connexion reste en mémoire, jamais dans le navigateur.
- **Droits** : pages de désabonnement et de suppression de données.

### À prévoir côté backend (maquettes non reliées)

Ces écrans n'ont pas encore d'endpoint correspondant :

- désabonnement des e-mails (lien présent dans chaque e-mail envoyé par `notification-service`) ;
- demande de suppression des données (avec les règles de conservation légales) ;
- enregistrement du consentement aux rappels par e-mail (la case a été retirée de l'inscription tant que le backend ne peut pas l'enregistrer).

## Accessibilité

Lien d'évitement, focus visible, navigation complète au clavier (le focus passe au contenu à chaque changement de page, Échap ferme le menu d'accessibilité), contrastes contrôlés WCAG 2.1 AA (audit automatique des textes de toutes les pages), menu flottant (taille du texte, contraste élevé), icônes décoratives masquées aux lecteurs d'écran.

## Images d'illustration

Elles se placent dans `public/images/` au format WebP (environ 1200 × 800) : `patio`, `zellige`, `salle`, `dossiers`, `couloir`, `porte`, `donnees`, `archives` (extension `.webp`). Tant qu'un fichier manque, un motif zellige le remplace. Règles : ni personne reconnaissable, ni drapeau, emblème, logo ou texte incrusté.

## Licences

Police : IBM Plex Sans Arabic, sous SIL Open Font License 1.1 (texte dans `public/licenses/`). Le sceau est propre à la plateforme et les images d'illustration sont générées par IA ; les conditions d'usage de l'outil sont à vérifier avant publication (page `/licences`).
