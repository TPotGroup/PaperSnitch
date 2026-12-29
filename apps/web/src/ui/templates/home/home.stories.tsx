import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, waitFor } from 'storybook/test'
import { articles } from '../../../articles.ts'
import { Home } from './index.tsx'

const meta = {
  component: Home,
  parameters: { layout: 'fullscreen' },
  args: { articles },
} satisfies Meta<typeof Home>
export default meta
type Story = StoryObj<typeof meta>
export const Welcome: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: /Read the 2013 review/ }),
    ).toHaveAttribute('href', 'https://doi.org/10.1001/jama.2013.430')
    const links = canvas
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))
    await expect(links).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/^\/blog/)]),
    )
  },
}
export const TurnedDish: Story = {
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
  },
}
export const Night: Story = { globals: { theme: 'FolioDark' } }
