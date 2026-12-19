import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type CSSProperties } from 'react'
import { expect } from 'storybook/test'
import { thread } from '../../../mocks/discussions.ts'
import { first, tags } from '../../../mocks/papers.ts'
import { Icon } from '../../atoms/icon/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import { PaperShelf } from '../../organisms/paper-shelf/index.tsx'
import css from './themes.module.css'

const palette = [
  'ink',
  'accent',
  'accent-secondary',
  'action',
  'panel',
  'surface',
]
type Options = {
  theme?: 'Folio' | 'FolioDark'
  accent?: string
  panel?: string
  radius?: number
  spacing?: number
  stroke?: number
  iconSize?: number
}

function Specimen({
  theme,
  accent,
  panel,
  radius,
  spacing,
  stroke,
  iconSize,
}: Options) {
  const style = {
    '--accent': accent,
    '--panel': panel,
    '--radius': radius === undefined ? undefined : String(radius) + 'px',
    '--space-5': spacing === undefined ? undefined : String(spacing) + 'px',
    '--icon-stroke': stroke,
    '--icon-medium':
      iconSize === undefined ? undefined : String(iconSize) + 'px',
  } as CSSProperties
  const [detail, setDetail] = useState(first.abstract)
  return (
    <section data-theme={theme} style={style} className={css.specimen}>
      <div>
        <Text variant="heading">
          {theme === 'FolioDark' ? 'Folio Dark' : 'Folio'}
        </Text>
        <Text variant="caption">Libertinus Serif · IBM Plex Sans</Text>
      </div>
      <div className={css.palette}>
        {palette.map((token) => (
          <span
            key={token}
            title={'--' + token}
            style={{ background: `var(--${token})` }}
          />
        ))}
      </div>
      <div className={css.icons}>
        {(
          ['paper', 'citation', 'discussion', 'link', 'save', 'share'] as const
        ).map((name) => (
          <Icon key={name} name={name} />
        ))}
      </div>
      <PaperShelf
        searchLabel={
          theme === 'FolioDark'
            ? 'Find in paper in Folio Dark'
            : 'Find in paper in Folio'
        }
        paper={first}
        onClearMatch={() => {
          setDetail(first.abstract)
        }}
        tags={tags.filter((tag) => tag.group === 'topic')}
        onPage={(page) => {
          setDetail(first.pages.find((p) => p.page === page)?.text ?? null)
        }}
        onDiscussion={() => {
          setDetail(thread.discussion.title)
        }}
        onLinks={() => {
          setDetail(first.licenceUrl)
        }}
      />
      <Text className={css.reading} role="status">
        {detail}
      </Text>
    </section>
  )
}

const meta = {
  component: Specimen,
  render: (args, { globals }) => (
    <Specimen
      {...args}
      theme={globals.theme === 'FolioDark' ? 'FolioDark' : 'Folio'}
    />
  ),
  argTypes: {
    theme: { table: { disable: true } },
    accent: { control: 'color' },
    panel: { control: 'color' },
    radius: { control: { type: 'range', min: 0, max: 24, step: 1 } },
    spacing: { control: { type: 'range', min: 16, max: 32, step: 1 } },
    stroke: { control: { type: 'range', min: 1, max: 3, step: 0.1 } },
    iconSize: { control: { type: 'range', min: 16, max: 28, step: 1 } },
  },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Specimen>
export default meta
type Story = StoryObj<typeof meta>
export const Compare: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <main className={css.compare}>
      <Specimen theme="Folio" />
      <Specimen theme="FolioDark" />
    </main>
  ),
}
export const Playground: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Discussion' }))
    await expect(canvas.getByText(thread.discussion.title)).toBeVisible()
    await userEvent.click(
      canvas.getByRole('button', { name: 'Research links' }),
    )
    await expect(canvas.getByText(first.licenceUrl)).toBeVisible()
    await userEvent.type(canvas.getByRole('textbox'), 'recall{Enter}')
    await expect(canvas.getByText(first.abstract ?? '')).toBeVisible()
    await userEvent.click(
      canvas.getByRole('button', { name: 'Clear Find in paper' }),
    )
  },
}
