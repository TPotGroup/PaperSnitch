import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { first } from '../../../mocks/papers.ts'
import { TextSample } from '../../previews/text.preview.tsx'
import { Button, buttonVariants } from '../button/index.tsx'
import { CodeBlock } from '../code-block/index.tsx'
import { Icon, iconNames, iconSizes } from '../icon/index.tsx'
import { Link } from '../link/index.tsx'
import { Select } from '../select/index.tsx'
import { Text, textVariants } from '../text/index.tsx'
import css from './overview.module.css'

function Overview() {
  return (
    <main className={css.index} id="atoms">
      <Text variant="title">Atom index</Text>
      <nav className={css.row}>
        {['Text', 'Links', 'Buttons', 'Select', 'Icons'].map((name) => (
          <Link key={name} href={'#' + name}>
            {name}
          </Link>
        ))}
      </nav>
      <Text variant="heading" id="Text">
        Text
      </Text>
      {textVariants.map((variant) => (
        <div className={css.entry} key={variant}>
          <Text variant="caption">
            {variant === 'reading'
              ? 'Reading for abstracts'
              : variant === 'code'
                ? 'Inline code'
                : variant}
          </Text>
          <div>
            <TextSample variant={variant} />
          </div>
        </div>
      ))}
      <div className={css.entry}>
        <CodeBlock
          id="completion-rate"
          language="javascript"
          source={
            'const completed = 94\nconst total = 100\nconsole.log(completed / total)'
          }
        />
      </div>
      <Text variant="heading" id="Links">
        Links
      </Text>
      <div className={css.entry}>
        <Text variant="caption">Current page</Text>
        <Link aria-current="page" href="#atoms">
          Atom index
        </Link>
      </div>
      <div className={css.entry}>
        <Text variant="caption">Internal</Text>
        <Text>
          See the <Link href="#Icons">icon catalogue</Link>.
        </Text>
      </div>
      <div className={css.entry}>
        <Text variant="caption">External</Text>
        <Link href={first.licenceUrl}>CC BY 4.0</Link>
      </div>
      <div className={css.entry}>
        <Text variant="caption">New tab</Text>
        <Link newTab href={first.licenceUrl}>
          {first.licenceUrl}
        </Link>
      </div>
      <Text variant="heading" id="Buttons">
        Buttons
      </Text>
      {buttonVariants.map((variant) => (
        <div className={css.entry} key={variant}>
          <Text variant="caption">{variant}</Text>
          <div className={css.row}>
            {[false, true].map((disabled) => (
              <div className={css.row} key={String(disabled)}>
                <Button variant={variant} disabled={disabled}>
                  Search library
                </Button>
                <Button
                  variant={variant}
                  disabled={disabled}
                  iconOnly
                  aria-label="Search library"
                >
                  <Icon name="search" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      ))}
      <Text variant="heading" id="Select">
        Select
      </Text>
      <div className={css.row}>
        <Select label="Version">
          <option>Revised paper</option>
          <option>First release</option>
        </Select>
        <Select label="Page" disabled>
          <option>No PDF</option>
        </Select>
      </div>
      <Text variant="heading" id="Icons">
        Icons
      </Text>
      <div className={css.entry}>
        <Text variant="caption">With accessible label</Text>
        <Icon name="warning" label="Warning" />
      </div>
      <Text variant="caption">Small, medium and large</Text>
      <div className={css.icons}>
        {iconNames.map((name) => (
          <div key={name}>
            <div className={css.row}>
              {iconSizes.map((size) => (
                <Icon key={size} name={name} size={size} />
              ))}
            </div>
            <Text variant="caption">{name}</Text>
          </div>
        ))}
      </div>
      <Link href="#atoms">Back to top</Link>
    </main>
  )
}
export default {
  component: Overview,
  parameters: { layout: 'fullscreen', controls: { disable: true } },
} satisfies Meta<typeof Overview>
export const Index: StoryObj<typeof Overview> = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getAllByRole('button', { name: 'Search library' }),
    ).toHaveLength(buttonVariants.length * 4)
    await expect(canvas.getByText('Back to top')).toHaveAttribute(
      'href',
      '#atoms',
    )
  },
}
