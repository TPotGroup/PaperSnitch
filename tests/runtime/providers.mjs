import { bytes, providerFetch } from '../fixtures/providers.mjs'

globalThis.fetch = (url, options) =>
  providerFetch({
    reference: url.searchParams.get('ids'),
    pdf: new globalThis.Response(bytes),
  })(url, options)
