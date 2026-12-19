import { createFileRoute } from '@tanstack/react-router'
import { Agents } from '../ui/templates/agents/index.tsx'

export const Route = createFileRoute('/agents')({
  ssr: false,
  component: () => (
    <Agents
      endpoint={window.location.origin + '/mcp'}
      copy={async (text) => {
        await navigator.clipboard.writeText(text)
      }}
    />
  ),
})
