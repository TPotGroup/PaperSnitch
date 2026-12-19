import type {
  PDFDocumentLoadingTask,
  PDFDocumentProxy,
  RenderTask,
} from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { useCallback, useState } from 'react'
import { Feedback } from '../../molecules/feedback/index.tsx'
import css from './mini-pdf.module.css'

type Props = {
  url: string
  page: number
  zoom: number
  label: string
  onError: () => void
}

function Sheet({
  file,
  page,
  zoom,
  label,
  onError,
}: Omit<Props, 'url'> & { file: PDFDocumentProxy }) {
  const [ready, setReady] = useState(false)
  const draw = useCallback(
    (canvas: HTMLCanvasElement) => {
      let stopped = false
      let task: RenderTask | undefined
      async function render() {
        const sheet = await file.getPage(page)
        if (stopped) return
        const { width, height } = sheet.getViewport({ scale: 1 })
        const viewport = sheet.getViewport({
          scale: Math.min(2048 / width, 3072 / height),
        })
        canvas.width = viewport.width
        canvas.height = viewport.height
        task = sheet.render({ canvas, viewport })
        await task.promise
        setReady(true)
      }
      void render().catch(() => {
        if (!stopped) onError()
      })
      return () => {
        stopped = true
        task?.cancel()
      }
    },
    [file, page, onError],
  )
  return (
    <>
      {!ready && (
        <Feedback state="loading" messages={{ loading: 'PDF page…' }} />
      )}
      <canvas
        hidden={!ready}
        role="img"
        aria-label={label}
        ref={draw}
        style={{ width: String(zoom) + '%' }}
      />
    </>
  )
}

export function Pdf({ url, onError, ...props }: Props) {
  const [file, setFile] = useState<PDFDocumentProxy>()
  const load = useCallback(() => {
    let task: PDFDocumentLoadingTask | undefined
    let stopped = false
    async function open() {
      const pdf = await import('pdfjs-dist')
      if (stopped) return
      pdf.GlobalWorkerOptions.workerSrc = workerUrl
      task = pdf.getDocument({ url })
      const document = await task.promise
      setFile(document)
    }
    void open().catch(() => {
      if (!stopped) onError()
    })
    return () => {
      stopped = true
      void task?.destroy()
    }
  }, [url, onError])
  return (
    <div
      className={css.frame}
      role="region"
      aria-label="PDF page"
      tabIndex={0}
      ref={load}
    >
      {file ? (
        <Sheet key={props.page} file={file} {...props} onError={onError} />
      ) : (
        <Feedback state="loading" messages={{ loading: 'PDF…' }} />
      )}
    </div>
  )
}
