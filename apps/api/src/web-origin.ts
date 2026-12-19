export function validatedWebOrigin(
  value: string | undefined,
  production: boolean,
) {
  if (!value && !production) return undefined
  const origin = value && URL.canParse(value) ? new URL(value) : null
  if (
    origin &&
    (value === origin.origin || value === origin.origin + '/') &&
    (origin.protocol === 'https:' ||
      (!production &&
        origin.protocol === 'http:' &&
        ['127.0.0.1', '[::1]', 'localhost'].includes(origin.hostname)))
  )
    return origin.origin
  throw Error(
    'Set WEB_ORIGIN to the public HTTPS origin without a path or credentials.',
  )
}
