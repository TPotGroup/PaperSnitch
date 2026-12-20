import { getImportStatus, requestId } from '@papersnitch/contracts'
import { z } from 'zod'
import { storedList } from './stored-list.ts'

const key = 'papersnitch:following'
const followed = z.array(
  z.discriminatedUnion('kind', [
    z.object({
      kind: z.literal('import'),
      id: getImportStatus.params.shape.jobId,
    }),
    z.object({
      kind: z.literal('question'),
      id: requestId,
      seen: z.uuid().nullable(),
    }),
  ]),
)
type Entry = z.infer<typeof followed>[number]
const { useList: useTracking, change } = storedList(key, followed)
export { useTracking }

function update(id: string, item?: Entry) {
  void change((items) => {
    const others = items.filter((entry) => entry.id !== id)
    return item ? [item, ...others] : others
  })
}

export function followImport(id: string) {
  update(id, { kind: 'import', id })
}

export function followRequest(id: string) {
  update(id, { kind: 'question', id, seen: null })
}

export async function markRequestRead(id: string, seen: string) {
  await change((items) =>
    items.map((item) =>
      item.kind === 'question' && item.id === id ? { ...item, seen } : item,
    ),
  )
}

export function unfollow(id: string) {
  update(id)
}
