import { sql } from 'drizzle-orm'

// An assertion or a quoted review can be added after a finding. Match all
// historical IDs for the same published words, keeping unquoted ranges apart.
export function claimAliases(claimId?: string) {
  const anchor = claimId
    ? sql`
    join passages anchor on anchor.id=coalesce(
      (select to_passage from relationship_assertions where id=${claimId}),
      ${claimId}::uuid
    ) and (p.id=anchor.id or
      (p.version_id,p.first_page,p.last_page,p.quotation)=
      (anchor.version_id,anchor.first_page,anchor.last_page,anchor.quotation))
  `
    : sql.empty()
  return sql`
    select p.id as passage_id, v.paper_id, p.version_id,
      first_value(coalesce(r.id,p.id)) over same_claim as claim_id,
      first_value(p.id) over same_claim as canonical_passage
    from passages p join paper_versions v on v.id=p.version_id
    ${anchor}
    left join relationship_assertions r on r.to_passage=p.id
    left join passages f on f.id=r.from_passage
    left join paper_versions fv on fv.id=f.version_id
    where fv.paper_id<>v.paper_id or p.review is not null or p.is_claim
    window same_claim as (partition by p.version_id,p.first_page,p.last_page,p.quotation,
      case when p.quotation is null then p.id end order by r.id nulls last,p.id)
  `
}
