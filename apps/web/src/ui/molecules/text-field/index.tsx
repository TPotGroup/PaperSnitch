import { useId, useState, type ComponentProps } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import { InstantTooltip } from '../../atoms/instant-tooltip/index.tsx'
import { Feedback, type FeedbackProps } from '../feedback/index.tsx'
import styles from './text-field.module.css'

type TextFieldProps = ComponentProps<'input'> & {
  type?: 'text' | 'search' | 'email' | 'url' | 'password' | 'tel'
  label: string
  disabledReason?: string
  clearable?: boolean
  feedback?: FeedbackProps
}

export function TextField({
  label,
  feedback,
  id,
  type = 'text',
  clearable = false,
  disabledReason,
  className,
  'aria-describedby': describedBy,
  ...props
}: TextFieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const messageId = inputId + '-message'
  const [visible, setVisible] = useState(false)
  const reasonId =
    props.disabled && disabledReason ? inputId + '-reason' : undefined
  const password = type === 'password'
  const search = type === 'search'
  const clear = !props.readOnly && (search || (clearable && type === 'text'))
  const action = visible ? 'Hide' : 'Show'
  return (
    <div className={styles.field}>
      <div className={styles.caption}>
        <label htmlFor={inputId}>{label}</label>
        {props.disabled &&
          (reasonId && disabledReason ? (
            <InstantTooltip
              className={styles.info}
              label={label + ' disabled. Why?'}
              id={reasonId}
              message={disabledReason}
            >
              Disabled
              <Icon name="info" size="small" />
            </InstantTooltip>
          ) : (
            <span>Disabled</span>
          ))}
      </div>
      <div className={styles.control}>
        {search && <Icon name="search" />}
        <input
          placeholder=" "
          {...props}
          type={password && visible ? 'text' : type}
          id={inputId}
          className={[styles.input, className].join(' ')}
          aria-invalid={feedback?.state === 'error' || props['aria-invalid']}
          aria-describedby={
            [describedBy, reasonId, feedback && messageId]
              .filter(Boolean)
              .join(' ') || undefined
          }
        />
        {password && !props.disabled && (
          <Button
            variant="quiet"
            iconOnly
            type="button"
            aria-label={action + ' password'}
            onClick={() => {
              setVisible(!visible)
            }}
          >
            <Icon name={visible ? 'hide' : 'show'} />
          </Button>
        )}
        {clear && !props.disabled && (
          <Button
            variant="quiet"
            iconOnly
            className={styles.clear}
            type="button"
            aria-label={search ? 'Clear search' : 'Clear ' + label}
            onClick={() => {
              const input = document.getElementById(inputId)
              if (!(input instanceof HTMLInputElement)) return
              input.setRangeText('', 0, input.value.length)
              input.dispatchEvent(new Event('input', { bubbles: true }))
              input.focus()
            }}
          >
            <Icon name="clear" />
          </Button>
        )}
      </div>
      {feedback && <Feedback {...feedback} id={messageId} />}
    </div>
  )
}
