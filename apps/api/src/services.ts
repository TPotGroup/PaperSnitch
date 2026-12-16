import type {
  getImportStatus,
  getPaper,
  getThread,
  listPapers,
  listQuestions,
  listTags,
  PaperProposal,
} from '@papersnitch/contracts'
import { importOne, NotFoundError, type SubmitImport } from '@papersnitch/core'
import type { Actor, Authenticate } from './middleware/authentication.ts'

type Output<S> = S extends { parse: (input: unknown) => infer T } ? T : unknown
type Fields<T> = T extends Record<string, never> ? unknown : T
type Params<C> = C extends { params: infer P } ? Output<P> : unknown
type Query<C> = C extends { query: infer Q } ? Output<Q> : unknown
type Input<C> = C extends { params: unknown }
  ? Params<C> & Fields<Query<C>>
  : Query<C>
type Reader<
  C extends { response: unknown },
  Missing = never,
  Context extends unknown[] = [],
> = (
  input: Input<C>,
  ...context: Context
) => Promise<Output<C['response']> | Missing>

export type Dependencies = {
  authenticate: Authenticate
  submit: SubmitImport
  getImportStatus: Reader<typeof getImportStatus, null, [actorId: string]>
  getPaper: Reader<typeof getPaper, null>
  getThread: Reader<typeof getThread, null>
  listQuestions: Reader<typeof listQuestions>
  listPapers: Reader<typeof listPapers>
  listTags: Reader<typeof listTags>
}

function found<T>(result: T | null) {
  if (result === null) throw new NotFoundError()
  return result
}

export function createServices(deps: Dependencies) {
  return {
    proposePaper: (body: PaperProposal, actor: Actor) =>
      importOne(body, { actorId: actor.id, channel: 'web' }, deps.submit),
    async getImportStatus(input: Input<typeof getImportStatus>, actor: Actor) {
      const result = found(await deps.getImportStatus(input, actor.id))
      if (result.jobId !== input.jobId) throw new Error('Wrong job')
      return result
    },
    async getThread(input: Input<typeof getThread>) {
      const result = found(await deps.getThread(input))
      if (
        result.question.questionId !== input.questionId ||
        result.replies.some((reply) => reply.questionId !== input.questionId)
      )
        throw new Error('Wrong thread')
      return result
    },
    async getPaper(input: Input<typeof getPaper>) {
      const result = found(await deps.getPaper(input))
      if (
        result.paperId !== input.paperId ||
        (input.versionId !== undefined && result.versionId !== input.versionId)
      )
        throw new Error('Wrong paper version')
      const requested = new Set(input.pages)
      if (result.pages.some(({ page }) => !requested.has(page)))
        throw new Error('Unexpected page')
      return result
    },
    async listPapers(input: Input<typeof listPapers>) {
      const result = await deps.listPapers(input)
      if (result.papers.length > input.limit) throw new Error('Too many papers')
      return result
    },
    async listQuestions(input: Input<typeof listQuestions>) {
      const result = await deps.listQuestions(input)
      if (
        result.questions.length > input.limit ||
        result.questions.some((q) => q.paperId !== input.paperId)
      )
        throw new Error('Invalid questions')
      return result
    },
    listTags: deps.listTags,
  }
}
