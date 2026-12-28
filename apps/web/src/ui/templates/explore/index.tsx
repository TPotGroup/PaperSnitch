import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Result } from '../../data.ts'
import { LoadState } from '../../molecules/load-state/index.tsx'
import css from './explore.module.css'

const retractions = [
  {
    title: 'Image problems in a liver cancer paper',
    date: 'August 2026',
    article: 'liver-cancer-images',
    notice: '10.1038/s41467-026-76482-8',
  },
  {
    title: 'An Alzheimer’s paper withdrawn after 18 years',
    date: '2024',
    article: 'amyloid-beta-56',
    notice: '10.1038/s41586-024-07691-8',
  },
  {
    title: 'The SCIPIO trial of cardiac stem cells',
    date: '2019',
    article: 'cardiac-stem-cells',
    notice: '10.1016/S0140-6736(11)61590-0',
  },
] as const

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
          Browse the paper catalogue, see what researchers found, or pick a task
          to help.
        </Text>
      </header>
      <div className={css.sections}>
        <section className={css.section} aria-labelledby="explore-retractions">
          <Text variant="heading" id="explore-retractions">
            Documented retractions
          </Text>
          <Text>See why journals withdrew these papers.</Text>
          <ul className={css.retractions}>
            {retractions.map(({ title, date, article, notice }) => (
              <li key={article}>
                <Link href={'/blog/' + article}>{title}</Link>
                <Text variant="caption" className={css.notice}>
                  {date}{' '}
                  <Link
                    href={'https://doi.org/' + notice}
                    aria-label={'Journal notice for ' + title}
                  >
                    Journal notice
                  </Link>
                </Text>
              </li>
            ))}
          </ul>
          <Link href="/findings">See the latest independent findings</Link>
        </section>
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
          <Link href="/library">Search all papers</Link>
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
