import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { projectProfiles } from '../../project-profiles.ts'
import { ResearchDirectory } from './index.tsx'

const meta = {
  component: ResearchDirectory,
  args: {
    kind: 'project',
    entries: {
      data: [
        {
          name: 'Audit Science',
          href: '/projects/audit-science',
          ...projectProfiles['audit-science'],
        },
      ],
    },
  },
} satisfies Meta<typeof ResearchDirectory>
export default meta
type Story = StoryObj<typeof meta>

export const IndependentProjects: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Audit Science' }),
    ).toHaveAttribute('href', '/projects/audit-science')
    await expect(
      canvas.getByRole('link', { name: /Audit Science GitHub repository/ }),
    ).toHaveAttribute('href', 'https://github.com/marcusbuffett/science-audit')
  },
}
export const PaperSources: Story = {
  args: {
    kind: 'source',
    entries: {
      data: [
        {
          name: 'PubMed Central',
          href: '/sources/pmc',
          description: 'Search papers indexed from the PubMed Central archive.',
        },
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'PubMed Central' }),
    ).toHaveAttribute('href', '/sources/pmc')
  },
}
export const Empty: Story = { args: { entries: { data: [] } } }
export const Loading: Story = { args: { entries: { loading: true } } }
export const Failure: Story = { args: { entries: { retry: fn() } } }
