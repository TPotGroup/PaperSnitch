import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { Explore } from './index.tsx'

const meta = {
  component: Explore,
  args: { subjects: { data: { neuroscience: 15, nutrition: 6, oncology: 0 } } },
} satisfies Meta<typeof Explore>
export default meta
type Story = StoryObj<typeof meta>

export const Sections: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', {
        name: /Image problems in a liver cancer paper/,
      }),
    ).toHaveAttribute('href', 'https://doi.org/10.1038/s41467-026-76482-8')
    await expect(canvas.getByRole('heading', { name: 'Explore' })).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'Nutrition' }),
    ).toHaveAttribute('href', '/library?categoryId=nutrition')
    await expect(
      canvas.queryByRole('link', { name: 'Oncology' }),
    ).not.toBeInTheDocument()
    await expect(
      canvas.getByRole('link', { name: 'Find open questions' }),
    ).toHaveAttribute('href', '/questions?status=open')
    await expect(
      canvas.getByRole('link', { name: 'Find papers to classify' }),
    ).toHaveAttribute('href', '/library?needs=classification')
  },
}
export const LoadingSubjects: Story = { args: { subjects: { loading: true } } }
export const EmptySubjects: Story = { args: { subjects: { data: {} } } }
export const UnavailableSubjects: Story = {
  args: { subjects: { retry: fn() } },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    if ('retry' in args.subjects)
      await expect(args.subjects.retry).toHaveBeenCalledOnce()
    await expect(
      canvas.getByRole('link', { name: 'Find open questions' }),
    ).toBeVisible()
  },
}
