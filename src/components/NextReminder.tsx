import { useEffect, useState } from 'react'
import { Bell, BellOff, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getReminderMinutes, isPushReminderEnabled } from '../lib/pushNotifications'
import { formatTime, isSameDay } from '../utils/dateUtils'

/** When this phone's next push reminder goes off, and what it's for. Taps
 *  through to Settings, where reminders are turned on and timed. */
export default function NextReminder({ upcoming, now }: { upcoming: { at: Date; title: string }[]; now: Date }) {
  // null until we know, so "off" doesn't flash.
  const [lead, setLead] = useState<number | 'off' | null>(null)

  useEffect(() => {
    let cancelled = false
    isPushReminderEnabled()
      .then(async (on) => (on ? await getReminderMinutes() : ('off' as const)))
      .then((value) => !cancelled && setLead(value))
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  if (lead === null) return null
  const next =
    lead === 'off'
      ? undefined
      : upcoming
          .map((u) => ({ title: u.title, at: new Date(u.at.getTime() - lead * 60_000) }))
          .filter((u) => u.at > now)
          .sort((a, b) => a.at.getTime() - b.at.getTime())[0]
  if (lead !== 'off' && !next) return null
  const Icon = next ? Bell : BellOff

  return (
    <Link
      to="/settings"
      className="flex items-center gap-2 py-2 font-dm text-[14px] text-text-secondary active:opacity-70 transition-opacity"
    >
      <Icon size={16} className="shrink-0" aria-hidden="true" />
      {next ? (
        <span className="min-w-0 truncate">
          Next reminder{' '}
          <span className="font-bold text-text-primary">
            {isSameDay(next.at, now) ? '' : 'tomorrow '}
            {formatTime(next.at.toISOString())}
          </span>{' '}
          · {next.title}
        </span>
      ) : (
        <span>Push reminders are off</span>
      )}
      <ChevronRight size={16} className="ml-auto shrink-0" aria-hidden="true" />
    </Link>
  )
}
