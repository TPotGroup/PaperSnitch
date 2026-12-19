import { createElement } from 'react'
import '../src/styles/theme.css'
import './preview.css'

export default {
  globalTypes: {
    theme: {
      description: 'PaperSnitch theme',
      toolbar: {
        icon: 'paintbrush',
        items: ['Folio', { value: 'FolioDark', title: 'Folio Dark' }],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'Folio' },
  decorators: [
    (Story, { globals }) =>
      createElement(
        'div',
        { 'data-theme': globals.theme },
        createElement(Story),
      ),
  ],
  tags: ['autodocs'],
  parameters: {
    backgrounds: { disable: true },
    options: {
      storySort: {
        order: [
          'Atoms',
          ['Overview', 'Text', 'Link', 'Button', 'Icon'],
          'Molecules',
          'Organisms',
          'Templates',
        ],
      },
    },
    a11y: { test: 'error' },
  },
}
