import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import Button from './Button'
import { TimeWheel, formatTimeValue } from './TimePicker'
import type { DayPart } from '../types'
import { DAY_PARTS, dayPartAt, dayPartInfo } from '../utils/outingClock'

/** When a walk happens: a rough part of the day, or (no dayPart) exactly at `time`. */
export interface WalkTime {
  time: string // "HH:mm" 24h; the window's start for a rough time
  dayPart?: DayPart
}

function WalkTimeSheet({
  value,
  onConfirm,
  onClose,
}: {
  value: WalkTime
  onConfirm: (v: WalkTime) => void
  onClose: () => void
}) {
  const [rough, setRough] = useState(Boolean(value.dayPart))
  const [dayPart, setDayPart] = useState<DayPart>(value.dayPart ?? dayPartAt(value.time))
  const [time, setTime] = useState(value.time)

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center" role="dialog" aria-modal="true" aria-label="Walk time">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-[430px] bg-cream rounded-t-[22px] px-6 pt-5 pb-8">
        <p className="font-outfit font-bold text-[22px] text-text-primary text-center mb-4">Walk time</p>
        <div role="group" aria-label="Kind of time" className="bg-card rounded-full p-1 flex gap-1 mb-4">
          {[
            { value: true, label: 'Rough time' },
            { value: false, label: 'Exact time' },
          ].map((o) => (
            <button
              key={o.label}
              type="button"
              aria-pressed={rough === o.value}
              onClick={() => setRough(o.value)}
              className={`flex-1 py-2 rounded-full font-dm font-bold text-[14px] transition-colors ${
                rough === o.value ? 'bg-coral text-white' : 'text-text-secondary'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
        {/* Same height as the wheel, so switching doesn't make the sheet jump. */}
        <div className="h-[200px]">
          {rough ? (
            <div role="group" aria-label="Part of the day" className="h-full grid grid-cols-2 gap-2">
              {DAY_PARTS.map((part) => {
                const on = part.key === dayPart
                return (
                  <button
                    key={part.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setDayPart(part.key)}
                    className={`rounded-[16px] border flex flex-col items-center justify-center transition-colors ${
                      on ? 'bg-coral-soft border-coral text-text-primary' : 'bg-white border-border-light text-text-primary'
                    }`}
                  >
                    <span className="font-dm font-bold text-[16px]">{part.label}</span>
                    <span className="font-dm text-[14px] text-text-secondary">{part.range}</span>
                  </button>
                )
              })}
            </div>
          ) : (
            <TimeWheel value={time} onChange={setTime} />
          )}
        </div>
        <div className="mt-6">
          <Button
            fullWidth
            onClick={() => onConfirm(rough ? { time: dayPartInfo(dayPart).start, dayPart } : { time })}
          >
            Done
          </Button>
        </div>
      </div>
    </div>
  )
}

/** A walk's time field: "Morning · 8–11 AM" or "4:30 PM". Opens a sheet to pick either kind. */
export default function WalkTimeButton({ value, onChange }: { value: WalkTime; onChange: (v: WalkTime) => void }) {
  const [open, setOpen] = useState(false)
  const part = value.dayPart ? dayPartInfo(value.dayPart) : null
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Walk time: ${part ? `${part.label}, ${part.range}` : formatTimeValue(value.time)}`}
        className="relative flex-1 min-w-0 text-left bg-white border border-border-light rounded-[10px] pl-3 pr-8 py-2 font-dm font-bold text-[14px] text-text-primary"
      >
        {part ? (
          <>
            {part.label} <span className="font-normal text-text-secondary">· {part.range}</span>
          </>
        ) : (
          formatTimeValue(value.time)
        )}
        <ChevronDown
          size={14}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
        />
      </button>
      {open && (
        <WalkTimeSheet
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
