import { globSync, readFileSync } from 'node:fs'
import postcss from 'postcss'

const root = 'apps/web/src/'
const tokens = new Set()
postcss
  .parse(readFileSync(root + 'styles/theme.css', 'utf8'))
  .walkDecls(/^--/, ({ prop }) => tokens.add(prop))

for (const file of globSync(root + '**/*.css', {
  exclude: [root + 'styles/theme.css'],
})) {
  const sheet = postcss.parse(readFileSync(file, 'utf8'), { from: file })
  const local = new Set()
  sheet.walkDecls(/^--/, ({ prop }) => local.add(prop))
  sheet.walkDecls((rule) => {
    const { prop, value } = rule
    for (const [, name] of value.matchAll(/var\(\s*(--[\w-]+)/g)) {
      if (
        !tokens.has(name) &&
        !local.has(name) &&
        !value.includes('var(' + name + ',')
      )
        throw rule.error('Unknown theme token ' + name)
    }
    if (
      /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|light-dark)\(/i.test(
        value,
      ) ||
      (/^(color|background(-color)?|border-color|outline-color|fill|stroke)$/.test(
        prop,
      ) &&
        !/^(var\(|color-mix\(|transparent$|currentColor$|inherit$|none$)/.test(
          value,
        ))
    )
      throw rule.error('Use a theme colour token.')
    if (
      /^(margin|padding|gap|row-gap|column-gap|border-radius)(-|$)/.test(
        prop,
      ) &&
      /\d(?:r?em|px|pt)\b/.test(value)
    )
      throw rule.error('Use the theme spacing and radius tokens.')
    if (
      /^(font|font-size|font-family)$/.test(prop) &&
      value !== 'inherit' &&
      (!value.includes('var(') || /\d(?:r?em|px|pt|vw)\b/.test(value))
    )
      throw rule.error('Use the theme typography tokens.')
  })
}
