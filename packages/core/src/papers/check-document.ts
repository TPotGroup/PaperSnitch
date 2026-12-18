import type { SourceLocation } from './source-record.ts'

export type DocumentHoldReason =
  | 'unclear-version'
  | 'missing-or-unsupported-licence'
  | 'unclear-exclusions'
  | 'missing-attribution'

export function checkDocument(
  location: SourceLocation,
): (SourceLocation & { licence: string }) | DocumentHoldReason {
  if (!location.journalOriginal) return 'unclear-version'
  if (
    !location.licence ||
    !/^https?:\/\/creativecommons\.org\/licenses\/by\/4\.0\/?$/.test(
      location.licence,
    )
  )
    return 'missing-or-unsupported-licence'
  if (!location.includesAllMaterial) return 'unclear-exclusions'
  if (!location.attribution || !location.evidenceUrl)
    return 'missing-attribution'
  return { ...location, licence: location.licence }
}
