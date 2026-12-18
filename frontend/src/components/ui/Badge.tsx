/**
 * Badges.
 *
 * `StatusBadge`, `PriorityBadge` and `SeverityBadge` are separate components even though they share
 * a base, because priority and severity **both contain a `CRITICAL` value**. Rendering them through
 * one component would make two different facts look identical. Each one:
 *
 *  * prefixes the visible label with its axis (`P:` / `S:`) so the two `CRITICAL`s are told apart at
 *    a glance and in a screen reader,
 *  * resolves its colour from its own token ramp (`--priority-*` vs `--severity-*`),
 *  * falls back to a neutral chip for an enum value this build has never heard of.
 */

import { useTranslation } from 'react-i18next'
import type { ReactNode } from 'react'
import { priorityLabel, severityLabel, statusLabel, typeLabel } from '../../lib/format'

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'outline'

export interface BadgeProps {
  tone?: BadgeTone
  mono?: boolean
  children: ReactNode
  title?: string
}

export function Badge({ tone = 'neutral', mono = false, children, title }: BadgeProps) {
  return (
    <span className={`badge badge--${tone}${mono ? ' badge--mono' : ''}`} title={title}>
      {children}
    </span>
  )
}

/** Ticket lifecycle state. Colour comes from the `--status-*` ramp, keyed by the enum value. */
export function StatusBadge({ status, title }: { status: string; title?: string }) {
  return (
    <span className={`badge badge--mono chip--status-${status}`} title={title}>
      {statusLabel(status)}
    </span>
  )
}

/**
 * How soon the work is needed. The `P:` prefix disambiguates it from a severity badge — the two
 * axes share the word `CRITICAL`.
 */
export function PriorityBadge({ priority, title }: { priority: string; title?: string }) {
  const { t } = useTranslation()
  return (
    <span
      className={`badge badge--mono chip--priority-${priority}`}
      title={title ?? t('Priority: {{value}}', { value: priorityLabel(priority) })}
    >
      <span className="badge__axis" aria-hidden="true">
        {t('P:')}
      </span>
      {priorityLabel(priority)}
    </span>
  )
}

/**
 * How bad the technical impact is. Shares the `CRITICAL` word with priority, so it carries an
 * `S:` prefix and its own colour ramp.
 */
export function SeverityBadge({ severity, title }: { severity: string; title?: string }) {
  const { t } = useTranslation()
  return (
    <span
      className={`badge badge--mono chip--severity-${severity}`}
      title={title ?? t('Severity: {{value}}', { value: severityLabel(severity) })}
    >
      <span className="badge__axis" aria-hidden="true">
        {t('S:')}
      </span>
      {severityLabel(severity)}
    </span>
  )
}

const TYPE_TONES: Record<string, BadgeTone> = {
  BUG: 'danger',
  TASK: 'neutral',
  FEATURE: 'accent',
  CHANGE_REQUEST: 'warning',
  SUPPORT: 'outline',
}

export function TypeBadge({ type }: { type: string }) {
  return <Badge tone={TYPE_TONES[type] ?? 'neutral'}>{typeLabel(type)}</Badge>
}

const ROLE_TONES: Record<string, BadgeTone> = {
  ADMIN: 'danger',
  PROJECT_MANAGER: 'accent',
  MANAGER: 'accent',
  ENGINEER: 'neutral',
  REPORTER: 'outline',
}

export function RoleBadge({ role, label }: { role: string; label: string }) {
  return <Badge tone={ROLE_TONES[role] ?? 'neutral'}>{label}</Badge>
}

/** A project label, using the colour the backend stores for it. */
export function LabelBadge({ name, color }: { name: string; color: string }) {
  return (
    <span
      className="badge"
      style={{
        background: `${color}1f`,
        color: `color-mix(in srgb, ${color} 38%, var(--color-text))`,
        borderColor: `${color}66`,
      }}
      title={name}
    >
      {name}
    </span>
  )
}
