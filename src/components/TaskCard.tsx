import { useRef, useState } from 'react'
import { CheckCircle2, Pencil, RotateCcw } from 'lucide-react'
import { TASK_TYPE_STYLE } from './taskTypeStyle'
import PawPrintFilled from './icons/PawPrintFilled'
import type { Task } from '../types'
import { formatTime } from '../utils/dateUtils'
import { atTime, dayPartInfo, formatDuration } from '../utils/outingClock'

interface Props {
  task: Task
  onDone: (id: string) => void
  onUndo: (id: string) => void
  /** Hide the small dog-name line when the list is already scoped to one dog. */
  showDogName?: boolean
  /** Set when the task is for only some of the dogs in its stay — shown as "Artemis only". */
  onlyFor?: string
  /** Tighter time↔icon gap, a smaller 1.5rem icon badge (vs the usual
   *  2rem), 12px time type, ":00" dropped from on-the-hour times, and
   *  smaller title/note type (14px/10px vs 16px/13px) — opt-in for
   *  space-constrained contexts (the marketing site's phone mockups), off
   *  by default so every other screen keeps its current sizing. */
  dense?: boolean
  /** A long walk the going-out clock has placed: shows "~3:00 PM" and why,
   *  plus a countdown when it's the next time out. */
  plan?: { at: Date; reason: string; next: boolean }
  /** A long walk whose window closed before the going-out clock started —
   *  listed with past tasks, muted and never overdue. */
  passed?: boolean
  /** Makes the time tappable to change it — set-time tasks on Today. */
  onEdit?: () => void
}

// Distance (px) a swipe must travel before it commits to Done/Undo, and the
// hard clamp on how far the row can be dragged past that.
const SWIPE_THRESHOLD = 84
const SWIPE_MAX = 140

/** `note` without a leading "Around {range}" part (and its " · "). */
function stripWindow(note: string | undefined, range: string): string | undefined {
  if (!note) return note
  const prefix = `Around ${range}`
  if (!note.startsWith(prefix)) return note
  return note.slice(prefix.length).replace(/^\s*·\s*/, '') || undefined
}

export default function TaskCard({ task, onDone, onUndo, showDogName = true, onlyFor, dense = false, plan, passed, onEdit }: Props) {
  const { icon: Icon, bg } = TASK_TYPE_STYLE[task.type] ?? TASK_TYPE_STYLE.other
  const isDone = task.status === 'done'
  const isCompleted = isDone
  const editable = !!onEdit && !isCompleted && !dense
  // The time it had before being moved on Today, shown struck through.
  const movedFrom =
    task.originalTime && !plan && !task.dayPart && new Date(task.originalTime).getTime() !== new Date(task.scheduledTime).getTime()
      ? formatTime(task.originalTime)
      : null
  // Overdue isn't a status a task gets stuck in — it's just a pending task
  // whose time has already passed, so it's computed live off the clock
  // rather than read off task.status. Suppressed in dense mode (the
  // marketing site's hero mockup), where the demo schedule drifting past
  // "now" shouldn't start flagging tasks as overdue.
  // A long walk planned for a part of the day shows the window ("Evening")
  // and only counts as overdue once that window has ended.
  const dayPart = task.dayPart ? dayPartInfo(task.dayPart) : undefined
  const dueBy = dayPart ? atTime(new Date(task.scheduledTime), dayPart.end) : new Date(task.scheduledTime)
  const now = new Date()
  const isOverdue = !dense && !passed && task.status === 'pending' && (plan ? plan.at : dueBy) < now
  // A walk planned by time of day carries "Around 2–5 PM" at the start of its
  // note. When the clock's reason line is showing it already names the window
  // ("… · inside 2–5 PM"), so the note drops it rather than say it twice.
  const showReason = !!plan && task.status === 'pending'
  const note = showReason && dayPart ? stripWindow(task.note, dayPart.range) : task.note
  const displayTime = plan
    ? `~${formatTime(plan.at.toISOString())}`
    : dayPart
    ? dayPart.short
    : dense
      ? formatTime(task.scheduledTime).replace(':00 ', ' ')
      : formatTime(task.scheduledTime)

  // Swipe-to-complete is the only way to mark a task: dragging the whole
  // row left marks a pending task Done, dragging it right on a Done task
  // undoes it. There's no tap fallback — the row itself is the control.
  const [dragX, setDragX] = useState(0)
  const [dragging, setDragging] = useState(false)
  // Shows a full-row "Done!" banner for a beat after a completing swipe,
  // so the swipe itself carries the payoff.
  const [celebrating, setCelebrating] = useState(false)
  const startXRef = useRef<number | null>(null)

  // Rests toward whichever side the row swipes, far enough that the
  // checkmark/undo badge is actually visible at rest — not just a color
  // sliver. Kept inside the page's own side padding (TodayPage's sections
  // use px-6/24px) so the negative-margin clipping buffer below never
  // pushes the row wider than the screen.
  const restPeek = dense ? 22 : 16
  const restOffset = isDone ? restPeek : -restPeek
  // The colored strip's outer edge sits 16px from the screen edge on either
  // side. A pending row reaches 8px further left, behind the time, so the
  // time button's pressed background isn't clipped; the strip skips those 8px.
  const rowInset = dense ? '' : isDone ? 'px-2 -mx-2' : 'pl-4 -ml-4 pr-2 -mr-2'

  // Swipe only — no tap fallback. Anything short of the threshold is just
  // an aborted drag and snaps back without triggering anything.
  const commitSwipe = () => {
    if (startXRef.current === null) return
    const triggered = Math.abs(dragX) > SWIPE_THRESHOLD
    startXRef.current = null
    setDragging(false)

    if (!triggered) {
      setDragX(0)
      return
    }

    if (isDone) {
      setDragX(0)
      onUndo(task.id)
      return
    }

    // Deliberately leave dragX as-is: the row is already fully slid off
    // (swipeProgress clamps to 1 well before release), and resetting it
    // here would snap the card back on screen right before it disappears
    // from the pending list — reading as the swipe undoing itself.
    setCelebrating(true)
    window.setTimeout(() => {
      onDone(task.id)
    }, 1100)
  }

  const handlePointerDown = (e: React.PointerEvent) => {
    if (celebrating) return
    e.currentTarget.setPointerCapture(e.pointerId)
    startXRef.current = e.clientX
    setDragging(true)
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (startXRef.current === null) return
    const delta = e.clientX - startXRef.current
    const clamped = isDone
      ? Math.min(Math.max(delta, 0), SWIPE_MAX)
      : Math.max(Math.min(delta, 0), -SWIPE_MAX)
    setDragX(clamped)
  }

  const handlePointerCancel = () => {
    startXRef.current = null
    setDragging(false)
    setDragX(0)
  }

  // How far into the swipe we are, 0→1 — drives the reveal panel's color
  // ramp and the badge's grow-as-you-commit feedback.
  const swipeProgress = Math.min(Math.abs(dragX) / SWIPE_THRESHOLD, 1)
  // The white card's own slide, expressed as a percentage of its own width
  // (not a fixed px amount) so it's fully pushed off to one side — not
  // just nudged over — by the time the drag reaches the commit threshold,
  // regardless of how wide the row actually renders.
  const slidePercent = isDone ? swipeProgress * 100 : -swipeProgress * 100
  const badgeTransition = { transition: dragging ? 'none' : 'transform 0.25s ease, left 0.25s ease' }
  // The badge travels from a fixed px inset near its resting edge to
  // dead-center (50%) of the row as the swipe completes. Using a
  // percentage for the endpoint — rather than tracking raw drag pixels —
  // is what makes it land exactly centered regardless of the row's actual
  // rendered width.
  const badgeRestInset = 12
  const badgeLeftPercent = isDone
    ? 0 + swipeProgress * 50
    : 100 - swipeProgress * 50
  const badgeLeft = isDone
    ? `calc(${badgeLeftPercent}% + ${(1 - swipeProgress) * badgeRestInset}px)`
    : `calc(${badgeLeftPercent}% - ${(1 - swipeProgress) * badgeRestInset}px)`

  return (
    <div
      onDragStart={(e) => e.preventDefault()}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={commitSwipe}
      onPointerCancel={handlePointerCancel}
      style={{ touchAction: 'pan-y' }}
      className={`relative isolate overflow-hidden select-none pb-5 ${rowInset}`}
    >
      {/* Reveal layer behind the row: pale at rest, ramping to a solid
          darker fill as the swipe approaches the commit threshold — green
          "Done" swiping left, grey "Undo" swiping right on a done task.
          The badge itself grows along with it for the same reason. */}
        <div aria-hidden="true" className={`absolute right-0 top-0 bottom-5 rounded-[10px] overflow-hidden ${dense || isDone ? 'left-0' : 'left-2'}`}>
          <div className={`absolute inset-0 ${isDone ? 'bg-[#f3f4f6]' : 'bg-[#dcfce7]'}`} />
          <div
            className={`absolute inset-0 ${isDone ? 'bg-[#4b5563]' : 'bg-[#166534]'}`}
            style={{ opacity: swipeProgress, ...badgeTransition }}
          />
          <div className="relative h-full">
            <div
              className="absolute top-1/2 flex items-center justify-center"
              style={{
                left: badgeLeft,
                transform: `translate(-50%, -50%) scale(${1 + swipeProgress * 0.5})`,
                ...badgeTransition,
              }}
            >
              {/* Crossfades from the resting color to white as the darker
                  overlay fills in behind it, so the icon reads clearly
                  against both the pale and the fully-committed background. */}
              {isDone ? (
                <>
                  <RotateCcw size={dense ? 12 : 16} className="text-[#6b7280]" style={{ opacity: 1 - swipeProgress, ...badgeTransition }} />
                  <RotateCcw size={dense ? 12 : 16} className="absolute inset-0 text-white" style={{ opacity: swipeProgress, ...badgeTransition }} />
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} className="text-green-vivid" style={{ opacity: 1 - swipeProgress, ...badgeTransition }} />
                  <CheckCircle2 size={16} className="absolute inset-0 text-white" style={{ opacity: swipeProgress, ...badgeTransition }} />
                </>
              )}
            </div>

            {/* Little paw prints popping out of the badge as a task commits
                to done — a small, fun payoff for the swipe before the row
                disappears from the list. */}
            {celebrating && (
              <div
                aria-hidden="true"
                className="absolute top-1/2 flex items-center justify-center pointer-events-none"
                style={{ left: badgeLeft, transform: 'translate(-50%, -50%)' }}
              >
                <PawPrintFilled
                  className="paw-burst absolute text-white"
                  size={dense ? 14 : 16}
                  style={{ '--tx': '-20px', '--ty': '-16px', '--rot': '-25deg', animationDelay: '0ms' } as React.CSSProperties}
                />
                <PawPrintFilled
                  className="paw-burst absolute text-white"
                  size={dense ? 14 : 16}
                  style={{ '--tx': '18px', '--ty': '-18px', '--rot': '20deg', animationDelay: '70ms' } as React.CSSProperties}
                />
                <PawPrintFilled
                  className="paw-burst absolute text-white"
                  size={dense ? 14 : 16}
                  style={{ '--tx': '-16px', '--ty': '18px', '--rot': '15deg', animationDelay: '140ms' } as React.CSSProperties}
                />
                <PawPrintFilled
                  className="paw-burst absolute text-white"
                  size={dense ? 14 : 16}
                  style={{ '--tx': '20px', '--ty': '16px', '--rot': '-15deg', animationDelay: '40ms' } as React.CSSProperties}
                />
              </div>
            )}
          </div>
        </div>

      {/* The whole row — time, icon, and content — swipes together as one unit.
          Carries its own cream→dark-fill background so the darkening reads
          across the entire card, not just the strip the drag has exposed. */}
      <div
        style={{
          transform: `translateX(calc(${restOffset}px + ${slidePercent}%))`,
          transition: dragging ? 'none' : 'transform 0.25s ease',
        }}
        className="relative overflow-hidden rounded-r-[10px] bg-cream"
      >
        <div className={`relative flex ${dense ? 'gap-3' : 'gap-2'}`}>
        {/* Time column — narrower in dense mode: compact times ("8 AM", "12
            PM") never need the full 96px the app's longest label ("~10:00
            AM" plus the pencil) does. */}
        <div className={`${dense ? 'w-12 pl-6' : 'w-24 pl-2'} shrink-0 pt-1 flex flex-col items-start ${isCompleted || passed ? 'opacity-50' : ''}`}>
          {editable ? (
            // The time is the "change time" control — on the left, away from
            // the swipe-to-done edge. Stopping the pointer here keeps a tap
            // from starting a swipe.
            <button
              type="button"
              aria-label={`Change the time of ${task.title} (${displayTime})`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onEdit}
              // Padding with a matching negative margin: a bigger tap area
              // without moving the time out of line with other rows.
              className="-m-2 p-2 rounded-[10px] flex flex-col items-start gap-0.5 active:bg-card transition-colors"
            >
              <span className="flex items-center gap-1 font-dm font-bold text-[14px] leading-none py-0.5 text-text-primary whitespace-nowrap">
                {displayTime}
                <Pencil size={12} className="shrink-0 -translate-y-px" aria-hidden="true" />
              </span>
              {movedFrom && (
                <span className="font-dm text-[12px] text-text-muted line-through whitespace-nowrap">{movedFrom}</span>
              )}
            </button>
          ) : (
            <>
              <span className={`font-dm font-bold whitespace-nowrap ${dense ? 'text-[12px]' : 'text-[14px]'} ${plan ? 'text-text-secondary' : 'text-text-primary'}`}>
                {displayTime}
              </span>
              {movedFrom && (
                <span className="mt-0.5 font-dm text-[12px] text-text-muted line-through whitespace-nowrap">{movedFrom}</span>
              )}
            </>
          )}
          {plan?.next && !isOverdue && task.status === 'pending' && (
            <span className="mt-1 inline-block px-1.5 py-0.5 rounded-full bg-coral-soft font-dm font-bold text-[12px] text-coral whitespace-nowrap">
              in {formatDuration(plan.at.getTime() - now.getTime())}
            </span>
          )}
        </div>

        {/* Timeline column — icon badge is 1.5rem (size-6) in dense mode vs
            the app's usual 2rem (size-8). */}
        <div
          className={`flex flex-col items-center ${dense ? 'w-6' : 'w-8'} shrink-0 ${
            isCompleted || passed ? 'opacity-50' : ''
          }`}
        >
          <div
            className={`${dense ? 'size-6' : 'size-8'} rounded-full flex items-center justify-center shrink-0 ${bg}`}
          >
            <Icon size={dense ? 14 : 18} className="text-white" />
          </div>
          {/* connector line – always present, fades at end of list via CSS in parent */}
          <div className="flex-1 w-0.5 bg-border-faint rounded min-h-0" />
        </div>

        {/* Content — min-height keeps every row (even a bare title with no
            dog name or note) as tall as the icon badge beside it. */}
        <div
          className={`flex-1 min-w-0 flex flex-col justify-start ${dense ? 'min-h-9 pr-3 max-w-[150px]' : 'min-h-16 pr-3'} py-1 ${
            isCompleted || passed ? 'opacity-50' : ''
          }`}
        >
          {onlyFor ? (
            <p className="font-dm font-bold text-[12px] text-text-secondary leading-none mb-1">
              {onlyFor} only
            </p>
          ) : (
            showDogName && (
              <p className="font-dm text-[12px] text-text-muted leading-none mb-1">
                {task.dogName}
              </p>
            )
          )}
          <p className={`font-dm font-bold ${dense ? 'text-[14px] truncate' : 'text-[16px]'} leading-tight text-text-primary`}>
            {task.title}
            {isOverdue && (
              <span className="ml-2 px-1.5 py-0.5 rounded-full text-[12px] font-bold uppercase tracking-wide text-coral bg-[#fdeee9]">
                Overdue
              </span>
            )}
          </p>
          {/* Rendered even without a note — an invisible placeholder line —
              so every row reserves the same one-line-of-description height
              instead of shrinking when a task happens to have no note. */}
          {showReason && (
            <p className="font-dm text-[14px] text-text-secondary mt-1 leading-snug">{plan.reason}</p>
          )}
          <p
            className={`font-dm ${dense ? 'text-[10px] truncate' : 'text-[14px]'} text-text-secondary mt-1 leading-snug ${
              note ? '' : 'invisible'
            } ${plan && !note ? 'hidden' : ''}`}
          >
            {note || 'placeholder'}
          </p>

        </div>
        </div>
      </div>
    </div>
  )
}
