import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import {
  getDocument,
  InvalidPDFException,
  PasswordException,
} from 'pdfjs-dist/legacy/build/pdf.mjs'

export async function extractPages(bytes: Uint8Array) {
  const sha256 = createHash('sha256').update(bytes).digest('hex')
  const task = getDocument({
    data: new Uint8Array(bytes),
    stopAtErrors: true,
    useSystemFonts: false,
    standardFontDataUrl: fileURLToPath(
      new URL(
        '../../standard_fonts/',
        import.meta.resolve('pdfjs-dist/legacy/build/pdf.mjs'),
      ),
    ),
  })
  try {
    const pdf = await task.promise
    const pages = []
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber)
      const content = await page.getTextContent()
      let text = ''
      for (const item of content.items)
        if ('str' in item) text += item.str + (item.hasEOL ? '\n' : '')
      pages.push({ pageNumber, text: text.trim() })
      page.cleanup()
    }
    return { bytes, sha256, pages }
  } catch (error) {
    if (
      error instanceof InvalidPDFException ||
      error instanceof PasswordException
    )
      return
    throw error
  } finally {
    await task.destroy()
  }
}
