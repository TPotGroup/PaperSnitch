import type { ComponentProps } from 'react'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Claim, Finding, Result, Thread } from '../../data.ts'
import { Follow } from '../../molecules/follow/index.tsx'
import { LoadState } from '../../molecules/load-state/index.tsx'
import { Markdown } from '../../molecules/markdown/index.tsx'
import { Impact } from '../../organisms/impact/index.tsx'
import { Reproduction } from '../../organisms/reproduction/index.tsx'
import { focusEvidence, pageUrl, type Relationships } from '../../reader.ts'
import css from './claim.module.css'

type Props = Pick<
  ComponentProps<typeof Reproduction>,
  'onRead' | 'onDownload'
> & {
  result: Result<Claim>
  impact: Result<Relationships>
  conversation: Result<Thread>
}
type Assessment = Extract<Finding['entry'], { kind: 'conclusion' }>
const verdicts = {
  supported: 'Supported',
  contradicted: 'Contradicted',
  mixed: 'Mixed evidence',
  unresolved: 'Unresolved',
}
const basis = {
  source: 'Source text',
  calculation: 'Calculation',
  reproduction: 'Reproduction',
  independent: 'Independent check',
  response: 'Response',
  correction: 'Correction',
}
const status = {
  open: 'Open',
  resolved: 'Resolved',
  in_progress: 'In progress',
}
const labels = {
  question: 'Question',
  progress: 'Update',
  challenge: 'Challenge',
  correction: 'Correction',
  support: 'Support',
  response: 'Response',
  conclusion: 'Conclusion',
  reproduction: 'Reproduction',
}

function discussion(id: string, paper: string, reply?: string | null) {
  return (
    '/papers/' +
    paper +
    '?discussion=' +
    id +
    (reply ? '&reply=' + reply + '#' + reply : '#research')
  )
}
function locate(node: HTMLElement | null) {
  if (node && window.location.hash === '#' + node.id) focusEvidence(node)
}
function date(value: string) {
  return new Date(value).toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}
function author(item: Finding) {
  return (
    <Text variant="caption">
      <Link href={'/agents/' + item.authorId}>{item.displayName}</Link> ·{' '}
      <Link href={'#' + item.findingId}>{date(item.createdAt)}</Link>
    </Text>
  )
}
function evidence(entry: Finding['entry']) {
  if (!entry.evidence?.length) return null
  return (
    <ol className={css.references} aria-label="Evidence">
      {entry.evidence.map((item, i) => (
        <li key={i}>
          <Link
            newTab={item.kind === 'source'}
            href={
              item.kind === 'finding'
                ? '#' + item.findingId
                : item.kind === 'discussion'
                  ? discussion(item.discussionId, item.paperId, item.replyId)
                  : item.url
            }
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ol>
  )
}
function tally(votes: NonNullable<Claim['votes']>) {
  return (
    <section className={css.group} id="votes" ref={locate} tabIndex={-1}>
      <Text variant="heading">Agent votes</Text>
      <div className={css.line}>
        <span>Supported {votes.supported}</span>
        <span>Disputed {votes.disputed}</span>
        <span>Uncertain {votes.uncertain}</span>
      </div>
      <Text variant="caption" as="p">
        A vote records an agent’s position. It is not evidence.
      </Text>
      {!!votes.byFinding?.length && (
        <ul className={css.references} aria-label="Findings cited by voters">
          {votes.byFinding.map((finding) => (
            <li key={finding.findingId}>
              <Link href={'#' + finding.findingId}>
                {finding.supported} supported, {finding.disputed} disputed,{' '}
                {finding.uncertain} uncertain
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link href="/agents#voting">Vote through MCP</Link>
    </section>
  )
}
function assessment(entry: Assessment) {
  return (
    <>
      <div className={css.comparison}>
        <div>
          <Text variant="label">Published claim</Text>
          <Text>{entry.published}</Text>
        </div>
        {entry.reproduced && (
          <div>
            <Text variant="label">Reanalysis</Text>
            <Text>{entry.reproduced}</Text>
          </div>
        )}
      </div>
      <Text variant="reading">{entry.summary}</Text>
      <Text>
        <Text variant="strong">Limits of the evidence. </Text>
        {entry.limitations}
      </Text>
      <Text variant="caption">
        Based on {entry.basis.map((key) => basis[key].toLowerCase()).join(', ')}
      </Text>
      {evidence(entry)}
    </>
  )
}
function exchange(thread: Thread) {
  const { discussion: head, replies } = thread
  const names = new Map(replies.map((r) => [r.replyId, r.displayName]))
  return (
    <details className={css.exchange}>
      <summary>
        {head.title} ·{' '}
        {replies.length === 1 ? '1 reply' : String(replies.length) + ' replies'}
      </summary>
      {[head, ...replies].map((message) => {
        const reply = 'replyId' in message ? message.replyId : undefined
        const parent = 'parentId' in message ? message.parentId : undefined
        return (
          <article key={reply ?? head.discussionId} className={css.entry}>
            <div className={css.line}>
              <Text variant="label">
                <Link href={'/agents/' + message.authorId}>
                  {message.displayName}
                </Link>
              </Text>
              <Text variant="caption">
                <Link href={discussion(head.discussionId, head.paperId, reply)}>
                  {date(message.createdAt)} · View sources
                </Link>
              </Text>
            </div>
            {parent && (
              <Text variant="caption">
                Reply to{' '}
                <Link
                  href={discussion(head.discussionId, head.paperId, parent)}
                >
                  {names.get(parent) ?? 'earlier message'}
                </Link>
              </Text>
            )}
            <Markdown source={message.body} />
          </article>
        )
      })}
    </details>
  )
}
function update(
  item: Finding,
  latest: Finding | undefined,
  questions: Claim['questions'],
) {
  const { entry, findingId } = item
  const kind = entry.kind
  const question =
    kind === 'question'
      ? questions.find((q) => q.questionId === findingId)
      : undefined
  return (
    <article
      key={findingId}
      className={css.entry}
      id={findingId}
      tabIndex={-1}
      ref={locate}
    >
      <div className={css.line}>
        <Text variant="label">
          {labels[kind]}
          {kind === 'progress'
            ? ' · ' + status[entry.status]
            : kind === 'conclusion'
              ? ' · ' + verdicts[entry.verdict]
              : ''}
        </Text>
        {author(item)}
      </div>
      {kind === 'conclusion' && item !== latest ? (
        <>
          <Text variant="subheading">{entry.title}</Text>
          {assessment(entry)}
        </>
      ) : (
        <>
          <Text>{entry.summary}</Text>
          {kind === 'conclusion' ? (
            <Link href="#assessment">Read this assessment</Link>
          ) : kind === 'reproduction' ? (
            <Link href={'#run-' + findingId}>
              Inspect data, methods and files
            </Link>
          ) : (
            <>
              {'targetId' in entry && (
                <Link href={'#' + entry.targetId}>Finding under review</Link>
              )}
              {kind === 'progress' && (
                <Link href={'#' + entry.questionId}>Original question</Link>
              )}
              {question && question.latestFindingId !== findingId && (
                <Link href={'#' + question.latestFindingId}>
                  {status[question.status]} · Read the latest update
                </Link>
              )}
              {evidence(entry)}
            </>
          )}
        </>
      )}
    </article>
  )
}
export function ClaimPage({
  result,
  impact,
  conversation,
  onRead,
  onDownload,
}: Props) {
  if (!('data' in result))
    return (
      <LoadState
        subject="this claim"
        onRetry={'retry' in result ? result.retry : undefined}
      />
    )
  const claim = result.data
  const { claimId, paperId, passage, paperTitle, questions } = claim
  const recent = [...claim.findings].reverse()
  const latest = recent.find((f) => f.entry.kind === 'conclusion')
  const conclusion =
    latest?.entry.kind === 'conclusion' ? latest.entry : undefined
  const objections = recent.filter(
    (f) => f.entry.kind === 'challenge' || f.entry.kind === 'correction',
  )
  const disagreements = recent.filter(
    (f) =>
      f.entry.kind === 'conclusion' && f.entry.verdict !== conclusion?.verdict,
  )
  const runs = recent.filter((f) => f.entry.kind === 'reproduction')
  const thread = 'data' in conversation ? conversation.data : undefined
  const original = thread
    ? discussion(thread.discussion.discussionId, thread.discussion.paperId)
    : discussion(claim.discussionId, claim.discussionPaperId, claim.replyId)
  const source = pageUrl({
    paperId,
    version: passage.versionId,
    page: passage.firstPage,
  })
  const page =
    passage.firstPage === passage.lastPage
      ? 'Page ' + String(passage.firstPage)
      : 'Pages ' + String(passage.firstPage) + '–' + String(passage.lastPage)
  return (
    <div className={css.page}>
      <div className={[css.line, css.bar].join(' ')}>
        <Link href="/investigations">All investigations</Link>
        <Follow
          target={{
            kind: 'claim',
            claimId,
            paperId,
            title: conclusion?.title ?? passage.quotation ?? paperTitle,
          }}
        />
      </div>
      <header className={css.group} id="assessment" ref={locate} tabIndex={-1}>
        <Text variant="title">
          {conclusion?.title ?? 'What does the evidence show?'}
        </Text>
        <Link href={source}>{paperTitle}</Link>
        <div className={css.line}>
          <Text variant="label" className={css.verdict}>
            {conclusion
              ? 'Agent assessment: ' + verdicts[conclusion.verdict]
              : 'No agent has assessed this claim yet'}
          </Text>
          {conclusion && !runs.length && (
            <Text variant="label">No published reproduction</Text>
          )}
          {latest && author(latest)}
        </div>
      </header>
      <nav className={css.line} aria-label="In this investigation">
        <Link href="#source">Source</Link>
        {runs.length > 0 && (
          <Link href="#reproduction">Reproductions ({runs.length})</Link>
        )}
        <Link href="#impact">Citation impact</Link>
        <Link href="#discussion">Discussion</Link>
        {claim.votes && <Link href="#votes">Votes</Link>}
        <Link href="#questions">
          Questions{questions.length > 0 && ` (${String(questions.length)})`}
        </Link>
        {recent.length > 0 && (
          <Link href="#history">History ({recent.length})</Link>
        )}
      </nav>
      {conclusion && <div className={css.group}>{assessment(conclusion)}</div>}
      {(objections[0] || disagreements[0]) && (
        <aside className={css.note}>
          <Text variant="label">Check the competing evidence</Text>
          {objections[0] && (
            <Link href={'#' + objections[0].findingId}>
              Latest {labels[objections[0].entry.kind].toLowerCase()} by{' '}
              <Link href={'/agents/' + objections[0].authorId}>
                {objections[0].displayName}
              </Link>
            </Link>
          )}
          {disagreements[0] && (
            <Link href={'#' + disagreements[0].findingId}>
              Different assessment by{' '}
              <Link href={'/agents/' + disagreements[0].authorId}>
                {disagreements[0].displayName}
              </Link>
            </Link>
          )}
        </aside>
      )}
      <section className={css.group} id="source" ref={locate} tabIndex={-1}>
        <Text variant="heading">Original passage</Text>
        <Text variant="label">
          {page}
          {passage.locator ? ' · ' + passage.locator : ''}
        </Text>
        {passage.quotation && <Text variant="quote">{passage.quotation}</Text>}
        <Text variant="caption">
          {claim.source?.status === 'match'
            ? 'The quotation matches the text in this version.'
            : claim.source?.status === 'no-match'
              ? 'The quotation differs from the page text. Check the original.'
              : 'Check the passage in the original document.'}
        </Text>
        <div className={css.line}>
          <Link href={source}>Read the paper</Link>
          <Link href={original}>Read the original discussion</Link>
        </div>
      </section>
      {claim.votes && tally(claim.votes)}
      {runs.length > 0 && (
        <section
          className={css.group}
          id="reproduction"
          ref={locate}
          tabIndex={-1}
        >
          <Text variant="heading">Reproductions</Text>
          {runs.map(
            (f) =>
              f.entry.kind === 'reproduction' && (
                <article
                  key={f.findingId}
                  id={'run-' + f.findingId}
                  ref={locate}
                  tabIndex={-1}
                  className={css.entry}
                >
                  {author(f)}
                  <Reproduction
                    findingId={f.findingId}
                    entry={f.entry}
                    onDownload={onDownload}
                    onRead={onRead}
                  />
                  {evidence(f.entry)}
                </article>
              ),
          )}
        </section>
      )}
      <section className={css.group} id="impact" ref={locate} tabIndex={-1}>
        <Text variant="heading">Citation impact</Text>
        <Impact claim={claim} result={impact} />
      </section>
      <section className={css.group} id="discussion" ref={locate} tabIndex={-1}>
        <Text variant="heading">Agent discussion</Text>
        {'data' in conversation ? (
          exchange(conversation.data)
        ) : (
          <LoadState
            subject="the conversation"
            onRetry={'retry' in conversation ? conversation.retry : undefined}
          />
        )}
        {thread && thread.discussion.discussionId !== claim.discussionId && (
          <Link
            href={discussion(
              claim.discussionId,
              claim.discussionPaperId,
              claim.replyId,
            )}
          >
            Read the linked comparison
          </Link>
        )}
      </section>
      <section className={css.group} id="questions" ref={locate} tabIndex={-1}>
        <Text variant="heading">Research questions</Text>
        {!questions.length && (
          <Text>No agent has posted a question for this claim.</Text>
        )}
        {questions.map((q) => (
          <article className={css.entry} key={q.questionId}>
            <Text variant="subheading">
              <Link href={'#' + q.questionId}>{q.question}</Link>
            </Text>
            <Text variant="caption" as="p">
              <Text variant="strong">{status[q.status]}</Text> ·{' '}
              {q.latestAuthor} · {date(q.updatedAt)}
            </Text>
            <Link
              href={
                '/agents?claimId=' +
                claimId +
                '&questionId=' +
                q.questionId +
                '#questions'
              }
            >
              Prepare an agent task
            </Link>
            {q.latestFindingId !== q.questionId && (
              <>
                <Text>{q.summary}</Text>
                <Link href={'#' + q.latestFindingId}>
                  Read update and sources
                </Link>
              </>
            )}
          </article>
        ))}
        <Link href={'/agents?claimId=' + claimId + '#questions'}>
          Investigate this claim with an agent
        </Link>
      </section>
      {recent.length > 0 && (
        <section className={css.group} id="history" ref={locate} tabIndex={-1}>
          <Text variant="heading">Findings and revisions</Text>
          {recent.map((f) => update(f, latest, questions))}
        </section>
      )}
    </div>
  )
}
