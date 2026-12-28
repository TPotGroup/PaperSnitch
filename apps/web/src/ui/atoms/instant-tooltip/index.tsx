import { useId, useRef, type ReactNode } from 'react'
import { Button } from '../button/index.tsx'
import styles from './instant-tooltip.module.css'

type InstantTooltipProps = {
  children: ReactNode
  message: string
  label?: string
  id?: string
  className?: string | undefined
  onActivate?: () => void
}

export function InstantTooltip({
  children,
  message,
  label,
  id,
  className,
  onActivate,
}: InstantTooltipProps) {
  const generatedId = useId()
  const tooltipId = id ?? generatedId
  const tooltip = useRef<HTMLSpanElement>(null)
  const timer = useRef<number | undefined>(undefined)
  return (
    <span
      className={styles.root}
      data-action={!!onActivate}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') tooltip.current?.showPopover()
      }}
      onPointerLeave={(event) => {
        if (
          event.pointerType === 'mouse' &&
          !event.currentTarget.matches(':has(:focus-visible)')
        )
          tooltip.current?.hidePopover()
      }}
    >
      <Button
        variant="quiet"
        type="button"
        className={[styles.trigger, className].join(' ')}
        aria-label={label}
        aria-describedby={tooltipId}
        popoverTarget={tooltipId}
        popoverTargetAction="show"
        onClick={(event) => {
          onActivate?.()
          window.clearTimeout(timer.current)
          if (event.detail === 0 && !onActivate) return
          timer.current = window.setTimeout(() => {
            tooltip.current?.hidePopover()
          }, 2500)
        }}
        onFocus={(event) => {
          if (event.currentTarget.matches(':focus-visible'))
            tooltip.current?.showPopover()
        }}
        onBlur={() => {
          tooltip.current?.hidePopover()
        }}
      >
        {children}
      </Button>
      <span
        ref={tooltip}
        id={tooltipId}
        role="tooltip"
        popover="auto"
        onBeforeToggle={(event) => {
          if (event.newState === 'closed') {
            window.clearTimeout(timer.current)
          } else if (!CSS.supports('position-area: top')) {
            const top =
              event.currentTarget.parentElement?.getBoundingClientRect().top
            if (top !== undefined)
              event.currentTarget.style.bottom =
                String(window.innerHeight - top) + 'px'
          }
        }}
        className={styles.tooltip}
      >
        <span>{message}</span>
      </span>
    </span>
  )
}
