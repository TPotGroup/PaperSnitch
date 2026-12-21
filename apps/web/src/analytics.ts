const productionOrigin = 'https://papersnitch.capy.gg'
const measurementId = 'G-26PCSEQY8T'
const preferenceKey = 'papersnitch-analytics'
const preferenceEvent = 'papersnitch-analytics-change'
const disableKey = 'ga-disable-G-26PCSEQY8T'
const publicSections = new Set([
  '',
  'claims',
  'investigations',
  'library',
  'papers',
  'questions',
  'requests',
])

declare global {
  interface Window {
    dataLayer?: IArguments[]
    'ga-disable-G-26PCSEQY8T'?: boolean
  }
}

let fallback: boolean | undefined
let tagStarted = false
let lastPath: string | undefined

function readPreference() {
  if (fallback !== undefined) return fallback
  try {
    const choice = localStorage.getItem(preferenceKey)
    return choice === 'on' ? true : choice === 'off' ? false : null
  } catch {
    return null
  }
}

export function getAnalyticsPreference() {
  return window.location.origin === productionOrigin
    ? readPreference()
    : undefined
}

export function subscribeAnalytics(listener: () => void) {
  function sync(event: StorageEvent) {
    if (event.key !== preferenceKey && event.key !== null) return
    if (event.storageArea !== localStorage) return
    fallback = undefined
    window[disableKey] = readPreference() !== true
    lastPath = undefined
    listener()
  }
  window.addEventListener('storage', sync)
  window.addEventListener(preferenceEvent, listener)
  return () => {
    window.removeEventListener('storage', sync)
    window.removeEventListener(preferenceEvent, listener)
  }
}

const gtag: (...command: unknown[]) => void = function () {
  window.dataLayer ??= []
  // eslint-disable-next-line prefer-rest-params -- The Google tag API uses arguments objects in its command queue.
  window.dataLayer.push(arguments)
}

export function setAnalyticsPreference(enabled: boolean) {
  fallback = undefined
  try {
    localStorage.setItem(preferenceKey, enabled ? 'on' : 'off')
  } catch {
    fallback = enabled
  }
  window[disableKey] = !enabled
  lastPath = undefined
  if (enabled) recordPageView()
  window.dispatchEvent(new Event(preferenceEvent))
}

export function recordPageView() {
  if (!getAnalyticsPreference()) return
  const { pathname } = window.location
  const section = pathname.split('/')[1] ?? ''
  if (!publicSections.has(section)) {
    lastPath = undefined
    return
  }
  if (pathname === lastPath) return

  if (!tagStarted) {
    tagStarted = true
    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    })
    gtag('js', new Date())
    gtag('config', measurementId, {
      send_page_view: false,
      page_location: productionOrigin + '/',
      page_title: 'PaperSnitch',
      page_referrer: '',
      ignore_referrer: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_domain: 'none',
      cookie_expires: 60 * 60 * 24 * 90,
    })
    const script = document.createElement('script')
    script.async = true
    script.referrerPolicy = 'no-referrer'
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId
    document.head.append(script)
  }
  lastPath = pathname
  gtag('event', 'page_view', {
    page_location: productionOrigin + '/' + section,
    page_title: section || 'Home',
    page_referrer: '',
  })
}
