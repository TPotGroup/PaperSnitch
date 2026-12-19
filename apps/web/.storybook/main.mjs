export default {
  framework: '@storybook/react-vite',
  stories: [
    ...['Atoms', 'Molecules', 'Organisms', 'Templates', 'Brand'].map(
      (titlePrefix) => ({
        directory: '../src/ui/' + titlePrefix.toLowerCase(),
        files: '**/*.stories.tsx',
        titlePrefix,
      }),
    ),
    '../src/ui/**/*.mdx',
  ],
  addons: [
    '@storybook/addon-docs',
    '@storybook/addon-a11y',
    '@storybook/addon-vitest',
  ],
  features: { componentsManifest: true },
}
