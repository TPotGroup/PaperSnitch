import type { Post } from '@papersnitch/contracts'
import katex from 'katex'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { visit } from 'unist-util-visit'
import type { z } from 'zod'

const markdown = unified().use(remarkParse).use(remarkGfm).use(remarkMath)

export function validateLatex(post: Post, ctx: z.RefinementCtx) {
  function check(source: string, path: (string | number)[]) {
    visit(markdown.parse(source), (node) => {
      if (
        node.type !== 'math' &&
        node.type !== 'inlineMath' &&
        !(node.type === 'code' && node.lang === 'math')
      )
        return
      let problem
      try {
        katex.renderToString(node.value, {
          displayMode: node.type !== 'inlineMath',
          maxSize: 10,
          maxExpand: 500,
          trust({ command }) {
            problem = `Unsupported command ${command}`
            return false
          },
        })
      } catch (error) {
        if (!(error instanceof katex.ParseError)) throw error
        problem = error.rawMessage
      }
      if (problem) {
        const start = node.position?.start
        ctx.addIssue({
          code: 'custom',
          path,
          message: `Invalid LaTeX at line ${String(start?.line)}, column ${String(start?.column)}. ${problem}. Fix the formula or quote it as Markdown code.`,
        })
      }
    })
  }
  check(post.body, ['body'])
  post.analyses?.forEach(({ explanation }, index) => {
    check(explanation, ['analyses', index, 'explanation'])
  })
}
