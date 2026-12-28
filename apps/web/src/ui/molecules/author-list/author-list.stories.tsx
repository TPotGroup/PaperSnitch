import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { first, second } from '../../../mocks/papers.ts'
import { paperPreview } from '../../previews/paper.preview.tsx'
import { AuthorList } from './index.tsx'

const meta = {
  component: AuthorList,
  decorators: [paperPreview],
  args: { authors: first.authors },
} satisfies Meta<typeof AuthorList>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Single: Story = { args: { authors: second.authors } }
export const Missing: Story = { args: { authors: [] } }
export const WithProfile: Story = {
  args: {
    authors: ['Dina North', 'María Serrano'],
    authorOrcids: ['0000-0002-4011-3590', null],
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Dina North on ORCID' }),
    ).toHaveAttribute('href', 'https://orcid.org/0000-0002-4011-3590')
    const link = canvas.getByRole('link', {
      name: 'Search PubMed for María Serrano',
    })
    await expect(link).toHaveAttribute(
      'href',
      'https://pubmed.ncbi.nlm.nih.gov/?term=' +
        encodeURIComponent('"María Serrano"[Full Author Name]'),
    )
  },
}
