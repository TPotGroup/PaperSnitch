import type { Decorator } from '@storybook/react-vite'

export const paperPreview: Decorator = (Story) => (
  <div style={{ padding: 'var(--space-4)' }}>
    <Story />
  </div>
)
