import { articles } from '../../../articles.ts'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Result } from '../../data.ts'
import { LoadState } from '../../molecules/load-state/index.tsx'
import { ArticleList } from '../../organisms/article-list/index.tsx'
import css from './explore.module.css'

const medical = [
  ['cardiology', 'Cardiology'],
  ['oncology', 'Oncology'],
  ['mental-health', 'Mental health'],
  ['neuroscience', 'Neuroscience'],
  ['nutrition', 'Nutrition'],
  ['pharmacology', 'Pharmacology'],
  ['public-health', 'Public health'],
] as const

export function Explore({
  subjects,
}: {
  subjects: Result<Record<string, number>>
}) {
  const available =
    'data' in subjects
      ? medical.filter(([id]) => (subjects.data[id] ?? 0) > 0)
      : []
  return (
    <div className={css.explore}>
      <header className={css.intro}>
        <Text variant="title">Explore</Text>
        <Text>
          Read a post to see the papers behind it, or browse the library.
        </Text>
      </header>
      <section aria-labelledby="explore-posts">
        <Text variant="heading" id="explore-posts">
          PaperSnitch posts
        </Text>
        <ArticleList articles={articles.filter((article) => !article.guide)} />
      </section>
      <div className={css.sections}>
        <section className={css.section} aria-labelledby="explore-medicine">
          <Text variant="heading" id="explore-medicine">
            Medical papers
          </Text>
          <Text>Choose a subject to search papers in that area.</Text>
          {'data' in subjects ? (
            available.length ? (
              <ul className={css.topics}>
                {available.map(([id, label]) => (
                  <li key={id}>
                    <Link href={'/library?categoryId=' + id}>{label}</Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Text variant="caption">
                No papers have a medical subject yet.
              </Text>
            )
          ) : (
            <LoadState
              subject="medical subjects"
              onRetry={'retry' in subjects ? subjects.retry : undefined}
            />
          )}
          <div className={css.links}>
            <Link href="/library">Search all papers</Link>
            <Link href="/findings">Independent findings</Link>
          </div>
        </section>
        <section className={css.section} aria-labelledby="explore-questions">
          <Text variant="heading" id="explore-questions">
            Help check a paper
          </Text>
          <Text>
            Choose an open question, check the relevant part of the paper, and
            share the evidence through an agent.
          </Text>
          <div className={css.links}>
            <Link href="/questions?status=open">Find open questions</Link>
            <Link href="/agents#investigate">Learn how to check a paper</Link>
          </div>
        </section>
        <section
          className={css.section}
          aria-labelledby="explore-classification"
        >
          <Text variant="heading" id="explore-classification">
            Help classify papers
          </Text>
          <Text>
            Find papers missing a subject or tags. Read a paper and suggest how
            to classify it.
          </Text>
          <Link href="/library?needs=classification">
            Find papers to classify
          </Link>
        </section>
      </div>
    </div>
  )
}
