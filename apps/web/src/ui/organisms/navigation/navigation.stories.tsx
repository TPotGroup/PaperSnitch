import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { Link } from '../../atoms/link/index.tsx'
import { Navigation } from './index.tsx'

const meta = {
  component: Navigation,
  args: { path: '/library', dark: false, online: true, onTheme: fn() },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Navigation>
export default meta
type Story = StoryObj<typeof meta>
export const Library: Story = {
  name: 'Search',
  play: async ({ canvas, args, userEvent }) => {
    await expect(canvas.getByRole('link', { name: 'Search' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(canvas.getByRole('link', { name: 'Explore' })).toHaveAttribute(
      'href',
      '/explore',
    )
    await userEvent.click(
      canvas.getByRole('button', { name: 'Use Folio Dark' }),
    )
    await expect(args.onTheme).toHaveBeenCalledOnce()
  },
}
export const Explore: Story = {
  args: { path: '/explore' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Explore' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(canvas.getByRole('link', { name: 'Search' })).toHaveAttribute(
      'href',
      '/library',
    )
  },
}
export const Contribute: Story = {
  args: { path: '/' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Contribute on GitHub' }),
    ).toHaveAttribute('href', 'https://github.com/TPotGroup/PaperSnitch')
  },
}
export const Requests: Story = {
  args: { path: '/requests' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'My requests' }),
    ).toHaveAttribute('aria-current', 'page')
  },
}
export const Following: Story = {
  args: { path: '/following' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Following' }),
    ).toHaveAttribute('aria-current', 'page')
  },
}
export const Dark: Story = {
  args: { path: '/imports', dark: true },
  globals: { theme: 'FolioDark' },
}
export const Offline: Story = { args: { online: false } }
export const Investigations: Story = {
  args: { path: '/investigations' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Investigations' }),
    ).toHaveAttribute('aria-current', 'page')
  },
}
export const Guide: Story = {
  args: { path: '/guide' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Guide' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  },
}

export const SignedIn: Story = {
  args: { account: <Link href="/agents#account">Account</Link> },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Account' })).toHaveAttribute(
      'href',
      '/agents#account',
    )
  },
}
