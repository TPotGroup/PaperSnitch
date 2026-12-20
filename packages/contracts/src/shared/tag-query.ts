// Preserve comma-separated queries for simple IDs. Use a JSON array when
// the HTTP parser could split a value or interpret it as JSON.
export function encodeTagIds(ids: string[]) {
  return ids.some(
    (id) => id.includes(',') || id.startsWith('[') || id.startsWith('{'),
  )
    ? JSON.stringify(ids)
    : ids.join(',')
}

export function decodeTags(value: unknown) {
  if (typeof value !== 'string' || !value.startsWith('["')) return value
  try {
    return JSON.parse(value) as unknown
  } catch {
    return value
  }
}
