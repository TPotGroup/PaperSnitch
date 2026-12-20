type Review = {
  id: string
  checks: { url: string; previous?: unknown[] | undefined }[]
}

// Keep existing stamps until a check gains follow-up history.
export function citationStamp(links: { id: string }[], reviews: Review[]) {
  const pattern = [
    ...links.map((link) => link.id),
    ...reviews.map((r) => r.id),
    ...reviews.flatMap((r) =>
      r.checks.flatMap((check) =>
        check.previous?.length
          ? [JSON.stringify([r.id, check.url, check.previous.length])]
          : [],
      ),
    ),
  ].sort()
  return JSON.stringify(pattern)
}
