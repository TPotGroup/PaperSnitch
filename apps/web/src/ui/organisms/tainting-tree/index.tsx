import type { getTaintingTree } from '@papersnitch/contracts'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Result } from '../../data.ts'
import { LoadState } from '../../molecules/load-state/index.tsx'
import css from './tainting-tree.module.css'

type Tree = ReturnType<typeof getTaintingTree.response.parse>
const labels = {
  tainted: 'Recorded taint',
  dependency: 'Recorded dependency',
  comparison: 'Investigated link',
  citation: 'Citation only',
}

export function TaintingTree({
  title,
  paperId,
  result,
}: {
  title: string
  paperId?: string
  result: Result<Tree>
}) {
  const tree = 'data' in result ? result.data : undefined
  const tainted = tree?.sources.some((paper) => paper.kind === 'tainted')

  function branch(papers: Tree['sources'], outgoing: boolean) {
    const more = outgoing ? tree?.moreSources : tree?.moreCiting
    return (
      <div className={css.branch}>
        <Text as="h3" variant="label">
          {outgoing ? 'Source papers' : 'Later papers'}
        </Text>
        {papers.length ? (
          <ul className={css.nodes}>
            {papers.map((paper) => {
              const investigation = paper.investigation
              const thread =
                investigation &&
                '/papers/' +
                  investigation.paperId +
                  '?discussion=' +
                  investigation.discussionId +
                  (investigation.replyId
                    ? '&reply=' +
                      investigation.replyId +
                      '#' +
                      investigation.replyId
                    : '#research')
              return (
                <li key={paper.paperId}>
                  <Text
                    variant="caption"
                    as="p"
                    className={paper.kind === 'tainted' ? css.flag : undefined}
                  >
                    {paper.kind === 'tainted' && outgoing
                      ? 'Tainted by'
                      : labels[paper.kind]}
                    {paper.notice && ' · Retracted'}
                  </Text>
                  <Text variant="strong" as="p">
                    {paperId ? (
                      <Link
                        href={'/papers/' + paper.paperId + '#tainting-tree'}
                      >
                        {paper.title}
                      </Link>
                    ) : (
                      paper.title
                    )}
                  </Text>
                  {(paper.note || paper.notice || thread) && (
                    <details>
                      <summary>Evidence for {paper.title}</summary>
                      {paper.note && <Text>{paper.note}</Text>}
                      {thread && (
                        <Text>
                          <Link href={thread}>Open investigation</Link>
                        </Text>
                      )}
                      {paper.notice && (
                        <Text>
                          <Link href={paper.notice}>
                            Read retraction notice
                          </Link>
                        </Text>
                      )}
                    </details>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          <Text variant="caption" as="p">
            No recorded {outgoing ? 'source' : 'later'} papers.
          </Text>
        )}
        {more && paperId && (
          <Link
            href={
              '/papers/' +
              paperId +
              '?links=' +
              (outgoing ? 'outgoing' : 'incoming') +
              '#research'
            }
          >
            View all {outgoing ? 'references' : 'citing papers'}
          </Link>
        )}
      </div>
    )
  }

  return (
    <section
      id="tainting-tree"
      tabIndex={-1}
      className={css.canvas}
      aria-labelledby="tainting-title"
    >
      <header>
        <Text variant="heading" id="tainting-title">
          Tainting tree
        </Text>
        <Text variant="caption" as="p">
          {paperId
            ? 'Open a linked paper to follow the chain. A citation alone does not show that a claim was reused.'
            : 'Example. See how a retracted result can pass to a later paper.'}
        </Text>
      </header>
      {tree ? (
        <div className={css.graph}>
          {branch(tree.sources, true)}
          <div className={css.focus}>
            <Text variant="label" as="p">
              Selected paper
            </Text>
            <Text variant="subheading" as="h3">
              {title}
            </Text>
            {tree.notice && (
              <Text className={css.flag}>
                Retracted · <Link href={tree.notice}>Read the notice</Link>
              </Text>
            )}
            {tainted && <Text className={css.flag}>Has recorded taint</Text>}
            {paperId && (
              <Text>
                <Link href="#research">Discussions and research links</Link>
              </Text>
            )}
          </div>
          {branch(tree.citing, false)}
        </div>
      ) : (
        <LoadState
          subject="the tainting tree"
          onRetry={'retry' in result ? result.retry : undefined}
        />
      )}
    </section>
  )
}
