import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, waitFor } from 'storybook/test'
import { articles } from '../../../articles.ts'
import { ImageMatch } from './index.tsx'

const [dishes, cells, blots] =
  articles.find((article) => article.matches)?.matches ?? []
if (!dishes || !cells || !blots) throw Error('Missing image matches')

const meta = {
  component: ImageMatch,
  args: cells,
} satisfies Meta<typeof ImageMatch>
export default meta
type Story = StoryObj<typeof meta>
export const Dishes: Story = { args: dishes }
export const Turned: Story = {
  args: dishes,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Turn the dish' }))
    await waitFor(
      async () => {
        await expect(canvas.getByRole('status')).toHaveTextContent(
          'The circles mark matching spots.',
        )
      },
      { timeout: 3000 },
    )
    await expect(
      canvas.getByRole('button', { name: 'Turn it back' }),
    ).toBeVisible()
  },
}
export const Cells: Story = {}
export const Blots: Story = { args: blots }
export const Night: Story = { args: dishes, globals: { theme: 'FolioDark' } }
