import type { Meta, StoryObj } from '@storybook/react-vite'
import { examples } from '../../previews/text.preview.tsx'
import { Text, textVariants, type TextVariant } from './index.tsx'

export default {
  component: Text,
  argTypes: { variant: { control: 'select', options: textVariants } },
} satisfies Meta<typeof Text>

function sample(variant: TextVariant): StoryObj<typeof Text> {
  return { args: { variant, children: examples[variant] } }
}
export const Title = sample('title')
export const Heading = sample('heading')
export const Subheading = sample('subheading')
export const Body = sample('body')
export const Reading: StoryObj<typeof Text> = {
  ...sample('reading'),
  parameters: {
    docs: {
      description: {
        story:
          'Use Reading for abstracts and other passages that span several lines.',
      },
    },
  },
}
export const Label = sample('label')
export const Caption = sample('caption')
export const Quote = sample('quote')
export const Citation = sample('citation')
export const Code = sample('code')
export const Strong = sample('strong')
export const Emphasis = sample('emphasis')
export const Highlight = sample('highlight')
export const Deleted = sample('deleted')
export const Subscript = sample('subscript')
export const Superscript = sample('superscript')
