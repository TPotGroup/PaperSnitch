import type { Meta, StoryObj } from '@storybook/react-vite'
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
