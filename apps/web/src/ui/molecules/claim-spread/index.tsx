import { useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import css from './claim-spread.module.css'

const branches = [1, 2, 3]

export function ClaimSpread() {
  const [seen, setSeen] = useState(false)
  const [run, setRun] = useState(0)
  function watch(frame: HTMLDivElement | null) {
    if (!frame) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setSeen(true)
      },
      { threshold: 0.4 },
    )
    observer.observe(frame)
    return () => {
      observer.disconnect()
    }
  }
  return (
    <figure className={css.spread}>
      <Text variant="label">How one false claim spreads</Text>
      <div ref={watch} className={css.frame}>
        <div
          key={run}
          aria-hidden
          className={[css.tree, seen && css.seen].filter(Boolean).join(' ')}
        >
          <div className={css.first}>
            <Icon name="paper" />
            <Text variant="caption">Retracted</Text>
          </div>
          <ul>
            {branches.map((branch) => (
              <li key={branch}>
                <Icon name="paper" />
                <ul>
                  {branches.map((leaf) => (
                    <li key={leaf}>
                      <Icon name="paper" />
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <figcaption className={css.result}>
        <Text variant="caption">
          Illustration. Three papers cite the first and nine cite those. All
          twelve still repeat its claim.
        </Text>
        <Button
          variant="secondary"
          onClick={() => {
            setSeen(true)
            setRun(run + 1)
          }}
        >
          Play again
        </Button>
      </figcaption>
    </figure>
  )
}
