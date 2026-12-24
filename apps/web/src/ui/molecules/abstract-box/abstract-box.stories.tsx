import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { first } from '../../../mocks/papers.ts'
import { Link } from '../../atoms/link/index.tsx'
import { paperPreview } from '../../previews/paper.preview.tsx'
import { AbstractBox } from './index.tsx'

const long =
  'We compare overnight retention across twelve studies of adult learners. Each study tested recall before sleep and again the next morning. Participants who slept remembered more word pairs than those who stayed awake, but the size of the difference varied with the length of the delay and the number of people who did not return for the second test.'
const meta = {
  component: AbstractBox,
  decorators: [paperPreview],
  args: { abstract: first.abstract },
} satisfies Meta<typeof AbstractBox>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Missing: Story = { args: { abstract: null } }
export const Preview: Story = {
  args: {
    abstract: long,
    collapsible: true,
    children: <Link href="#page-1">Read from page 1</Link>,
  },
  play: async ({ canvas, userEvent }) => {
    const link = canvas.getByText('Read from page 1')
    await expect(link).not.toBeVisible()
    await userEvent.click(canvas.getByText('Abstract'))
    await expect(link).toBeVisible()
  },
}
