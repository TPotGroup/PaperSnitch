import { useId, useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import { repository } from '../../repository.ts'
import css from './bridge-contribution.module.css'

const documents = repository + '/blob/main/'
const guides = {
  project: {
    name: 'an independent project',
    docs: documents + 'OPERATIONS.md#add-an-independent-research-source',
    issue:
      'Project name:\nPublic project and methodology URLs:\nFeed or export URL:\nExample finding and paper DOI or PMC ID:\nLicence or permission to index:',
    prompt:
      'Read .agents/skills/papersnitch-add-project/SKILL.md and add [project name].',
  },
  source: {
    name: 'a paper source',
    docs: documents + 'ENGINEERING.md#import-processing',
    issue:
      'Source name:\nPublic API or export URL:\nExample DOI or PMC ID:\nMetadata licence:\nLicence and access rules for PDFs, if supplied:',
    prompt:
      'Read .agents/skills/papersnitch-add-source/SKILL.md and add [source name].',
  },
}

export function BridgeContribution({
  kind,
  copy = (text) => navigator.clipboard.writeText(text),
}: {
  kind: keyof typeof guides
  copy?: (text: string) => Promise<void>
}) {
  const id = useId()
  const [status, setStatus] = useState('')
  const { name, docs, issue, prompt } = guides[kind]
  const draft = new URLSearchParams({ title: 'Add ' + name, body: issue })
  async function copyPrompt() {
    try {
      await copy(prompt)
      setStatus('Prompt copied.')
    } catch {
      setStatus('Select and copy the prompt above.')
    }
  }

  return (
    <section className={css.section} aria-labelledby={id}>
      <Text variant="heading" id={id}>
        Want to add {name}?
      </Text>
      <Text>
        Open a GitHub issue with a public URL and a sample record. To prepare
        the integration, give the prompt to a coding agent in your PaperSnitch
        checkout.
      </Text>
      <Link href={repository + '/issues/new?' + draft.toString()} newTab>
        Open a GitHub issue
      </Link>
      <details>
        <summary>Show bridge prompt</summary>
        <Text className={css.prompt}>{prompt}</Text>
        <div className={css.actions}>
          {status && (
            <Text variant="caption" role="status">
              {status}
            </Text>
          )}
          <Link href={docs}>Read the bridge guide</Link>
          <Button
            variant="secondary"
            onClick={() => {
              void copyPrompt()
            }}
          >
            Copy prompt
          </Button>
        </div>
      </details>
    </section>
  )
}
