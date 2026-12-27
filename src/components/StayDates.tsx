import { useEffect, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, Moon, X } from 'lucide-react'
import Button from './Button'
import { TimePickerButton, formatTimeValue } from './TimePicker'

/* Days are "YYYY-MM-DD" and times "HH:mm" (24h), same as the Start Stay form. */

const pad = (n: number) => String(n).padStart(2, '0')
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

function parseDay(day: string): Date {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function toDay(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** "Thu, Dec 17", plus the year when it isn't this year. */
export function formatStayDay(day: string): string {
  const date = parseDay(day)
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(date.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}),
  })
}

/** Calendar nights between two days (DST-safe: counted in UTC). */
export function nightsBetween(startDay: string, endDay: string): number {
  const [ay, am, ad] = startDay.split('-').map(Number)
  const [by, bm, bd] = endDay.split('-').map(Number)
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000)
}

function nightsLabel(n: number): string {
  if (n <= 0) return 'Same day'
  return n === 1 ? '1 night' : `${n} nights`
}

function NightsPill({ startDay, endDay }: { startDay: string; endDay: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-coral-soft px-2.5 py-1 font-dm font-bold text-[12px] text-coral">
      <Moon size={12} strokeWidth={2.5} />
      {nightsLabel(nightsBetween(startDay, endDay))}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Form card                                                           */
/* ------------------------------------------------------------------ */

function CardLine({
  label,
  day,
  time,
  invalid = false,
}: {
  label: string
  day: string
  time: string
  invalid?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="font-dm font-bold text-[12px] text-text-muted uppercase tracking-widest">{label}</p>
        <p className={`font-dm font-semibold text-[16px] text-text-primary truncate ${invalid ? 'line-through' : ''}`}>
          {formatStayDay(day)}
        </p>
      </div>
      <p
        className={`font-dm font-medium text-[16px] text-text-secondary shrink-0 ${invalid ? 'line-through' : ''}`}
      >
        {formatTimeValue(time)}
      </p>
    </div>
  )
}

export interface StayRange {
  startDay: string
  startTime: string
  endDay: string
  endTime: string
}

/** The whole stay as one card: start, end, nights. Tapping it opens the range sheet. */
export function StayDatesCard({
  value,
  onChange,
  invalid = false,
}: {
  value: StayRange
  onChange: (v: StayRange) => void
  /** End falls before the start, e.g. from a bad ?end= link. */
  invalid?: boolean
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full text-left bg-white border border-border-light rounded-[22px] px-4 py-3 flex flex-col gap-3 active:bg-gray-50 transition-colors"
      >
        <CardLine label="Start" day={value.startDay} time={value.startTime} />
        <div className="h-px bg-[#e5e7eb]" />
        <CardLine label="End" day={value.endDay} time={value.endTime} invalid={invalid} />
        <div>
          <NightsPill startDay={value.startDay} endDay={value.endDay} />
        </div>
      </button>
      {open && (
        <StayDatesSheet
          value={value}
          onConfirm={(v) => {
            onChange(v)
            setOpen(false)
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Range sheet                                                         */
/* ------------------------------------------------------------------ */

function RangeTile({
  label,
  text,
  state,
  invalid = false,
  onClick,
}: {
  label: string
  text: string
  /** active = the next calendar tap sets this end; empty = waiting for a pick */
  state: 'idle' | 'active' | 'empty'
  /** Crossed out, like iOS Calendar: the end isn't after the start. */
  invalid?: boolean
  onClick: () => void
}) {
  const styles =
    state === 'empty'
      ? 'bg-white border border-dashed border-coral'
      : state === 'active'
        ? 'bg-coral-soft border border-transparent'
        : 'bg-card border border-transparent'
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={state !== 'idle'}
      className={`flex-1 min-w-0 rounded-[12px] px-3 py-2 text-left transition-colors ${styles}`}
    >
      <p
        className={`font-dm font-bold text-[12px] uppercase tracking-widest ${
          state === 'idle' ? 'text-text-muted' : 'text-coral'
        }`}
      >
        {label}
      </p>
      <p
        className={`font-dm font-semibold text-[14px] truncate ${
          state === 'empty' ? 'text-coral' : 'text-text-primary'
        } ${invalid ? 'line-through' : ''}`}
      >
        {text}
      </p>
    </button>
  )
}

function MonthGrid({
  month,
  startDay,
  endDay,
  onPick,
}: {
  month: Date // first of the month
  startDay: string
  endDay: string | null
  onPick: (day: string) => void
}) {
  const today = toDay(new Date())
  const year = month.getFullYear()
  const m = month.getMonth()
  const lead = new Date(year, m, 1).getDay()
  const count = new Date(year, m + 1, 0).getDate()
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: count }, (_, i) => toDay(new Date(year, m, i + 1))),
  ]
  while (cells.length % 7) cells.push(null)

  const hasRange = endDay !== null && endDay !== startDay

  return (
    <div>
      <div className="grid grid-cols-7 mb-1">
        {WEEKDAYS.map((d, i) => (
          <p key={i} className="text-center font-dm font-semibold text-[12px] text-text-muted">
            {d}
          </p>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {cells.map((day, i) => {
          if (!day) return <div key={i} className="h-10" />
          const isStart = day === startDay
          const isEnd = day === endDay
          const selected = isStart || isEnd
          const inRange = hasRange && day >= startDay && day <= endDay!
          // The shaded strip rounds off only where the stay starts and ends; at
          // a week's edge it stays square, since it carries on in the next row.
          // Its round ends are centered on the day's circle (half the strip's
          // 40px height from the middle of the cell), so the rim is even.
          const date = parseDay(day)
          return (
            <div key={i} className="relative h-10 flex items-center justify-center">
              {inRange && (
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-0 bg-coral-soft ${
                    isStart ? 'left-[calc(50%-20px)] rounded-l-full' : 'left-0'
                  } ${isEnd ? 'right-[calc(50%-20px)] rounded-r-full' : 'right-0'}`}
                />
              )}
              <button
                type="button"
                onClick={() => onPick(day)}
                aria-pressed={selected}
                aria-label={date.toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                })}
                className={`relative size-9 rounded-full flex items-center justify-center font-dm text-[14px] transition-colors ${
                  selected
                    ? 'bg-coral text-white font-bold'
                    : day === today
                      ? 'text-coral font-bold active:bg-coral-soft'
                      : 'text-text-primary font-medium active:bg-card'
                }`}
              >
                {date.getDate()}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function StayDatesSheet({
  value,
  onConfirm,
  onClose,
}: {
  value: StayRange
  onConfirm: (v: StayRange) => void
  onClose: () => void
}) {
  const [startDay, setStartDay] = useState(value.startDay)
  const [endDay, setEndDay] = useState<string | null>(value.endDay)
  const [startTime, setStartTime] = useState(value.startTime)
  const [endTime, setEndTime] = useState(value.endTime)
  // Which end the next calendar tap sets. Starting fresh: first tap is the
  // first day, second tap the last day. Tapping the End tile lets you move
  // just the end.
  const [focus, setFocus] = useState<'start' | 'end'>('start')
  const [month, setMonth] = useState(() => {
    const d = parseDay(value.startDay)
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })

  useEffect(() => {
    const prev = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = prev
    }
  }, [])

  function pick(day: string) {
    if (focus === 'start') {
      setStartDay(day)
      setEndDay(null)
      setFocus('end')
    } else if (day < startDay) {
      // Before the start: that's the new first day, still waiting for the last.
      setStartDay(day)
      setEndDay(null)
    } else {
      setEndDay(day)
      setFocus('start')
    }
  }

  function shiftMonth(by: number) {
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + by, 1))
  }

  const endBeforeStart =
    endDay !== null && endDay === startDay && endTime <= startTime
  const canConfirm = endDay !== null && !endBeforeStart

  const monthLabel = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-[430px] bg-cream rounded-t-[22px] pt-5 pb-8 max-h-[92svh] overflow-y-auto">
        <div className="px-6 flex items-start justify-between mb-4">
          <p className="font-outfit font-bold text-[22px] text-text-primary leading-tight">Stay dates</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="size-8 rounded-full bg-[#f3f4f6] flex items-center justify-center text-text-secondary shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-6 flex flex-col gap-4">
          {/* Range summary */}
          <div className="flex items-center gap-2">
            <RangeTile
              label="Start"
              text={formatStayDay(startDay)}
              state={focus === 'start' && endDay === null ? 'active' : 'idle'}
              onClick={() => setFocus('start')}
            />
            <ArrowRight size={16} className="text-text-muted shrink-0" />
            <RangeTile
              label="End"
              text={endDay ? formatStayDay(endDay) : 'Tap the last day'}
              state={endDay === null ? 'empty' : focus === 'end' ? 'active' : 'idle'}
              invalid={endBeforeStart}
              onClick={() => setFocus('end')}
            />
          </div>

          {/* Calendar */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="font-dm font-bold text-[16px] text-text-primary">{monthLabel}</p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous month"
                  className="size-9 rounded-full flex items-center justify-center text-text-primary active:bg-card"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                  className="size-9 rounded-full flex items-center justify-center text-text-primary active:bg-card"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>
            <MonthGrid month={month} startDay={startDay} endDay={endDay} onPick={pick} />
          </div>

          <div className="h-px bg-[#e5e7eb]" />

          {/* Times */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <p className="font-dm font-medium text-[16px] text-text-primary">Start time</p>
              <TimePickerButton
                value={startTime}
                onChange={setStartTime}
                ariaLabel="Start time"
                className="w-[132px] bg-white border border-border-light rounded-[12px] pl-4 pr-8 py-2 font-dm font-medium text-[16px] text-text-primary"
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="relative">
                <p className="font-dm font-medium text-[16px] text-text-primary">End time</p>
                {/* Sighted users see the end crossed out instead. */}
                {endBeforeStart && (
                  <p role="alert" className="sr-only">
                    End has to be after the start
                  </p>
                )}
              </div>
              <TimePickerButton
                value={endTime}
                onChange={setEndTime}
                ariaLabel="End time"
                className={`w-[132px] bg-white border border-border-light rounded-[12px] pl-4 pr-8 py-2 font-dm font-medium text-[16px] text-text-primary ${
                  endBeforeStart ? 'line-through' : ''
                }`}
              />
            </div>
          </div>

          <Button
            fullWidth
            disabled={!canConfirm}
            onClick={() => endDay && onConfirm({ startDay, startTime, endDay, endTime })}
          >
            {endDay ? `Done · ${nightsLabel(nightsBetween(startDay, endDay))}` : 'Done'}
          </Button>
        </div>
      </div>
    </div>
  )
}
