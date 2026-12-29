import { useCallback, useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import { isLocalAddress } from '../../citation.ts'
import { Pdf } from '../pdf/index.tsx'
import css from './overlay.module.css'

type Layer = { label: string; src: string; page?: number }
type Props = {
  layers: [Layer, Layer]
  rotation?: number
  copy?: (text: string) => Promise<void>
}

const defaults = { zoom: 100, opacity: 50, angle: 0, size: 100, x: 0, y: 0 }
const controls = [
  ['zoom', 'Zoom both images', 100, 500],
  ['opacity', 'Opacity of B', 0, 100],
  ['angle', 'Rotation of B', -180, 180],
  ['size', 'Size of B', 20, 400],
  ['x', 'Move B right', -100, 100],
  ['y', 'Move B down', -100, 100],
] as const

export function Overlay({
  layers,
  rotation = 0,
  copy = (text) => navigator.clipboard.writeText(text),
}: Props) {
  const [open, setOpen] = useState(false)
  const [failed, setFailed] = useState(false)
  const fail = useCallback(() => {
    setFailed(true)
  }, [])
  const initial = { ...defaults, angle: rotation }
  const [values, setValues] = useState(initial)
  const [mirror, setMirror] = useState(false)
  const { opacity, angle, size, x, y } = values
  const pair =
    '#compare:' +
    layers.map(({ src, page }) => src + '@' + String(page ?? 0)).join(',') +
    ':'
  const fragment =
    pair + [...controls.map(([key]) => values[key]), Number(mirror)].join(',')
  const [result, setResult] = useState<{ fragment: string; manual?: string }>()
  const restore = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node) return
      function read() {
        const hash = window.location.hash
        if (!hash.startsWith(pair)) return
        const raw = hash.slice(pair.length)
        if (!/^(?:-?\d{1,3},){6}[01]$/.test(raw)) return
        const parts = raw.split(',')
        const settings = { ...defaults }
        for (const [index, [key, , min, max]] of controls.entries()) {
          const value = Number(parts[index])
          if (value < min || value > max) return
          settings[key] = value
        }
        setValues(settings)
        setMirror(parts.at(-1) === '1')
        setOpen(true)
        node?.scrollIntoView({ block: 'start' })
      }
      read()
      window.addEventListener('hashchange', read)
      return () => {
        window.removeEventListener('hashchange', read)
      }
    },
    [pair],
  )
  async function share() {
    const url = new URL(window.location.origin)
    url.pathname = window.location.pathname
    const params = new URLSearchParams(window.location.search)
    for (const key of [
      'discussion',
      'version',
      'page',
      'links',
      'library',
      'impact',
      'claim',
      'cursor',
    ]) {
      const value = params.get(key)
      if (value) url.searchParams.set(key, value)
    }
    url.hash = fragment
    try {
      await copy(url.href)
      setResult({ fragment })
    } catch {
      setResult({ fragment, manual: url.href })
    }
  }
  function slider([key, label, min, max]: (typeof controls)[number]) {
    return (
      <label key={key}>
        <Text variant="label">
          {label} · {values[key]}
          {key === 'angle' ? '°' : '%'}
        </Text>
        <input
          type="range"
          aria-label={label}
          min={min}
          max={max}
          value={values[key]}
          onChange={(event) => {
            setValues({ ...values, [key]: event.currentTarget.valueAsNumber })
          }}
        />
      </label>
    )
  }
  return (
    <div className={css.tool} ref={restore}>
      <Button
        variant="secondary"
        aria-expanded={open}
        onClick={() => {
          setResult(undefined)
          setOpen(!open)
          setFailed(false)
        }}
      >
        {open ? 'Close overlay' : 'Overlay images'}
      </Button>
      {open &&
        (failed ? (
          <Text role="alert">
            Cannot load both images. Check the original sources.
          </Text>
        ) : (
          <>
            <Text variant="caption">
              A · {layers[0].label}
              <br />B · {layers[1].label}
            </Text>
            <div
              className={css.viewport}
              tabIndex={0}
              role="group"
              aria-label="Image comparison"
            >
              <div
                className={css.stage}
                style={{ width: String(values.zoom) + '%' }}
              >
                {layers.map(({ src, page, label }, index) => (
                  <div
                    key={index}
                    style={
                      index
                        ? {
                            opacity: opacity / 100,
                            transform: `translate(${String(x)}%, ${String(y)}%) rotate(${String(angle)}deg) scale(${String(size / 100)}) scaleX(${String(mirror ? -1 : 1)})`,
                          }
                        : undefined
                    }
                  >
                    {page === undefined ? (
                      <img src={src} alt={label} onError={fail} />
                    ) : (
                      <Pdf
                        url={src}
                        page={page}
                        label={label}
                        zoom={100}
                        onError={fail}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className={css.controls}>
              {controls.map(slider)}
              <label>
                <Text variant="label">
                  <input
                    type="checkbox"
                    checked={mirror}
                    onChange={() => {
                      setMirror(!mirror)
                    }}
                  />{' '}
                  Mirror B
                </Text>
              </label>
            </div>
            <div className={css.actions}>
              <Button
                variant="secondary"
                onClick={() => {
                  setValues({ ...values, opacity: opacity === 100 ? 0 : 100 })
                }}
              >
                {opacity === 100 ? 'Show A' : 'Show B'}
              </Button>
              <Button
                variant="quiet"
                onClick={() => {
                  setValues(initial)
                  setMirror(false)
                }}
              >
                Reset overlay
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  void share()
                }}
              >
                Copy alignment link
              </Button>
            </div>
            {result?.fragment === fragment && !result.manual && (
              <Text role="status" variant="caption">
                Alignment link copied.
                {isLocalAddress()
                  ? ' This link works on this device only.'
                  : ''}
              </Text>
            )}
            {result?.fragment === fragment && result.manual && (
              <Link href={result.manual}>
                Copy this alignment link manually
              </Link>
            )}
            <Text variant="caption">
              Both images start at the same width. Check the scale bars and
              captions. A match alone cannot establish fraud.
            </Text>
          </>
        ))}
    </div>
  )
}
