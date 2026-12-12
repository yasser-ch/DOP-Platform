import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Outlet, ScrollRestoration, useLocation, useNavigation } from 'react-router'
import { useAccessibility } from './accessibility'
import { AuthProvider, useAuth } from './auth/AuthContext'
import { ROLE_LABELS } from './auth/session'
import { ConsentProvider, useConsent } from './consent'
import { AccessibilityMenu, AppFooter, Alert, AppHeader, CookieBanner, LanguageSwitch, SkipLink, Spinner } from './design-system'
import type { FooterColumn, MenuEntry, NavLink } from './design-system'
import { LangContext, useT } from './i18n'
import type { Lang } from './i18n'

// Mise en page commune : en-tête, zone de contenu (la page de la route), pied de page.
function Shell({ lang, onLangChange }: { lang: Lang; onLangChange: (lang: Lang) => void }) {
  const { pathname: path } = useLocation()
  const loading = useNavigation().state === 'loading'
  const t = useT()
  const auth = useAuth()
  const consent = useConsent()
  const a11y = useAccessibility(consent.choice === 'accepted')
  const contentRef = useRef<HTMLDivElement>(null)
  const previousPath = useRef(path)

  // Après un changement de page, le focus passe au contenu : les utilisateurs du clavier et des lecteurs d'écran
  // ne restent pas bloqués dans le menu.
  useEffect(() => {
    if (previousPath.current !== path) {
      contentRef.current?.focus({ preventScroll: true })
      previousPath.current = path
    }
  }, [path])

  const links: NavLink[] = [
    { href: '/', label: t('navHome') },
    { href: '/espace-declarant', label: t('navDeclarant') },
    { href: '/assujettis', label: t('navAssujettis') },
    { href: '/connexion', label: t('navLogin') },
  ]
  const menu: MenuEntry[] = [
    {
      label: t('menuDeclaration'),
      items: [
        { href: '/', label: t('menuPresentation') },
        { href: '/connexion', label: t('menuSubmit') },
      ],
    },
    { label: t('menuAssujettis'), items: [{ href: '/assujettis', label: t('menuList') }] },
    {
      label: t('navDeclarant'),
      items: [
        { href: '/espace-declarant', label: t('menuSituation') },
        { href: '/inscription', label: t('menuSignup') },
      ],
    },
    {
      label: t('menuHelp'),
      items: [
        { href: '/aide', label: t('footerHelp') },
        { href: '/mentions-legales', label: t('footerLegal') },
        { href: '/conditions', label: t('footerTerms') },
        { href: '/confidentialite', label: t('footerPrivacy') },
      ],
    },
  ]
  const columns: FooterColumn[] = [
    { title: t('footerUseful'), items: links.slice(0, 3) },
    {
      title: t('footerInfo'),
      items: [
        { href: '/aide', label: t('footerHelp') },
        { href: '/mentions-legales', label: t('footerLegal') },
        { href: '/confidentialite', label: t('footerPrivacy') },
        { href: '/conditions', label: t('footerTerms') },
        { href: '/cookies', label: t('footerCookies') },
        { href: '/licences', label: t('footerLicenses') },
      ],
    },
    {
      title: t('footerMyData'),
      items: [
        { href: '/desabonnement', label: t('footerUnsubscribe') },
        { href: '/suppression-donnees', label: t('footerDeletion') },
        { label: t('footerManageCookies'), onClick: consent.reopen },
      ],
    },
  ]

  return (
    <>
      <SkipLink href={path} onActivate={() => contentRef.current?.focus()}>
        {t('skip')}
      </SkipLink>
      {consent.bannerOpen && (
        <CookieBanner
          labels={{
            title: t('cookieTitle'),
            text: t('cookieText'),
            accept: t('cookieAccept'),
            refuse: t('cookieRefuse'),
            more: t('cookieMore'),
          }}
          policyHref="/cookies"
          onAccept={consent.accept}
          onRefuse={consent.refuse}
        />
      )}
      <AppHeader
        menu={menu}
        current={path}
        labels={{
          disclaimer: t('utility'),
          brand: t('brand'),
          tagline: t('tagline'),
          home: t('navHome'),
          menu: t('menu'),
          login: t('navLogin'),
          search: t('search'),
          searchPlaceholder: t('searchPlaceholder'),
          searchEmpty: t('searchEmpty'),
          logout: t('logout'),
        }}
        user={auth.user && { email: auth.user.email, role: ROLE_LABELS[auth.user.role] }}
        onLogout={auth.logout}
        languageSwitch={<LanguageSwitch lang={lang} onChange={onLangChange} />}
      />
      <div id="contenu" ref={contentRef} tabIndex={-1} className="ds-content">
        {loading && (
          <div className="gov-loading">
            <Spinner label="Chargement de la page…" />
          </div>
        )}
        {auth.expired && path !== '/inscription' && (
          <div className="gov-container" style={{ marginTop: 'var(--space-4)' }}>
            <Alert tone="warning">
              {t('sessionExpired')} <Link to="/connexion">{t('navLogin')}</Link>
            </Alert>
          </div>
        )}
        <Outlet />
      </div>
      <AppFooter about={t('footerAbout')} columns={columns} note={t('footerNote')} />
      <AccessibilityMenu
        labels={{
          title: t('a11yTitle'),
          open: t('a11yOpen'),
          textSize: t('a11yTextSize'),
          contrast: t('a11yContrast'),
          reset: t('a11yReset'),
          help: t('help'),
        }}
        helpHref="/aide"
        size={a11y.size}
        contrast={a11y.contrast}
        onSizeChange={a11y.setSize}
        onContrastChange={a11y.setContrast}
        onReset={a11y.reset}
      />
    </>
  )
}

function App() {
  const [lang, setLang] = useState<Lang>('fr')

  // L'arabe s'écrit de droite à gauche : on met à jour la langue et le sens de lecture du document.
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  const value = useMemo(() => ({ lang, setLang }), [lang])

  return (
    <ConsentProvider>
      <AuthProvider>
        <LangContext.Provider value={value}>
          <Shell lang={lang} onLangChange={setLang} />
          <ScrollRestoration />
        </LangContext.Provider>
      </AuthProvider>
    </ConsentProvider>
  )
}

export default App
