import type { Meta, StoryObj } from '@storybook/react-vite'
import { first } from '../../../mocks/papers.ts'
import { paperPreview } from '../../previews/paper.preview.tsx'
import { AbstractBox } from './index.tsx'

const meta = {
  component: AbstractBox,
  decorators: [paperPreview],
  args: { abstract: first.abstract },
} satisfies Meta<typeof AbstractBox>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Missing: Story = { args: { abstract: null } }
