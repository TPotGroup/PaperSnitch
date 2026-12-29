import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { articles } from '../../../articles.ts'
import { ArticlePage } from './index.tsx'

function article(slug: string) {
  const match = articles.find((item) => item.slug === slug)
  if (!match) throw Error('Missing article ' + slug)
  return match
}
const meta = {
  component: ArticlePage,
  args: { article: article('hydroxyethyl-starch') },
} satisfies Meta<typeof ArticlePage>
export default meta
type Story = StoryObj<typeof meta>
export const WithComparison: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'calculated the result again' }),
    ).toHaveAttribute('href', 'https://doi.org/10.1001/jama.2013.430')
    await expect(canvas.getByText('2% to 17%')).toBeVisible()
  },
}
export const TextOnly: Story = {
  args: { article: article('masliah-retractions') },
}
export const WithImages: Story = {
  args: { article: article('liver-cancer-images') },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByAltText(/purple|bands/)).toHaveLength(6)
    await expect(
      canvas.getByRole('link', { name: /LINC01138 drives malignancies/ }),
    ).toHaveAttribute('href', '/paper-records/liver-cancer-linc01138')
  },
}
export const WithShare: Story = {
  args: { article: article('brain-haemorrhage-studies') },
}
export const Guide: Story = {
  args: { article: article('how-to-check-a-paper') },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Ask an agent to help' }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('heading', {
        name: 'How specialist projects find image reuse',
      }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'Audit Science methodology' }),
    ).toHaveAttribute('href', 'https://audit.science/methodology')
    await expect(
      canvas.getByRole('link', { name: 'Strange Models image comparison' }),
    ).toHaveAttribute('href', 'https://strangemodels.com/cancer/')
    await expect(canvas.queryByText(/uncovered this case/)).toBeNull()
    await expect(
      canvas.queryByRole('link', { name: 'All articles' }),
    ).not.toBeInTheDocument()
  },
}
export const Night: Story = { globals: { theme: 'FolioDark' } }
