import { useState, type CSSProperties } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import { Overlay } from '../overlay/index.tsx'
import css from './image-match.module.css'

type Panel = {
  src: string
  alt: string
  width: number
  height: number
  label: string
}
export type Match = {
  title: string
  caption: string
  figures: string
  source: { label: string; href: string }
  panels: [Panel, Panel]
  turn?: { result: string; marks: { x: number; y: number }[] }
}

const question = 'Are they different? Turn the second dish.'
const answer = 'The circles mark matching spots.'

export function ImageMatch({
  title,
  caption,
  figures,
  source,
  panels,
  turn,
  more,
}: Match & { more?: string }) {
  const [turned, setTurned] = useState(false)
  const [matched, setMatched] = useState(false)
  return (
    <figure className={css.match}>
      <Text variant="label">{title}</Text>
      <div className={css.panels}>
        {panels.map(({ label, ...image }, index) => (
          <div key={image.src}>
            <div className={css.image}>
              <img
                {...image}
                className={turned && index === 1 ? css.turned : undefined}
                onTransitionEnd={() => {
                  setMatched(turned)
                }}
              />
              {matched &&
                turn?.marks.map(({ x, y }) => (
                  <i
                    key={x}
                    className={css.mark}
                    style={
                      {
                        '--x': String(x) + '%',
                        '--y': String(y) + '%',
                      } as CSSProperties
                    }
                  />
                ))}
            </div>
            <Text variant="caption">{label}</Text>
          </div>
        ))}
      </div>
      {turn && (
        <div className={css.turn}>
          <div className={css.reserve}>
            <Text aria-hidden>{question}</Text>
            <Text role="status">{matched ? answer : question}</Text>
          </div>
          <Button
            variant="secondary"
            onClick={() => {
              setTurned(!turned)
              setMatched(
                !turned &&
                  matchMedia('(prefers-reduced-motion: reduce)').matches,
              )
            }}
          >
            {turned ? 'Turn it back' : 'Turn the dish'}
          </Button>
        </div>
      )}
      <Overlay
        key={String(turned)}
        layers={panels}
        rotation={turned ? 180 : 0}
      />
      <figcaption>
        <div className={css.reserve}>
          {turn && <Text aria-hidden>{turn.result}</Text>}
          <Text>{matched && turn ? turn.result : caption}</Text>
        </div>
        {more && (
          <Text variant="strong">
            <Link href={more}>See the other image pairs</Link>
          </Text>
        )}
        <Text variant="caption">
          Cropped from {figures},{' '}
          <Link newTab href={source.href}>
            {source.label}
          </Link>{' '}
          under{' '}
          <Link newTab href="https://creativecommons.org/licenses/by/4.0/">
            {'CC\u00a0BY\u00a04.0'}
          </Link>
          .
        </Text>
      </figcaption>
    </figure>
  )
}
