const elements = { button: 'Button', a: 'Link', svg: 'Icon' }
const text = /^(p|h[1-6]|blockquote|cite|code|mark|sub|sup|del|strong|em|b)$/

export default {
  create(context) {
    return {
      JSXOpeningElement({ name }) {
        if (name.type !== 'JSXIdentifier') return
        const atom = text.test(name.name)
          ? 'Text'
          : Object.hasOwn(elements, name.name) && elements[name.name]
        if (
          !atom ||
          context.filename.endsWith(
            '/ui/atoms/' + atom.toLowerCase() + '/index.tsx',
          )
        )
          return
        context.report({
          node: name,
          message:
            'Use ' + atom + ' from ui/atoms instead of <' + name.name + '>.',
        })
      },
    }
  },
}
