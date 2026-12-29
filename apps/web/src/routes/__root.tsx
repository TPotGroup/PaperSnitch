import { useQuery } from '@tanstack/react-query'
import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
  useRouterState,
} from '@tanstack/react-router'
import { useSyncExternalStore, type ReactNode } from 'react'
import {
  getAnalyticsPreference,
  setAnalyticsPreference,
  subscribeAnalytics,
} from '../analytics.ts'
import { fetchAccount } from '../api/accounts/get-account.ts'
import '../styles/theme.css'
import styles from '../styles/shell.module.css'
import { Link } from '../ui/atoms/link/index.tsx'
import { Text } from '../ui/atoms/text/index.tsx'
import { AnalyticsPreference } from '../ui/molecules/analytics-preference/index.tsx'
import { Footer } from '../ui/organisms/footer/index.tsx'
import { Navigation } from '../ui/organisms/navigation/index.tsx'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'PaperSnitch · Research library' },
      {
        name: 'google-site-verification',
        content: 'D9GpwuAzk9ALmnv5JWZMkqiTf4NvPrakTyebhE3NOPE',
      },
    ],
  }),
  shellComponent: Document,
  component: Application,
  notFoundComponent: () => <Missing title="Page not found" />,
  errorComponent: () => <Missing title="Could not open this page" />,
})

function Document({ children }: { children: ReactNode }) {
  return (
    <html className={styles.document} lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script>{`try{document.documentElement.dataset.theme=localStorage.getItem('theme')==='FolioDark'?'FolioDark':'Folio'}catch{}`}</script>
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}
function Missing({ title }: { title: string }) {
  return (
    <div className={styles.main}>
      <Text variant="heading" as="h1">
        {title}
      </Text>
      <Text>
        Check the address or <Link href="/library">return to the library</Link>.
      </Text>
    </div>
  )
}
function subscribe(listener: () => void) {
  window.addEventListener('themechange', listener)
  return () => {
    window.removeEventListener('themechange', listener)
  }
}
function subscribeConnection(listener: () => void) {
  window.addEventListener('online', listener)
  window.addEventListener('offline', listener)
  return () => {
    window.removeEventListener('online', listener)
    window.removeEventListener('offline', listener)
  }
}
function Application() {
  const operator = useQuery({
    queryKey: ['operator-account'],
    queryFn: ({ signal }) => fetchAccount(signal),
    enabled: typeof window !== 'undefined',
  })
  const online = useSyncExternalStore(
    subscribeConnection,
    () => navigator.onLine,
    () => true,
  )
  const path = useRouterState({ select: (state) => state.location.pathname })
  const dark = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.theme === 'FolioDark',
    () => false,
  )
  const analytics = useSyncExternalStore(
    subscribeAnalytics,
    getAnalyticsPreference,
    () => undefined,
  )
  function toggle() {
    const theme = dark ? 'Folio' : 'FolioDark'
    document.documentElement.dataset.theme = theme
    window.dispatchEvent(new Event('themechange'))
    try {
      localStorage.setItem('theme', theme)
    } catch {
      return
    }
  }
  return (
    <>
      <Link className={styles.skip} href="#content">
        Skip to content
      </Link>
      <Navigation
        path={path}
        dark={dark}
        online={online}
        onTheme={toggle}
        account={
          operator.data?.account ? (
            <Link href="/agents#account">Account</Link>
          ) : undefined
        }
      />
      {analytics === null && (
        <AnalyticsPreference
          enabled={analytics}
          onChange={(enabled) => {
            setAnalyticsPreference(enabled)
            document.getElementById('content')?.focus({ preventScroll: true })
          }}
        />
      )}
      <main id="content" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
      {typeof analytics === 'boolean' && (
        <div className={styles.main}>
          <AnalyticsPreference
            enabled={analytics}
            onChange={setAnalyticsPreference}
          />
        </div>
      )}
      <Footer />
    </>
  )
}
