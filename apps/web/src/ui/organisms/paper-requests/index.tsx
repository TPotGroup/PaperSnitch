import { question, type ResearchRequest } from '@papersnitch/contracts'
import { useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import { Feedback } from '../../molecules/feedback/index.tsx'
import { RequestQuestion } from '../../molecules/request-question/index.tsx'
import {
  OpenRequests,
  type OpenRequestsProps,
} from '../open-requests/index.tsx'
import css from './paper-requests.module.css'

type Passage = NonNullable<ResearchRequest['passage']>
export type PaperRequestsProps = {
  title: string
  passage: Passage
  open: OpenRequestsProps
  submission: 'pending' | 'failed' | 'idle'
  onAsk: (question: string, passage: Passage) => void
  onSelection: (range: Passage['excerpt']) => void
}
export function PaperRequests({
  title,
  passage,
  open,
  submission,
  onAsk,
}: PaperRequestsProps) {
  const [value, setValue] = useState('')
  const pending = submission === 'pending'
  const { versionId, page, quotation } = passage
  const parsed = question.safeParse(value)
  return (
    <div className={css.layout}>
      <form
        className={css.panel}
        id="ask"
        tabIndex={-1}
        onSubmit={(event) => {
          event.preventDefault()
          if (parsed.success && !pending) onAsk(parsed.data, passage)
        }}
      >
        <Text variant="heading">
          Ask about this {quotation ? 'passage' : 'page'}
        </Text>
        {!quotation && (
          <Text variant="caption">
            Select words in the page text to include a quotation.
          </Text>
        )}
        <RequestQuestion
          value={value}
          onChange={setValue}
          pending={pending}
          source={[title, 'Page ' + String(page), 'Version ' + versionId].join(
            ' · ',
          )}
          quotation={quotation}
        />
        <Button type="submit" disabled={!parsed.success || pending}>
          {pending ? 'Submitting…' : 'Request a check'}
        </Button>
        {submission === 'failed' && (
          <Feedback
            state="error"
            messages={{
              error:
                'Could not confirm your request. Check the page and try again.',
            }}
          />
        )}
      </form>
      <OpenRequests {...open} forPaper />
    </div>
  )
}
