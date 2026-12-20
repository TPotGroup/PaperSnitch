import { listQuestions } from '@papersnitch/contracts'
import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { fetchQuestions } from '../api/questions/list-questions.ts'
import { result } from '../result.ts'
import { Questions } from '../ui/templates/questions/index.tsx'

const fields = listQuestions.query.shape
export const Route = createFileRoute('/questions')({
  ssr: false,
  head: () => ({ meta: [{ title: 'Research questions · PaperSnitch' }] }),
  validateSearch: (raw) => ({
    q: fields.q.safeParse(raw.q).data,
    status: fields.status.safeParse(raw.status).data,
    cursor: fields.cursor.safeParse(raw.cursor).data,
  }),
  component: QuestionPage,
})
function QuestionPage() {
  const filters = Route.useSearch()
  const navigate = Route.useNavigate()
  const list = useQuery({
    queryKey: ['questions', filters],
    queryFn: ({ signal }) => fetchQuestions(filters, signal),
    refetchInterval: 30000,
  })
  return (
    <Questions
      {...filters}
      result={result(list)}
      onFilter={(q, status, cursor) => {
        void navigate({
          search: {
            q: q || undefined,
            status: fields.status.safeParse(status).data,
            cursor,
          },
        })
      }}
    />
  )
}
