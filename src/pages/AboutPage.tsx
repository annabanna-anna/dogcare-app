import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { APP_URL } from '../lib/host'
import {
  ArrowRight,
  Bell,
  CalendarDays,
  ChevronDown,
  Download,
  Upload,
  ShieldCheck,
  CheckCircle2,
  Pill,
  PawPrint,
  Search,
  FileText,
  AlertTriangle,
  ShieldAlert,
} from 'lucide-react'
import PublicPageShell from '../components/PublicPageShell'
import ProblemLoops from '../components/ProblemLoops'
import PhoneFrame from '../components/PhoneFrame'
import TaskCard from '../components/TaskCard'
import Button from '../components/Button'
import DogBowlIcon from '../components/icons/DogBowlIcon'
import PawPrintFilled from '../components/icons/PawPrintFilled'
import { TASK_TYPE_STYLE } from '../components/taskTypeStyle'
import type { Task } from '../types'
import { formatTodayHeading } from '../utils/dateUtils'

/** Fires once, the first time the returned ref is (almost) fully within the
 *  viewport — used to trigger the step visuals' entrance animations only
 *  once a visitor has actually scrolled to where the whole card is on
 *  screen, not the moment its top edge first peeks into view. */
/** Set by the horizontal How it works cards: when present, a step visual
 *  starts when its card is highlighted instead of when it scrolls into view. */
const StepActiveContext = createContext<boolean | null>(null)

function useInView<T extends HTMLElement>(threshold = 0.95) {
  const ref = useRef<T | null>(null)
  const [inView, setInView] = useState(false)
  const forced = useContext(StepActiveContext)

  useEffect(() => {
    if (forced !== null) return
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          observer.disconnect()
        }
      },
      { threshold },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [threshold, forced])

  return [ref, forced ?? inView] as const
}

// Keeps the iPhone 15 Plus / 14 Pro Max aspect ratio (402×874), scaled down
// to ~67% so the phone reads as a mockup sitting inside its section, not a
// card that fills it — the modest phone-to-page ratio a real device photo
// gets on a hero. Content past this height is cropped by PhoneFrame's own
// height, not left to overflow; `maxWidth`/`maxHeight` keep it from
// overflowing a smaller viewport.
const HERO_PHONE_SIZE: React.CSSProperties = {
  width: 270,
  height: 587,
  maxWidth: '100%',
  maxHeight: '80vh',
}

/** Builds an ISO datetime at a fixed clock time today, so the demo schedule
 *  always reads as a plausible working day rather than a frozen date. */
function todayAt(hours: number, minutes: number): string {
  const d = new Date()
  d.setHours(hours, minutes, 0, 0)
  return d.toISOString()
}

// George's photo for the hero mockup — a real stock photo of a West
// Highland Terrier, not a colored placeholder (Unsplash photo el4HY7Nx7yc).
const GEORGE_PHOTO_URL =
  'https://images.unsplash.com/photo-1725394953800-cd68713d5df6?auto=format&fit=crop&w=200&h=200&q=80'

function demoTasks(): Task[] {
  return [
    {
      id: 'demo-1',
      stayId: 'demo',
      dogId: 'demo-george',
      dogName: 'George',
      type: 'walk',
      title: 'Morning walk',
      scheduledTime: todayAt(8, 0),
      status: 'pending',
    },
    {
      id: 'demo-2',
      stayId: 'demo',
      dogId: 'demo-george',
      dogName: 'George',
      type: 'meal',
      title: 'Breakfast',
      scheduledTime: todayAt(9, 0),
      // Kept short on purpose: TaskCard is built for the app's 430px frame,
      // and long notes wrap to a ribbon inside the narrower demo mock.
      note: 'Half scoop, soaked.',
      status: 'pending',
    },
    {
      id: 'demo-4',
      stayId: 'demo',
      dogId: 'demo-george',
      dogName: 'George',
      type: 'medication',
      title: 'Ear drops',
      scheduledTime: todayAt(9, 0),
      note: 'Left ear only.',
      status: 'pending',
    },
    {
      id: 'demo-3',
      stayId: 'demo',
      dogId: 'demo-george',
      dogName: 'George',
      type: 'potty',
      title: 'Potty break',
      scheduledTime: todayAt(12, 0),
      status: 'pending',
    },
    {
      id: 'demo-5',
      stayId: 'demo',
      dogId: 'demo-george',
      dogName: 'George',
      type: 'walk',
      title: 'Evening walk',
      scheduledTime: todayAt(16, 0),
      status: 'pending',
    },
    {
      id: 'demo-6',
      stayId: 'demo',
      dogId: 'demo-george',
      dogName: 'George',
      type: 'meal',
      title: 'Dinner',
      scheduledTime: todayAt(17, 0),
      status: 'pending',
    },
  ]
}

// ── Hero mockup: a faithful small replica of the real Today page ───────────
// Header, week strip, Active Care chip, and TaskCard itself — the actual
// component, not a redrawn stand-in — so the hero reads as the real app.
// Simplified from the full page on purpose: no calendar-view toggle and no
// bottom nav (that's fixed-position and routed in the real app — pinning it
// here would break out of the phone frame). Done tasks file under a
// collapsed "Show past tasks" toggle, same as the real Today page's Past
// Tasks section (single dog here, so no per-dog grouping needed).
function HeroTodayScreen({
  tasks,
  onDone,
  onUndo,
}: {
  tasks: Task[]
  onDone: (id: string) => void
  onUndo: (id: string) => void
}) {
  const [showPastTasks, setShowPastTasks] = useState(false)
  const today = new Date()
  const untilDate = new Date(Date.now() + 6 * 86400000).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
  const pendingTasks = tasks.filter((t) => t.status !== 'done')
  const pastTasks = tasks.filter((t) => t.status === 'done')

  return (
    <div className="pb-3">
      {/* Header */}
      <div className="px-4 pt-4 pb-4">
        <p className="font-dm font-bold text-[10px] text-coral uppercase tracking-widest mb-0.5">
          {formatTodayHeading(today)}
        </p>
        <h1 className="font-outfit font-bold text-[32px] leading-none text-cobalt tracking-tight">
          Today
        </h1>
      </div>

      {/* Active dog chip — no "Active Care" eyebrow above it */}
      <div className="px-4 mb-4">
        <span className="inline-flex items-center gap-2.5 rounded-full pl-1.5 pr-4 py-1.5 bg-cream border border-border-light">
          <img
            src={GEORGE_PHOTO_URL}
            alt="George, a West Highland Terrier"
            className="size-8 rounded-full object-cover shrink-0"
          />
          <span>
            <span className="block font-dm font-semibold text-[14px] text-text-primary leading-none">
              George
            </span>
            <span className="block font-dm text-[12px] text-text-secondary mt-0.5">
              Until {untilDate}
            </span>
          </span>
        </span>
      </div>

      {/* Tasks — the real TaskCard, single dog so no name eyebrow (matching
          how the live app hides it once only one dog is active). */}
      <div className="px-4">
        {pendingTasks.map((task) => (
          <TaskCard key={task.id} task={task} onDone={onDone} onUndo={onUndo} showDogName={false} dense />
        ))}
      </div>

      {pastTasks.length > 0 && (
        <div className="px-4">
          <button
            type="button"
            onClick={() => setShowPastTasks((v) => !v)}
            className="font-dm font-bold text-[10px] text-text-muted uppercase tracking-widest mb-2"
          >
            {showPastTasks ? 'Hide' : 'Show'} past tasks ({pastTasks.length})
          </button>
          {showPastTasks &&
            pastTasks.map((task) => (
              <TaskCard key={task.id} task={task} onDone={onDone} onUndo={onUndo} showDogName={false} dense />
            ))}
        </div>
      )}
    </div>
  )
}

// Step 1's care-note pill labels pop in top-to-bottom, one after another,
// while the dog photos underneath stay put — the photos are the fixed
// backdrop, the labels are what's "arriving." Positions are percentages of
// the 434.646×407.125 Figma frame so the whole thing scales as one block.
// A label with a "\n" in its text breaks exactly there (two lines, at any
// width) and sizes to its content; one without sets a % width and wraps.
const DOG_PHOTO_LABELS: {
  id: string
  photo: { src: string; left: number; top: number; size: number }
  label: { left: number; top: number; width?: number }
  Icon: React.ComponentType<{ size?: string | number; className?: string }>
  bg: string
  text: string
}[] = [
  {
    id: 'merline',
    photo: { src: '/how-it-works/step1-merline.png', left: 27.15, top: 5.9, size: 27.61 },
    label: { left: 46.71, top: 0 },
    Icon: Pill,
    bg: 'bg-blue-task',
    text: 'One tablet with\nevening meal',
  },
  {
    id: 'nino',
    photo: { src: '/how-it-works/step1-nino-2.png', left: 51.08, top: 43.23, size: 27.61 },
    label: { left: 64.42, top: 67.31, width: 35.58 },
    Icon: PawPrint,
    bg: 'bg-green-vivid',
    text: 'Avoid the dog park on Elm St',
  },
  {
    id: 'george',
    photo: { src: '/how-it-works/step1-george.png', left: 17.74, top: 64.11, size: 27.61 },
    label: { left: -7, top: 53 },
    Icon: DogBowlIcon,
    bg: 'bg-coral',
    text: 'Allergic to\nchicken & dairy',
  },
]

// Stagger between each label's entrance.
const ADD_DOG_STAGGER_MS = 450

function AddDogPhotoCollage() {
  const [ref, inView] = useInView<HTMLDivElement>()

  return (
    <div
      ref={ref}
      className="relative mx-auto w-full max-w-[420px]"
      style={{ aspectRatio: '434.646 / 407.125' }}
    >
      {DOG_PHOTO_LABELS.map(({ id, photo }) => (
        <div
          key={id}
          className="absolute"
          style={{
            left: `${photo.left}%`,
            top: `${photo.top}%`,
            width: `${photo.size}%`,
            aspectRatio: '1 / 1',
          }}
        >
          <img src={photo.src} alt="" className="size-full object-contain" />
        </div>
      ))}
      {DOG_PHOTO_LABELS.map(({ id, label, Icon, bg, text }, i) => (
        // Outer div: position + a static 1.25x enlarge, anchored top-left.
        // Kept separate from the inner pop-in div because the entrance
        // animation sets its own `transform` (translateY/scale) via CSS —
        // putting both transforms on one element would let the animation's
        // `transform: none` end state silently override the enlarge scale.
        <div
          key={id}
          className="absolute"
          style={{
            left: `${label.left}%`,
            top: `${label.top}%`,
            width: label.width != null ? `${label.width}%` : 'max-content',
            transform: 'scale(1.25)',
            transformOrigin: 'top left',
          }}
        >
          <div
            className={`pop-in-target flex items-center gap-1.5 rounded-full bg-white border-[1.5px] border-border-light pl-2 pr-3 py-2 ${inView ? 'pop-in' : ''}`}
            style={{ animationDelay: `${i * ADD_DOG_STAGGER_MS}ms` }}
          >
            <span className={`inline-flex items-center justify-center rounded-full size-7 shrink-0 ${bg}`}>
              <Icon size={14} className="text-white" />
            </span>
            <span className="font-dm font-bold text-[12px] tracking-wide text-text-primary leading-tight whitespace-pre-line">
              {text}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}

// Step 2's time wheel (matches the Figma "step 2 animation" reference,
// node 114:1528: three keyframes — static fields showing 9:00 AM, a wheel
// stopped on 8:30 am, then the same wheel stopped on 9:00 am). Both the
// hour and minute columns move, so this jumps between two known values
// rather than looping continuously — each wheel is 3 back-to-back copies
// of its value list so the current value can always sit centered with a
// row of "neighbors" above and below, and so the 8:30→9:00 move can always
// animate forward (never backward) even when it crosses a cycle boundary.
const pad = (n: number) => String(n).padStart(2, '0')
const WHEEL_HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1))
const WHEEL_MINUTES = Array.from({ length: 12 }, (_, i) => pad(i * 5))
const WHEEL_HOURS_STRIP = [...WHEEL_HOURS, ...WHEEL_HOURS, ...WHEEL_HOURS]
const WHEEL_MINUTES_STRIP = [...WHEEL_MINUTES, ...WHEEL_MINUTES, ...WHEEL_MINUTES]
const WHEEL_ROW = 32

const WHEEL_HOUR_IDX_8 = WHEEL_HOURS.length + WHEEL_HOURS.indexOf('8')
const WHEEL_HOUR_IDX_9 = WHEEL_HOURS.length + WHEEL_HOURS.indexOf('9')
const WHEEL_MINUTE_IDX_30 = WHEEL_MINUTES.length + WHEEL_MINUTES.indexOf('30')
// The next cycle's "00" (not this cycle's) so the minute column always
// scrolls forward past 55, the same way a real minute hand would.
const WHEEL_MINUTE_IDX_00 = WHEEL_MINUTES.length * 2 + WHEEL_MINUTES.indexOf('00')

function WheelColumn({ stripValues, index, width }: { stripValues: string[]; index: number; width: number }) {
  return (
    <div className="relative overflow-hidden" style={{ width, height: WHEEL_ROW * 3 }}>
      <div
        style={{
          transform: `translateY(-${(index - 1) * WHEEL_ROW}px)`,
          transition: 'transform 0.7s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        {stripValues.map((v, i) => (
          <div
            key={i}
            className="flex items-center justify-center font-dm font-bold text-[18px] text-text-primary"
            style={{ height: WHEEL_ROW }}
          >
            {v}
          </div>
        ))}
      </div>
    </div>
  )
}

function TimeWheelDemo({ showFinal }: { showFinal: boolean }) {
  const hourIdx = showFinal ? WHEEL_HOUR_IDX_9 : WHEEL_HOUR_IDX_8
  const minuteIdx = showFinal ? WHEEL_MINUTE_IDX_00 : WHEEL_MINUTE_IDX_30

  return (
    <div className="relative w-full rounded-[12px]" style={{ height: WHEEL_ROW * 3 + 16 }}>
      <div
        className="absolute inset-x-2 rounded-[8px] bg-card pointer-events-none"
        style={{ top: '50%', height: WHEEL_ROW + 4, transform: 'translateY(-50%)' }}
      />
      <div className="relative flex items-center justify-center h-full gap-1">
        <WheelColumn stripValues={WHEEL_HOURS_STRIP} index={hourIdx} width={32} />
        <span className="font-dm font-bold text-[18px] text-text-primary">:</span>
        <WheelColumn stripValues={WHEEL_MINUTES_STRIP} index={minuteIdx} width={36} />
        <div className="flex flex-col items-center justify-center w-[40px]" style={{ height: WHEEL_ROW * 3 }}>
          <span style={{ height: WHEEL_ROW }} />
          <span className="flex items-center justify-center font-dm font-bold text-[18px] text-text-primary" style={{ height: WHEEL_ROW }}>
            am
          </span>
          <span className="flex items-center justify-center font-dm text-[14px] text-text-muted" style={{ height: WHEEL_ROW }}>
            pm
          </span>
        </div>
      </div>
    </div>
  )
}

// Fixed height for the fields↔wheel swap area so the card never resizes
// when it switches between them, regardless of which is naturally taller.
const STAY_DATES_HEIGHT = 160
// Both layers (fields and wheel) are always mounted, stacked, and
// crossfaded via opacity — smoother and slower than an instant swap, and
// avoids the pop of mounting/unmounting the wheel outright.
const CROSSFADE_MS = 700

// Timeline (all relative to the visual scrolling into view), one-shot:
//   0                    → fields showing
//   OPEN_MS              → crossfade begins: fields out, wheel in (already on 8:30)
//   OPEN_MS+FADE         → wheel fully visible on 8:30
//   ...+HOLD_830_MS      → value flips to 9:00 (WheelColumn's own 0.7s transition scrolls it there)
//   ...+SCROLL+HOLD_900  → crossfade begins: wheel out, fields in (now showing 9:00 AM)
const START_STAY_OPEN_MS = 700
const WHEEL_SCROLL_MS = 700
const WHEEL_HOLD_830_MS = 700
const WHEEL_HOLD_900_MS = 1000
const START_STAY_SHOW_FINAL_MS = START_STAY_OPEN_MS + CROSSFADE_MS + WHEEL_HOLD_830_MS
const START_STAY_CLOSE_MS = START_STAY_SHOW_FINAL_MS + WHEEL_SCROLL_MS + WHEEL_HOLD_900_MS

function StartStayCollage() {
  const [ref, inView] = useInView<HTMLDivElement>()
  const [picking, setPicking] = useState(false)
  const [showFinal, setShowFinal] = useState(false)

  useEffect(() => {
    if (!inView) return
    const openTimer = setTimeout(() => setPicking(true), START_STAY_OPEN_MS)
    const flipTimer = setTimeout(() => setShowFinal(true), START_STAY_SHOW_FINAL_MS)
    const closeTimer = setTimeout(() => setPicking(false), START_STAY_CLOSE_MS)
    return () => {
      clearTimeout(openTimer)
      clearTimeout(flipTimer)
      clearTimeout(closeTimer)
    }
  }, [inView])

  return (
    <div ref={ref} className="mx-auto w-full max-w-[380px] rounded-[20px] bg-white border border-border-faint px-[18px] py-5">
      <div className="flex items-center gap-4">
        <div className="size-[80px] shrink-0">
          <img src="/how-it-works/step2-marjorie-2.png" alt="" className="size-full object-contain" />
        </div>
        <div>
          <p className="font-outfit font-bold text-[22px] text-text-primary leading-none">Marjorie</p>
          <p className="font-dm text-[14px] text-text-secondary mt-1">Miniature Poodle, Mixed</p>
        </div>
      </div>

      {/* Fixed height so swapping to the wheel and back never resizes the
          card; both layers stay mounted and crossfade via opacity instead
          of an instant conditional swap. */}
      <div className="mt-5 relative overflow-hidden" style={{ height: STAY_DATES_HEIGHT }}>
        <div
          className="absolute inset-0 flex flex-col justify-center gap-3 transition-opacity ease-in-out"
          style={{ transitionDuration: `${CROSSFADE_MS}ms`, opacity: picking ? 0 : 1 }}
        >
          <div>
            <p className="font-dm font-bold text-[12px] text-text-secondary tracking-[0.05em] mb-1.5">START</p>
            <div className="flex gap-2">
              <div className="flex-1 flex items-center justify-between rounded-[12px] border border-border-light px-4 py-3">
                <span className="font-dm text-[16px] text-text-primary">Aug 20, 2026</span>
                <CalendarDays size={18} className="text-text-muted" />
              </div>
              <div className="shrink-0 w-[108px] rounded-[12px] border border-border-light px-4 py-3">
                <span className="font-dm text-[16px] text-text-primary">9:00 AM</span>
              </div>
            </div>
          </div>
          <div>
            <p className="font-dm font-bold text-[12px] text-text-secondary tracking-[0.05em] mb-1.5">END</p>
            <div className="flex gap-2">
              <div className="flex-1 flex items-center justify-between rounded-[12px] border border-border-light px-4 py-3">
                <span className="font-dm text-[16px] text-text-primary">Aug 25, 2026</span>
                <CalendarDays size={18} className="text-text-muted" />
              </div>
              <div className="shrink-0 w-[108px] rounded-[12px] border border-border-light px-4 py-3">
                <span className="font-dm text-[16px] text-text-primary">5:00 PM</span>
              </div>
            </div>
          </div>
        </div>
        <div
          className="absolute inset-0 flex flex-col justify-center transition-opacity ease-in-out"
          style={{ transitionDuration: `${CROSSFADE_MS}ms`, opacity: picking ? 1 : 0 }}
        >
          <TimeWheelDemo showFinal={showFinal} />
        </div>
      </div>

      <Button fullWidth size="lg" className="mt-5 pointer-events-none" tabIndex={-1} aria-hidden="true">
        <CalendarDays size={16} />
        Start a Stay
      </Button>
    </div>
  )
}

function GeneratedTaskRow({
  time,
  title,
  subtitle,
  type,
  divider = true,
}: {
  time: string
  title: string
  subtitle?: string
  type: 'meal' | 'medication' | 'walk' | 'potty'
  divider?: boolean
}) {
  const { icon: Icon, bg } = TASK_TYPE_STYLE[type]
  return (
    <div className={divider ? 'border-b border-border-faint' : ''}>
      <div className="flex items-start gap-3 p-4">
        <span className={`inline-flex items-center justify-center rounded-[16px] size-8 shrink-0 ${bg}`}>
          <Icon size={16} className="text-white" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="font-dm font-bold text-[16px] text-text-primary leading-tight">{title}</p>
          {subtitle && <p className="font-dm text-[14px] text-text-secondary mt-1">{subtitle}</p>}
        </div>
        <span className="font-dm font-bold text-[14px] text-text-muted shrink-0">{time}</span>
      </div>
    </div>
  )
}

// Step 3's TODAY and TOMORROW day cards pop in as a pair once the visual
// scrolls into view — same .pop-in-target/.pop-in mechanism as step 1's
// labels, just two targets instead of three.
// TODAY plays first; TOMORROW's delay (1200ms) starts only after TODAY's
// own 1000ms animation fully finishes, so they read as sequential — "today
// shows up, then tomorrow" — not two things fading in at once. Plays once,
// when the visual first scrolls into view.
const TASKS_GENERATE_SECOND_DELAY_MS = 1200

function TasksGenerateCollage() {
  const [ref, inView] = useInView<HTMLDivElement>()

  return (
    <div
      ref={ref}
      className="mx-auto w-full max-w-[380px] rounded-[20px] bg-white border border-border-faint p-5 flex flex-col gap-3"
    >
      <p className="font-dm font-bold text-[14px] uppercase tracking-[0.03em] text-coral">
        Harry・5 tasks
      </p>

      <div className={`pop-in-target flex flex-col gap-2 ${inView ? 'pop-in' : ''}`}>
        <p className="font-dm text-[14px] text-text-secondary">TODAY</p>
        <div className="rounded-[16px] border border-border-light overflow-hidden">
          <GeneratedTaskRow time="5:00 PM" title="Dinner" subtitle="One cups of dry kibble" type="meal" />
          <GeneratedTaskRow time="8:00 PM" title="Evening Walk" type="walk" divider={false} />
        </div>
      </div>

      <div
        className={`pop-in-target flex flex-col gap-2 ${inView ? 'pop-in' : ''}`}
        style={{ animationDelay: `${TASKS_GENERATE_SECOND_DELAY_MS}ms` }}
      >
        <p className="font-dm text-[14px] text-text-secondary">TOMORROW</p>
        <div className="rounded-[16px] border border-border-light overflow-hidden">
          <GeneratedTaskRow time="8:30 AM" title="Morning Walk" type="walk" />
          <GeneratedTaskRow time="9:00 AM" title="Breakfast" subtitle="One cups of dry kibble" type="meal" />
          <GeneratedTaskRow time="12:00 AM" title="Medication" subtitle="Ear drops" type="medication" divider={false} />
        </div>
      </div>

      <Button fullWidth size="lg" className="mt-2 pointer-events-none" tabIndex={-1} aria-hidden="true">
        Confirm Stay
      </Button>
    </div>
  )
}

// swipe-reveal/swipe-fill (index.css) share a 1.3s delay + 0.6s duration,
// so the row is fully off and the dark-green fill settled at 1.9s — that's
// when the paw-burst celebration (same effect and timing offsets as the
// real app's TaskCard) fires from the checkmark's position. Delay starts
// later, and the post-settle hold is longer, than the other three steps'
// loops — this one has more to read (the peek, then the full commit).
const SWIPE_DELAY_MS = 1300
const SWIPE_DURATION_MS = 600
const SWIPE_SETTLE_MS = SWIPE_DELAY_MS + SWIPE_DURATION_MS
export const PAW_BURST_CONFIGS = [
  { tx: '-20px', ty: '-16px', rot: '-25deg', delay: 0 },
  { tx: '18px', ty: '-18px', rot: '20deg', delay: 70 },
  { tx: '-16px', ty: '18px', rot: '15deg', delay: 140 },
  { tx: '20px', ty: '16px', rot: '-15deg', delay: 40 },
]

// Step 4's first task row — a timeline entry with a connector line down to
// the next row, plus a reveal layer behind it that only the first row's
// swipe exposes; the other two stay put. Every row rests with a pale-green
// peek on the right (matches TaskCard.tsx's resting state for a pending
// task — the content row is inset from the full width, always exposing a
// sliver of the reveal layer and its check icon, not just during a swipe).
// The swiping row's content additionally slides fully off, uncovering a
// dark-green fill, a centered white checkmark, and a paw-print burst.
function CheckOffTaskRow({
  time,
  title,
  subtitle,
  type,
  swipe = false,
  last = false,
}: {
  time: string
  title: string
  subtitle?: string
  type: 'meal' | 'medication' | 'walk' | 'potty'
  swipe?: boolean
  last?: boolean
}) {
  const { icon: Icon, bg } = TASK_TYPE_STYLE[type]
  return (
    <div className="relative h-[72px] rounded-[10px] overflow-hidden">
      <div className="absolute inset-0 rounded-[10px] bg-[#dcfce7] flex items-center justify-end pr-[6px]">
        <CheckCircle2 size={20} className="text-green-vivid" />
      </div>
      {swipe && (
        <div className="swipe-fill absolute inset-0 rounded-[10px] bg-[#166534] flex items-center justify-center">
          <CheckCircle2 size={20} className="text-white" />
          {PAW_BURST_CONFIGS.map((p, i) => (
            <PawPrintFilled
              key={i}
              className="paw-burst absolute text-white"
              size={16}
              style={
                {
                  '--tx': p.tx,
                  '--ty': p.ty,
                  '--rot': p.rot,
                  animationDelay: `${SWIPE_SETTLE_MS + p.delay}ms`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
      <div
        className={`relative bg-white flex gap-3 p-2 h-full w-[calc(100%-32px)] rounded-[10px] ${swipe ? 'swipe-reveal' : ''}`}
      >
        <span className="font-dm font-bold text-[14px] text-text-primary shrink-0 pt-1">{time}</span>
        <div className="flex flex-col items-center shrink-0">
          <span className={`inline-flex items-center justify-center rounded-[16px] size-8 shrink-0 ${bg}`}>
            <Icon size={16} className="text-white" />
          </span>
          {!last && <span className="flex-1 w-0.5 bg-border-faint rounded mt-1" />}
        </div>
        <div className="flex-1 min-w-0 pt-0.5">
          <p className="font-dm font-bold text-[16px] text-text-primary leading-tight">{title}</p>
          {subtitle && <p className="font-dm text-[14px] text-text-secondary mt-0.5">{subtitle}</p>}
        </div>
      </div>
    </div>
  )
}

// The real app removes a task from the list 1100ms after the swipe commits
// (src/components/TaskCard.tsx's commitSwipe: the paw-burst celebration
// plays out, then onDone fires) — matched here so the row collapses out of
// the list at the same beat, instead of just sitting there checked off.
const TASK_REMOVE_DELAY_MS = SWIPE_SETTLE_MS + 1100

const CHECK_OFF_ROW_HEIGHT = 72
const CHECK_OFF_ROW_GAP = 12
// Only this many rows are ever visible at once — the 4th task starts
// parked in the slot just past the bottom, clipped by the card's own
// overflow-hidden, and slides up into view once the first task's spot
// opens up (same slot math handles both moves).
const CHECK_OFF_VISIBLE_ROWS = 3
const CHECK_OFF_TASKS = [
  { key: 'walk', time: '7:00 AM', title: 'Morning Walk', subtitle: 'Take him to the large dog park', type: 'walk' as const },
  {
    key: 'meal',
    time: '7:30 AM',
    title: 'Breakfast',
    subtitle: '1/2 cup kibble with 1 tsp probiotic powder',
    type: 'meal' as const,
  },
  { key: 'potty', time: '11:00 AM', title: 'Potty Break', type: 'potty' as const },
  {
    key: 'afternoon-walk',
    time: '3:00 AM',
    title: 'Afternoon Walk',
    subtitle: 'a short 10–15 minute walk',
    type: 'walk' as const,
  },
]

// Step 4: the first task row auto-swipes left once the visual scrolls into
// view, revealing the "Done" background — a one-shot demo of the app's
// real swipe-to-complete gesture (src/components/TaskCard.tsx), not the
// live drag-driven component itself. It's then removed from the list,
// same as a real completed task.
function CheckOffCollage() {
  const [ref, inView] = useInView<HTMLDivElement>()
  const [taskGone, setTaskGone] = useState(false)

  useEffect(() => {
    if (!inView) return
    const t = setTimeout(() => setTaskGone(true), TASK_REMOVE_DELAY_MS)
    return () => clearTimeout(t)
  }, [inView])

  return (
    <div ref={ref} className="mx-auto w-full max-w-[380px] rounded-[20px] bg-white border border-border-faint overflow-hidden">
      <div className="px-6 pt-6 pb-3">
        <p className="font-dm font-bold text-[12px] uppercase tracking-[0.05em] text-coral">
          {formatTodayHeading()}
        </p>
        <div className="flex items-center justify-between mt-1">
          <p className="font-outfit font-bold text-[40px] text-blue-task leading-none">Today</p>
          <CalendarDays size={18} className="text-blue-task shrink-0" />
        </div>
      </div>
      <div className="px-6 pb-4">
        <div className="inline-flex items-center gap-2.5 rounded-full border border-border-light pl-1.5 pr-4 py-1.5">
          <img src="/how-it-works/step5-rusty.png" alt="" className="size-9 rounded-full object-cover" />
          <div>
            <p className="font-dm font-bold text-[14px] text-text-primary leading-none">Rusty</p>
            <p className="font-dm text-[12px] text-text-secondary mt-1">Until Aug 25</p>
          </div>
        </div>
      </div>
      {/* Fixed height (3 visible rows + gaps) so the card never resizes —
          rows 2 and 3 slide up into the freed slot once the first task
          fades out, and the 4th task slides up from just below the
          card's own overflow-hidden edge into the newly-freed last slot. */}
      <div
        className="relative overflow-hidden"
        style={{
          height:
            CHECK_OFF_ROW_HEIGHT * CHECK_OFF_VISIBLE_ROWS + CHECK_OFF_ROW_GAP * (CHECK_OFF_VISIBLE_ROWS - 1) + 24,
        }}
      >
        {CHECK_OFF_TASKS.map((task, i) => {
          const isFirst = i === 0
          const slot = taskGone && !isFirst ? i - 1 : i
          return (
            <div
              key={task.key}
              className={`absolute inset-x-6 transition-all duration-500 ease-in-out ${
                isFirst && taskGone ? 'opacity-0 pointer-events-none' : 'opacity-100'
              }`}
              style={{ top: slot * (CHECK_OFF_ROW_HEIGHT + CHECK_OFF_ROW_GAP) }}
            >
              <CheckOffTaskRow
                time={task.time}
                title={task.title}
                subtitle={task.subtitle}
                type={task.type}
                swipe={isFirst ? inView : false}
                last={i === CHECK_OFF_TASKS.length - 1}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}

// Step 4's notification stack (Figma "Notification" components, node-ids
// 117:1691, 117:1670, 117:1699 — the three actually stacked together in
// the file, at identical 328.04×58.99 dimensions): three push-notification
// banners that start tucked into a slightly rotated, offset stack — like a
// pile of notices — then settle into a plain vertical list once the
// visual scrolls into view. Card size is kept exactly as designed, not
// stretched to the surrounding card's width.
const NOTIFICATIONS = [
  {
    id: 'luna',
    photo: '/how-it-works/step4-luna.png',
    message: "Don't forget, it's time for Luna's walk 🐾",
    time: '3m ago',
  },
  {
    id: 'puffin',
    photo: '/how-it-works/step4-puffin.png',
    message: "Puffin's breakfast time is coming up 🥣",
    time: '12m ago',
  },
  {
    id: 'poppy',
    photo: '/how-it-works/step4-poppy.png',
    message: 'Poppy might need a potty break soon 🚽',
    time: '25m ago',
  },
]
const NOTIFICATION_CARD_WIDTH = 306
// Height isn't fixed — the card sizes to its content (image + padding).
// This is that natural height (2.5rem/40px image + 12px vertical padding
// on each side), reused only for spacing the stack, not applied directly.
const NOTIFICATION_CARD_HEIGHT = 64
const NOTIFICATION_GAP = 10
const NOTIFICATION_SETTLE_DELAY_MS = 600

function NotificationCard({ n }: { n: (typeof NOTIFICATIONS)[number] }) {
  return (
    <div
      className="flex items-start gap-3 rounded-[20px] border border-border-light bg-white p-3"
      style={{ width: NOTIFICATION_CARD_WIDTH }}
    >
      <img src={n.photo} alt="" className="w-10 h-10 rounded-[8px] object-cover shrink-0" />
      <p className="flex-1 min-w-0 font-dm font-medium text-[14px] text-text-primary leading-snug">{n.message}</p>
      <span className="shrink-0 font-dm text-[12px] text-text-muted">{n.time}</span>
    </div>
  )
}

// Scales the whole stack up uniformly (text, image, padding, radius, gaps
// included) via a CSS transform on an unscaled inner wrapper, rather than
// recalculating every pixel value — guarantees the enlarged version stays
// exactly proportional to the 306px-wide design.
const NOTIFICATION_SCALE = 1.5 * 0.8

function NotificationStackCollage() {
  const [ref, inView] = useInView<HTMLDivElement>()
  const [settled, setSettled] = useState(false)

  useEffect(() => {
    if (!inView) return
    const t = setTimeout(() => setSettled(true), NOTIFICATION_SETTLE_DELAY_MS)
    return () => clearTimeout(t)
  }, [inView])

  const baseWidth = NOTIFICATION_CARD_WIDTH
  const baseHeight = NOTIFICATION_CARD_HEIGHT * NOTIFICATIONS.length + NOTIFICATION_GAP * (NOTIFICATIONS.length - 1)

  return (
    <div
      ref={ref}
      className="relative mx-auto"
      style={{ width: baseWidth * NOTIFICATION_SCALE, height: baseHeight * NOTIFICATION_SCALE }}
    >
      <div
        className="relative"
        style={{ width: baseWidth, height: baseHeight, transform: `scale(${NOTIFICATION_SCALE})`, transformOrigin: 'top left' }}
      >
        {NOTIFICATIONS.map((n, i) => (
          <div
            key={n.id}
            className="absolute inset-x-0 transition-all ease-out"
            style={{
              top: settled ? i * (NOTIFICATION_CARD_HEIGHT + NOTIFICATION_GAP) : i * 8,
              transform: settled ? 'none' : `scale(${1 - i * 0.03}) rotate(${i % 2 === 0 ? -2 : 2}deg)`,
              transitionDuration: '700ms',
              transitionDelay: `${i * 100}ms`,
              zIndex: NOTIFICATIONS.length - i,
            }}
          >
            <NotificationCard n={n} />
          </div>
        ))}
      </div>
    </div>
  )
}

const ALT_STEPS = [
  {
    title: 'Add the dog',
    body: 'Breed, size, owner contact, and the care notes you actually need at 6am: food, meds, behaviour, emergencies.',
    Visual: AddDogPhotoCollage,
  },
  {
    title: 'Start a stay',
    body: 'Pick the dates. Their regular daily schedule comes along with them. Rover synced to Google Calendar? HeyPup spots the booking and asks if you want to start the stay.',
    Visual: StartStayCollage,
  },
  {
    title: 'Tasks generate',
    body: 'Every meal, med, and walk for the whole stay, laid out on a timeline and grouped by dog.',
    Visual: TasksGenerateCollage,
  },
  {
    title: 'Reminders find you',
    body: "A push notification for each task, timed to the schedule. Add HeyPup to your home screen first — that's what turns notifications on your phone.",
    Visual: NotificationStackCollage,
  },
  {
    title: 'Check off as you go',
    body: 'One tap per task, one hand, mid-shift. Skip or reschedule when the day moves.',
    Visual: CheckOffCollage,
  },
]

const FEATURES = [
  {
    Icon: PawPrint,
    title: 'Grouped by dog',
    body: 'Every task lives under the dog it’s for, even with three overlapping stays, so nothing gets crossed with the wrong bowl.',
  },
  {
    Icon: Bell,
    title: 'Reminders that find you',
    body: 'A push notification for each task, timed to the schedule, so a med window doesn’t slip by while you’re heads-down at work. Add HeyPup to your home screen to get them.',
  },
  {
    Icon: CalendarDays,
    title: 'Calendar sync, optional',
    body: 'Bookings come in from Rover, care tasks go out to their own calendar. Connect it below, or skip it entirely.',
  },
  {
    Icon: CheckCircle2,
    title: 'One tap, one hand',
    body: 'Built for checking things off standing in a kitchen with a leash in one hand, not sitting down to plan.',
  },
]

const FAQS = [
  {
    q: 'Is HeyPup a mobile app I need to download?',
    a: "No. HeyPup is a web app. Open it in your phone's browser, no App Store and nothing to install. Add it to your home screen for one-tap access, and if you want reminders, that step is required, not optional.",
  },
  {
    q: 'How many dogs can I track at once?',
    a: 'As many as you’re actually sitting. Tasks are grouped by dog, so a house full of concurrent stays stays scannable instead of turning into one long list.',
  },
  {
    q: 'Does HeyPup send reminders?',
    a: 'Yes. Each task can send a push notification at its scheduled time, so a meal or a med window doesn’t slip by while you’re heads-down at work. Reminders only work once HeyPup is added to your home screen, so do that first if you want them.',
  },
  {
    q: 'Do I need to connect Google Calendar?',
    a: 'No, calendar sync is optional. HeyPup works fully with tasks generated straight from a dog’s care schedule; connecting Google just saves you from re-typing bookings.',
  },
  {
    q: 'What happens to my Google access if I disconnect?',
    a: 'Disconnecting in Settings deletes the access HeyPup was given, and you can also revoke it directly from your Google Account at any time.',
  },
  {
    q: 'Is it free?',
    a: "Free while HeyPup is finding its feet. Bring your own dogs, no card required.",
  },
]

/** "Without" half of the comparison: the pile a sitter digs through today —
 *  chat bubbles, a search, a long PDF, a sticky note, a question still
 *  waiting on the owner. Scattered and tilted on purpose; positions are in
 *  % so the pile holds together from phone width up. */
function MessCollage() {
  return (
    <div className="relative h-[440px] sm:h-[520px] bg-card overflow-hidden" aria-hidden="true">
      <p className="absolute left-[6%] top-[6%] max-w-[60%] sm:max-w-[46%] rotate-[4deg] rounded-[16px] rounded-bl-[4px] bg-white px-3.5 py-2.5 font-dm text-[14px] text-text-secondary leading-snug">
        she eats around 7? or 7:30 on weekends, sometimes 8 lol
      </p>

      <div className="absolute right-[6%] top-[24%] sm:top-[8%] rotate-[-5deg] flex items-center gap-2 rounded-full bg-white px-3.5 py-2.5">
        <Search size={16} className="text-text-muted shrink-0" />
        <span className="font-dm font-bold text-[14px] text-text-secondary whitespace-nowrap">
          breakfast · 23 results
        </span>
      </div>

      <div className="absolute left-[8%] sm:left-[44%] top-[40%] sm:top-[28%] rotate-[6deg] flex items-center gap-2.5 rounded-[12px] bg-white px-3.5 py-3">
        <FileText size={20} className="text-text-muted shrink-0" />
        <span>
          <span className="block font-dm font-bold text-[14px] text-text-primary whitespace-nowrap">
            Marjorie_care_FINAL_v3.pdf
          </span>
          <span className="block font-dm text-[12px] text-text-muted">Page 1 of 14</span>
        </span>
      </div>

      {/* Sticky note — the one off-palette prop, kept to a pale yellow so it
          reads as paper, not as a new accent color. */}
      <p className="absolute left-[6%] top-[60%] sm:top-[42%] w-[168px] rotate-[-8deg] bg-amber-100 p-5 font-outfit font-semibold text-[20px] text-text-primary leading-tight">
        breakfast 7??
        <br />
        ask about chicken!!
      </p>

      <div className="absolute right-[5%] top-[64%] sm:top-[56%] max-w-[52%] sm:max-w-[42%] rotate-[3deg] flex flex-col items-end gap-1.5">
        <p className="rounded-[16px] rounded-br-[4px] bg-text-secondary px-3.5 py-2.5 font-dm text-[14px] text-white leading-snug">
          Sorry, one more question — is she allergic to anything?
        </p>
        <span className="font-dm text-[12px] text-text-muted">Delivered · no reply yet</span>
      </div>

      <span className="absolute right-[6%] top-[3%] sm:right-auto sm:top-auto sm:left-[10%] sm:bottom-[5%] rotate-[-4deg] rounded-full bg-coral px-3 py-1.5 font-dm font-bold text-[14px] text-white">
        12 unread
      </span>
    </div>
  )
}

/** "With" half: the same answers, already on one dog card. Uses the
 *  task-type colors so meal/meds read the way they do in the app. */
function DogCardMock() {
  const rows = [
    { Icon: TASK_TYPE_STYLE.meal.icon, bg: TASK_TYPE_STYLE.meal.bg, label: 'Breakfast', value: '7:00 AM' },
    { Icon: TASK_TYPE_STYLE.medication.icon, bg: TASK_TYPE_STYLE.medication.bg, label: 'Allergy pill', value: 'With dinner' },
  ]
  return (
    <div className="w-full max-w-[360px] rounded-[16px] bg-white p-4 flex flex-col gap-3 text-left">
      {/* Photo is round inside the round avatar (Shape Match Rule) */}
      <div className="flex items-center gap-3">
        <span className="size-12 rounded-full bg-card overflow-hidden shrink-0">
          <img src="/how-it-works/step2-marjorie-2.png" alt="" className="size-full object-cover" />
        </span>
        <span>
          <span className="block font-outfit font-bold text-[18px] text-text-primary leading-tight">
            Marjorie
          </span>
          <span className="block font-dm text-[14px] text-text-muted">Staying Fri – Mon</span>
        </span>
      </div>

      <div className="flex items-center gap-2 rounded-[12px] bg-coral-soft px-3.5 py-2.5">
        <AlertTriangle size={16} className="text-coral-deep shrink-0" />
        <span className="font-dm font-bold text-[14px] text-text-primary">Allergic to chicken</span>
      </div>

      {rows.map(({ Icon, bg, label, value }) => (
        <div key={label} className="flex items-center gap-3">
          <span className={`size-8 rounded-full ${bg} flex items-center justify-center shrink-0`}>
            <Icon size={16} className="text-white" />
          </span>
          <span className="font-dm font-bold text-[14px] text-text-primary">{label}</span>
          <span className="font-dm text-[14px] text-text-secondary ml-auto">{value}</span>
        </div>
      ))}
    </div>
  )
}

/** The mess-vs-one-card visual (Figma pattern D), shared by the standalone
 *  Without/With section and the combined problem section. */
function WithoutWithVisual({ className = '' }: { className?: string }) {
  return (
    <div className={`relative grid lg:grid-cols-2 rounded-[32px] overflow-hidden ${className}`}>
      <MessCollage />
      <div className="h-[440px] sm:h-[520px] bg-cobalt flex flex-col items-center justify-center gap-5 px-6">
        <DogCardMock />
        <p className="font-dm font-bold text-[18px] text-white text-center">
          Everything about Marjorie, on one card.
        </p>
      </div>
      <span
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 size-16 sm:size-[72px] rounded-full bg-white flex items-center justify-center font-outfit font-bold text-[24px] text-cobalt"
      >
        vs
      </span>
    </div>
  )
}

function WithoutWithCaptions({ className = '', onColor = false }: { className?: string; onColor?: boolean }) {
  const body = onColor ? 'text-white/90' : 'text-text-secondary'
  const strong = onColor ? 'text-white' : 'text-text-primary'
  return (
    <div className={`grid gap-6 lg:grid-cols-2 ${className}`}>
      <p className={`font-dm text-[18px] ${body} leading-relaxed max-w-[46ch]`}>
        <span className={`font-bold ${strong}`}>Without HeyPup,</span> you’re scrolling
        chat history and a long PDF to find what time their meal was. Does she have an
        allergy? You might even need to ask the owner again.
      </p>
      <p className={`font-dm text-[18px] ${body} leading-relaxed max-w-[46ch]`}>
        <span className={`font-bold ${strong}`}>With HeyPup,</span> meal times,
        allergies, and meds live on each dog’s profile and turn into reminders on their own.
        The answer is one tap away, not one text away.
      </p>
    </div>
  )
}

/** "The problem" as one beat on the coral band: the problem in words, then
 *  three looping "without HeyPup" scenes of hunting for one answer. */
function CombinedProblemSection() {
  return (
    <section className="border-t border-border-faint bg-coral">
      <div className="mx-auto max-w-[1100px] px-6 py-20">
        <div className="max-w-[760px] mx-auto text-center">
          <p className="font-dm font-bold text-[12px] uppercase tracking-wide text-white/80">
            The problem
          </p>
          <h2
            className="font-outfit font-bold text-white text-[clamp(2rem,5vw,3.25rem)] leading-[1.1] tracking-[-0.02em] mt-3"
            style={{ textWrap: 'balance' }}
          >
            Every dog runs on its own clock, and yours doesn't stop for it.
          </h2>
          <p className="font-dm text-[18px] text-white/90 leading-relaxed mt-6 max-w-[60ch] mx-auto">
            One wants breakfast at seven. Another needs a thyroid pill at noon,{' '}
            <em className="not-italic font-bold text-white">exactly</em> at noon. Multiply that by
            three dogs, and the answers are buried in chat threads and a 14‑page PDF, or still in
            the owner's head.
          </p>
        </div>
        <p className="font-dm font-bold text-[16px] text-white text-center mt-14">
          Without HeyPup, finding one answer looks like this:
        </p>
        <ProblemLoops className="mt-8" />
      </div>
    </section>
  )
}

// ── Scatter-to-center closing CTA ─────────────────────────────────────────
// Placeholder dog circles start scattered across (and partly off) the
// screen, then gather into a ring around the copy as the visitor scrolls.
// Each circle moves along its own angle from the center, outer → inner, so
// none ever crosses the copy on its way in.

/** Deterministic 0–1 "random", so the scatter is identical on every visit. */
function seeded(n: number) {
  const x = Math.sin(n * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

// Solid tints only: circles spill out over the white section above, where
// see-through whites would vanish.
const SCATTER_TINTS = ['bg-[#5b74e8]', 'bg-coral', 'bg-cobalt-soft', 'bg-coral-soft', 'bg-[#8fa2f2]']
const SCATTER_COUNT = 28
const SCATTER_DOGS = Array.from({ length: SCATTER_COUNT }, (_, i) => {
  const angle = (i / SCATTER_COUNT) * Math.PI * 2 + (seeded(i) - 0.5) * 0.35
  return {
    cos: Math.cos(angle),
    sin: Math.sin(angle),
    // Start: 0.9–1.6 × half the viewport, so many begin partly off-screen
    // and the gathering travels a long way.
    from: 0.9 + seeded(i + 40) * 0.7,
    // End: every third circle sits on a wider outer ring. The ring bulges
    // out at the diagonals (|sin 2θ|) so it clears the copy block's corners,
    // not just its sides — a plain ellipse cuts into the headline there.
    to: (i % 3 === 0 ? 1.32 : 1) * (1 + 0.24 * Math.abs(Math.sin(2 * angle))),
    size: 56 + Math.round(seeded(i + 80) * 32) * 2, // even px, 56–120
    tint: SCATTER_TINTS[i % SCATTER_TINTS.length],
    spin: Math.round((seeded(i + 120) - 0.5) * 40),
  }
})

function ScatterCtaSection() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const [reduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  // Scroll progress through the tall section → --p (0 scattered, 1 gathered),
  // written straight to the stage's style so React doesn't re-render per frame.
  useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    if (!section || !stage) return
    if (reduced) {
      stage.style.setProperty('--p', '1')
      return
    }
    let frame = 0
    const update = () => {
      frame = 0
      const rect = section.getBoundingClientRect()
      const travel = section.offsetHeight - window.innerHeight
      const raw = Math.min(1, Math.max(0, -rect.top / travel))
      const eased = 1 - Math.pow(1 - raw, 3)
      stage.style.setProperty('--p', eased.toFixed(4))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [reduced])

  return (
    // Tall section + sticky stage: the extra height is the scroll distance
    // the gathering plays over. Reduced motion skips it and shows the end.
    // overflow-x-clip (not hidden) trims sideways spill without becoming a
    // scroll container, so the sticky stage still works and circles can
    // spill up over the section above before they gather.
    <section ref={sectionRef} className={`relative bg-cobalt overflow-x-clip ${reduced ? '' : 'h-[240vh]'}`}>
      <div
        ref={stageRef}
        className="sticky top-0 h-[100svh] min-h-[600px] flex items-center justify-center"
        style={
          {
            '--p': 0,
            // Ring radii: clear of the copy block at every width.
            '--rx': 'min(400px, 46vw)',
            '--ry': 'min(240px, 34vh)',
          } as React.CSSProperties
        }
      >
        {SCATTER_DOGS.map((d, i) => (
          <span
            key={i}
            aria-hidden="true"
            className={`absolute left-1/2 top-1/2 rounded-full pointer-events-none will-change-transform ${d.tint}`}
            style={{
              width: `min(${d.size}px, ${(d.size * 0.16).toFixed(1)}vw)`,
              height: `min(${d.size}px, ${(d.size * 0.16).toFixed(1)}vw)`,
              transform: [
                'translate(-50%, -50%)',
                `translate(calc(var(--p) * ${(d.cos * d.to).toFixed(3)} * var(--rx) + (1 - var(--p)) * ${(d.cos * d.from).toFixed(3)} * 50vw),`,
                `calc(var(--p) * ${(d.sin * d.to).toFixed(3)} * var(--ry) + (1 - var(--p)) * ${(d.sin * d.from).toFixed(3)} * 50vh))`,
                `rotate(calc((1 - var(--p)) * ${d.spin}deg))`,
                // Slightly smaller while far away, full size once gathered.
                'scale(calc(0.7 + var(--p) * 0.3))',
              ].join(' '),
            }}
          />
        ))}

        <div className="relative z-10 px-6 text-center max-w-[280px] sm:max-w-[640px]">
          <h2
            className="font-outfit font-bold text-white text-[clamp(2.25rem,6vw,4rem)] leading-[1.05] tracking-[-0.02em]"
            style={{ textWrap: 'balance' }}
          >
            Zero missed meals. Zero missed meds.
          </h2>
          <p className="font-dm text-[18px] text-white/90 leading-relaxed mt-5">
            Free to use while HeyPup is finding its feet. Bring your own dogs.
          </p>
          <a
            href={APP_URL}
            className="inline-flex items-center gap-2 rounded-full bg-coral px-7 py-4 font-dm font-bold text-[16px] text-white mt-8 hover:bg-coral-deep transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Open HeyPup
            <ArrowRight size={18} />
          </a>
        </div>
      </div>
    </section>
  )
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-border-faint last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-4 py-5 text-left"
      >
        <span className="font-outfit font-bold text-[18px] text-text-primary leading-snug">{q}</span>
        <ChevronDown
          size={18}
          className={`shrink-0 text-cobalt transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      <div
        className={`grid transition-[grid-template-rows] duration-300 ease-out ${
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        }`}
      >
        <div className="overflow-hidden">
          <p className="font-dm text-[16px] text-text-secondary leading-relaxed pb-5 max-w-[60ch]">{a}</p>
        </div>
      </div>
    </div>
  )
}

/** Options for the alternate hero directions (/about-d, /about-e), so they
 *  share every section below the hero: `hero` swaps out the top section;
 *  `combinedProblem` merges "The problem" and "Without vs. with" into one
 *  coral section; `scatterCta` swaps the closing CTA for the scroll-driven
 *  one where scattered dog circles gather around the copy. */
// ── Card-sized step visuals (horizontal How it works) ─────────────────────
// Concept-level portrait visuals for steps 1 and 3, borrowing the real
// app's look but trimmed to the one idea each step is about. Both are fluid
// width so FitVisual only has to scale them for height.

const DOG_NOTES = [
  {
    name: 'Merline',
    breed: 'Golden Retriever',
    photo: '/how-it-works/step1-merline.png',
    note: 'Allergic to chicken',
    Icon: ShieldAlert,
    bg: 'bg-coral',
  },
  {
    name: 'George',
    breed: 'West Highland Terrier',
    photo: '/how-it-works/step1-george.png',
    note: 'Not friendly with big dogs',
    Icon: AlertTriangle,
    bg: 'bg-text-primary',
  },
  {
    name: 'Nino',
    breed: 'Pomeranian Mix',
    photo: '/how-it-works/step1-nino-2.png',
    note: 'Thyroid pill at noon',
    Icon: Pill,
    bg: 'bg-purple-task',
  },
]
const DOG_NOTES_STAGGER_MS = 350

/** Step 1: three dogs, each with the one note you can't forget. */
function AddDogProfileCard() {
  const [ref, inView] = useInView<HTMLDivElement>()
  return (
    <div ref={ref} className="flex flex-col gap-4">
      {DOG_NOTES.map(({ name, breed, photo, note, Icon, bg }, i) => (
        <div
          key={name}
          className={`pop-in-target ${inView ? 'pop-in' : ''} ${i === 1 ? 'pl-8' : 'pr-8'}`}
          style={{ animationDelay: `${i * DOG_NOTES_STAGGER_MS}ms` }}
        >
          {/* Concentric corners: 26 = photo 12 + padding 14. */}
          <div className="bg-white border border-border-light rounded-[26px] p-3.5 flex gap-4 items-center">
            <img src={photo} alt="" className="size-16 rounded-[12px] object-cover shrink-0" />
            <div className="min-w-0">
              <p className="font-outfit font-semibold text-[18px] text-text-primary leading-tight">{name}</p>
              <p className="font-dm text-[12px] leading-tight text-text-secondary">{breed}</p>
              <div className="inline-flex items-center gap-1.5 mt-2">
                <span className={`size-5 rounded-full flex items-center justify-center shrink-0 ${bg}`}>
                  <Icon size={12} className="text-white" />
                </span>
                <span className="font-dm font-bold text-[14px] text-text-primary leading-tight">{note}</span>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

const PAIR = {
  merline: '/how-it-works/step1-merline.png',
  george: '/how-it-works/step1-george.png',
}
const PAIR_TASKS: {
  time: string
  title: string
  type: 'meal' | 'medication' | 'walk'
  only?: 'Merline'
}[] = [
  { time: '7:00 AM', title: 'Breakfast', type: 'meal' },
  { time: '12:00 PM', title: 'Thyroid pill', type: 'medication', only: 'Merline' },
  { time: '5:00 PM', title: 'Walk', type: 'walk' },
  { time: '6:00 PM', title: 'Dinner', type: 'meal' },
]
const PAIR_ROW_STAGGER_MS = 220

/** Step 3: one stay, two dogs. Shared tasks carry both faces; the pill
 *  is Merline's alone. */
function TasksByDogCard() {
  const [ref, inView] = useInView<HTMLDivElement>()
  return (
    <div ref={ref} className="rounded-[20px] bg-white border border-border-faint p-5">
      <div className="flex items-center gap-3">
        <div className="flex -space-x-3">
          <img src={PAIR.merline} alt="" className="size-10 rounded-full object-cover border-2 border-white" />
          <img src={PAIR.george} alt="" className="size-10 rounded-full object-cover border-2 border-white" />
        </div>
        <div>
          <p className="font-outfit font-bold text-[18px] text-text-primary leading-tight">Merline & George</p>
          <p className="font-dm text-[12px] text-text-secondary">Aug 20 – 25</p>
        </div>
      </div>

      <div className="flex flex-col gap-2 mt-5">
        {PAIR_TASKS.map((t, i) => {
          const { icon: Icon, bg } = TASK_TYPE_STYLE[t.type]
          return (
            <div
              key={t.title}
              className={`pop-in-target ${inView ? 'pop-in' : ''}`}
              style={{ animationDelay: `${i * PAIR_ROW_STAGGER_MS}ms` }}
            >
              <div
                className={`flex items-center gap-3 rounded-[14px] px-3 py-3 ${
                  t.only ? 'bg-[#f3e8ff]' : 'bg-[#f7f7f5]'
                }`}
              >
                <span className={`size-8 rounded-full flex items-center justify-center shrink-0 ${bg}`}>
                  <Icon size={16} className="text-white" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-dm font-bold text-[16px] text-text-primary leading-tight">{t.title}</p>
                  <p className="font-dm text-[12px] text-text-secondary mt-0.5">
                    {t.time}
                    {t.only && <span className="font-bold text-purple-task"> · {t.only} only</span>}
                  </p>
                </div>
                {t.only ? (
                  <img src={PAIR.merline} alt="" className="size-8 rounded-full object-cover shrink-0" />
                ) : (
                  <div className="flex -space-x-2 shrink-0">
                    <img src={PAIR.merline} alt="" className="size-8 rounded-full object-cover border-2 border-[#f7f7f5]" />
                    <img src={PAIR.george} alt="" className="size-8 rounded-full object-cover border-2 border-[#f7f7f5]" />
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** The steps as the horizontal cards show them: steps 1 and 3 swap in the
 *  card-sized visuals above; the rest reuse the original collages. */
const H_STEPS = ALT_STEPS.map((s, i) =>
  i === 0
    ? { ...s, Visual: AddDogProfileCard, fluid: true }
    : i === 2
      ? { ...s, Visual: TasksByDogCard, fluid: true }
      : { ...s, fluid: false },
)

// ── How it works, horizontal cards (Figma 475:1929) ───────────────────────
// Letters-style: on desktop the section pins while you scroll and the
// vertical scroll drives the card track sideways. The active card turns
// cobalt and lifts; the rest stay white. Under the track, a dog walks along a
// dotted leash line, leaving a paw print at each step. On phones (and with
// reduced motion) it's a plain swipeable row with scroll-snap instead.

const H_CARD_WIDTH = 420
const H_CARD_GAP = 24
const H_STEPS_TOTAL = ALT_STEPS.length

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setMatches(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query])
  return matches
}

/** Lays a step visual out at its natural 400px width, then scales it down
 *  to fit the card's panel, so every collage is shown whole (which also
 *  keeps its "almost fully on screen" entrance trigger reachable). */
function FitVisual({ children, fluid = false }: { children: React.ReactNode; fluid?: boolean }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const box = boxRef.current
    const inner = innerRef.current
    if (!box || !inner) return
    const fit = () => {
      const s = Math.min(
        // A fluid visual already takes the panel's width; only height can overflow.
        fluid ? 1 : (box.clientWidth - 48) / inner.offsetWidth,
        (box.clientHeight - 48) / inner.offsetHeight,
        1,
      )
      setScale(s > 0 ? s : 1)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(box)
    ro.observe(inner)
    return () => ro.disconnect()
  }, [fluid])

  return (
    <div ref={boxRef} className="relative flex-1 min-h-0 overflow-hidden flex items-center justify-center">
      <div ref={innerRef} className={fluid ? 'w-full max-w-[400px] px-4 sm:px-6' : 'w-[400px] shrink-0'} style={{ transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  )
}

function StepCard({ i, active }: { i: number; active: boolean }) {
  const step = H_STEPS[i]
  // The visual waits for its card to be highlighted, then stays shown.
  // Each new highlight remounts it so the animation plays again.
  const [played, setPlayed] = useState(active)
  const [playKey, setPlayKey] = useState(0)
  useEffect(() => {
    if (!active) return
    setPlayed(true)
    setPlayKey((k) => k + 1)
  }, [active])
  return (
    <div
      className={`shrink-0 flex flex-col rounded-[28px] overflow-hidden transition-[background-color,transform,border-color] duration-500 ease-out ${
        active
          ? 'bg-cobalt border-2 border-cobalt lg:-translate-y-3 lg:scale-[1.03]'
          : 'bg-white border-2 border-border-faint'
      }`}
      style={{ width: `min(${H_CARD_WIDTH}px, 84vw)`, height: 'var(--hcard-h)' }}
      aria-current={active ? 'step' : undefined}
    >
      <div className="px-6 pt-6 pb-4 sm:px-8 sm:pt-8">
        <div className="flex items-center gap-4">
          <p
            className={`font-outfit font-bold text-[28px] sm:text-[32px] leading-[1.05] tracking-[-0.02em] transition-colors duration-500 ${
              active ? 'text-white' : 'text-text-primary'
            }`}
          >
            {i + 1}. {step.title}
          </p>
        </div>
        <p
          className={`font-dm text-[16px] leading-relaxed mt-3 transition-colors duration-500 ${
            active ? 'text-white/90' : 'text-text-secondary'
          }`}
          style={{ textWrap: 'pretty' }}
        >
          {step.body}
        </p>
      </div>
      <div
        className={`flex-1 min-h-0 flex flex-col mx-3 mb-3 rounded-[20px] transition-colors duration-500 ${
          active ? 'bg-white' : 'bg-card'
        }`}
      >
        <StepActiveContext.Provider value={played}>
          <FitVisual key={playKey} fluid={step.fluid}>
            <step.Visual />
          </FitVisual>
        </StepActiveContext.Provider>
      </div>
    </div>
  )
}

function HowItWorksCards() {
  const pinned = useMediaQuery('(min-width: 1024px) and (prefers-reduced-motion: no-preference)')
  const sectionRef = useRef<HTMLDivElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(0)

  const active = Math.round(progress * (H_STEPS_TOTAL - 1))

  // Pinned: vertical scroll through the tall section → track translateX.
  useEffect(() => {
    if (!pinned) return
    let raf = 0
    const update = () => {
      raf = 0
      const section = sectionRef.current
      const viewport = viewportRef.current
      const track = trackRef.current
      if (!section || !viewport || !track) return
      const range = section.offsetHeight - window.innerHeight
      const p = range > 0 ? Math.min(Math.max(-section.getBoundingClientRect().top / range, 0), 1) : 0
      // Keep sliding until the last card sits in the middle of the screen,
      // not just until it touches the right edge.
      const last = track.lastElementChild as HTMLElement | null
      const maxShift = last
        ? Math.max(last.offsetLeft + last.offsetWidth / 2 - viewport.clientWidth / 2, 0)
        : 0
      track.style.transform = `translate3d(${-p * maxShift}px,0,0)`
      setProgress(p)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (trackRef.current) trackRef.current.style.transform = ''
    }
  }, [pinned])

  // Swipe row: native horizontal scroll → progress.
  useEffect(() => {
    if (pinned) return
    const viewport = viewportRef.current
    if (!viewport) return
    const onScroll = () => {
      const max = viewport.scrollWidth - viewport.clientWidth
      setProgress(max > 0 ? viewport.scrollLeft / max : 0)
    }
    onScroll()
    viewport.addEventListener('scroll', onScroll, { passive: true })
    return () => viewport.removeEventListener('scroll', onScroll)
  }, [pinned])

  return (
    <section id="how-it-works" className="relative border-t border-border-faint">
      {/* The heading scrolls past normally; only the cards pin, so they get
          the whole screen height to themselves. */}
      <div className={`mx-auto w-full max-w-[1180px] px-6 ${pinned ? 'pt-24 pb-4' : 'pt-20'}`}>
        <p className="font-dm font-bold text-[12px] uppercase tracking-wide text-coral">How it works</p>
        <h2 className="max-w-[640px] font-outfit font-bold text-cobalt text-[clamp(2rem,3.6vw,2.75rem)] leading-tight tracking-[-0.02em] mt-2">
          Set it up once. Then just check things off.
        </h2>
      </div>

      <div
        ref={sectionRef}
        style={{
          // Pinned: one extra screen of scroll per ~card, so each step gets a beat.
          height: pinned ? `${100 + (H_STEPS_TOTAL - 1) * 45}vh` : undefined,
          ['--hcard-h' as string]: pinned ? 'min(760px, calc(100svh - 144px))' : '600px',
        }}
      >
        <div className={pinned ? 'sticky top-0 h-[100svh] pt-16 flex flex-col justify-center overflow-hidden' : 'pb-20'}>
          <div
            ref={viewportRef}
            className={
              pinned
                ? 'w-full'
                : 'mt-10 w-full overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
            }
          >
            <div
              ref={trackRef}
              className="relative flex w-max items-center pt-4 pb-6 will-change-transform"
              style={{
                gap: H_CARD_GAP,
                // Lines the first card up with the heading's left edge.
                paddingLeft: 'max(24px, calc((100vw - 1180px) / 2 + 24px))',
                paddingRight: 'max(24px, calc((100vw - 1180px) / 2 + 24px))',
              }}
            >
              {ALT_STEPS.map((step, i) => (
                <div key={step.title} className="snap-center">
                  <StepCard i={i} active={i === active} />
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </section>
  )
}

export default function AboutPage({
  hero,
  combinedProblem = false,
  scatterCta = false,
  horizontalSteps = false,
}: {
  hero?: React.ReactNode
  combinedProblem?: boolean
  scatterCta?: boolean
  horizontalSteps?: boolean
} = {}) {
  const [tasks, setTasks] = useState<Task[]>(demoTasks)

  useEffect(() => {
    document.title = 'HeyPup: care tracking for dog sitters and boarders'
  }, [])

  function markDone(id: string) {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, status: 'done', completedAt: new Date().toISOString() } : t,
      ),
    )
  }

  function markUndone(id: string) {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: 'pending', completedAt: undefined } : t)),
    )
  }

  return (
    <PublicPageShell>
      {/* ── Hero ───────────────────────────────────────────────────────── */}
      {hero ?? (
      <section className="mx-auto max-w-[1100px] px-6 pt-14 pb-20 sm:pt-24 sm:pb-28 grid gap-14 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:items-center">
        <div>
          {/* Escalating headcount building overwhelm before the resolution —
              deliberately not tied to the single-dog hero mockup beside it. */}
          <h1 className="rise-in font-outfit font-bold text-cobalt leading-[0.95] tracking-[-0.03em] text-[clamp(2.5rem,7vw,4.5rem)]">
            <span className="block">Two dogs.</span>
            <span className="block">Four meals.</span>
            <span className="block">Eight walks.</span>
            <span className="block text-coral">One list.</span>
          </h1>
          <p
            className="rise-in font-dm text-[18px] sm:text-[20px] text-text-secondary leading-relaxed mt-6 max-w-[52ch]"
            style={{ animationDelay: '90ms', textWrap: 'pretty' }}
          >
            HeyPup turns every boarding stay into a schedule of care tasks, grouped by dog. Built
            for the sitter who checks things off standing in a kitchen with a leash in one hand,
            not sitting down to plan.
          </p>
          <div className="rise-in flex flex-wrap gap-3 mt-8" style={{ animationDelay: '180ms' }}>
            <a
              href={APP_URL}
              className="inline-flex items-center gap-2 rounded-full bg-coral px-6 py-3.5 font-dm font-bold text-[16px] text-white hover:bg-coral-deep transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-primary"
            >
              Start tracking
              <ArrowRight size={18} />
            </a>
            <a
              href="#calendar-sync"
              className="inline-flex items-center gap-2 rounded-full bg-white border-2 border-text-primary px-6 py-3.5 font-dm font-bold text-[16px] text-text-primary hover:bg-card transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral"
            >
              How calendar sync works
            </a>
          </div>
        </div>

        {/* Live product surface — the real Today page (header, week strip,
            Active Care chip, the actual TaskCard), sized as a modest mockup
            on a solid Cobalt backdrop — not a card that fills the panel —
            and cropped at the bottom edge so it reads as a phone caught
            mid-shot. */}
        <div className="rise-in justify-self-center w-full max-w-[440px]" style={{ animationDelay: '260ms' }}>
          <div className="relative overflow-hidden rounded-[36px] bg-cobalt h-[520px] sm:h-[560px]">
            {/* Decorative circles — sized and inset so nothing bleeds past
                the panel's clipped edge. */}
            <div
              aria-hidden="true"
              className="absolute -top-14 -left-12 size-48 rounded-full bg-white/10"
            />
            <div
              aria-hidden="true"
              className="absolute top-4 -right-14 size-40 rounded-full bg-white/10"
            />

            <div className="absolute left-1/2 -translate-x-1/2 top-16" style={HERO_PHONE_SIZE}>
              <PhoneFrame>
                <HeroTodayScreen tasks={tasks} onDone={markDone} onUndo={markUndone} />
              </PhoneFrame>
            </div>
          </div>
          <p className="font-dm text-[14px] text-text-muted text-center mt-4">
            Go ahead, swipe a task to mark it <span className="font-bold text-text-secondary">Done</span>. It
            works right in your browser, nothing to download.
          </p>
        </div>
      </section>
      )}

      {combinedProblem ? (
        <CombinedProblemSection />
      ) : (
        <>
      {/* ── Problem statement ─────────────────────────────────────────────
          The "why this exists" beat, between the hero's demo and the
          product walkthrough — a plain, centered editorial block for
          contrast against the two-column sections around it. */}
      <section className="border-t border-border-faint bg-coral">
        <div className="mx-auto max-w-[760px] px-6 py-20 text-center">
          <p className="font-dm font-bold text-[12px] uppercase tracking-wide text-white/80">
            The problem
          </p>
          <h2
            className="font-outfit font-bold text-white text-[clamp(2rem,5vw,3.25rem)] leading-[1.1] tracking-[-0.02em] mt-3"
            style={{ textWrap: 'balance' }}
          >
            Every dog runs on its own clock, and yours doesn't stop for it.
          </h2>
          <p className="font-dm text-[18px] text-white/90 leading-relaxed mt-6 max-w-[60ch] mx-auto">
            One wants breakfast at seven. Another needs a thyroid pill at noon,{' '}
            <em className="not-italic font-bold text-white">exactly</em> at noon, not "sometime
            around lunch." You're heads-down on a work call, and by the time you look up, there's
            a very unimpressed nose parked on your knee. Now multiply that by three dogs, three
            schedules, and a sticky note that fell off the fridge.
          </p>
        </div>
      </section>

      {/* ── Without / with HeyPup ─────────────────────────────────────────
          The before/after beat right after the problem (Figma pattern D):
          a scattered pile of chat, PDF and sticky note against one calm dog
          card. Both halves share a height so the "vs" badge sits on the seam
          whether they're side by side or stacked. */}
      <section className="border-t border-border-faint">
        <div className="mx-auto max-w-[1100px] px-6 py-20">
          <div className="max-w-[640px]">
            <p className="font-dm font-bold text-[12px] uppercase tracking-wide text-coral">
              Without vs. with HeyPup
            </p>
            <h2 className="font-outfit font-bold text-cobalt text-[clamp(2.25rem,5.5vw,3.5rem)] leading-tight tracking-[-0.02em] mt-2">
              All of this, or just this.
            </h2>
          </div>

          <WithoutWithVisual className="mt-14" />
          <WithoutWithCaptions className="mt-8" />
        </div>
      </section>
        </>
      )}

      {/* ── How it works ──────────────────────────────────────────────────
          Four steps, each with its own floating-card visual pulled from the
          Figma design system. */}
      {horizontalSteps ? (
        <HowItWorksCards />
      ) : (
      <section id="how-it-works" className="border-t border-border-faint bg-card">
        <div className="mx-auto max-w-[1100px] px-6 py-20">
          <div className="max-w-[640px]">
            <p className="font-dm font-bold text-[12px] uppercase tracking-wide text-coral">
              How it works
            </p>
            <h2 className="font-outfit font-bold text-cobalt text-[clamp(2.25rem,5.5vw,3.5rem)] leading-tight tracking-[-0.02em] mt-2">
              From “can you take him this weekend?” to a checklist
            </h2>
          </div>

          <div className="flex flex-col gap-20 sm:gap-28 mt-16">
            {ALT_STEPS.map((step, i) => (
              <div
                key={step.title}
                className={`grid gap-10 items-center lg:grid-cols-2 lg:gap-16 ${
                  i % 2 === 1 ? 'lg:[&>*:first-child]:order-2' : ''
                }`}
              >
                <div>
                  <span className="font-dm font-bold text-[14px] uppercase tracking-[0.1em] text-coral">
                    Step {i + 1}
                  </span>
                  <p className="font-outfit font-bold text-cobalt text-[clamp(1.75rem,3.2vw,2.5rem)] leading-[1.05] tracking-[-0.02em] mt-1.5">
                    {step.title}
                  </p>
                  <p className="font-dm text-[18px] leading-relaxed text-text-secondary mt-3 max-w-[40ch]">
                    {step.body}
                  </p>
                </div>
                <step.Visual />
              </div>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* ── Features ───────────────────────────────────────────────────────
          Calendar sync used to get its own section as if it were the whole
          pitch; it's one of four things worth knowing, so it's a grid entry
          here — the detailed disclosure a sitter (and a Google OAuth
          reviewer) actually needs still gets its own sub-section below,
          just not the entire spotlight. */}
      <section className="border-t border-border-faint">
        <div className="mx-auto max-w-[1100px] px-6 py-20">
          <div className="max-w-[640px]">
            <p className="font-dm font-bold text-[12px] uppercase tracking-wide text-coral">
              Features
            </p>
            <h2 className="font-outfit font-bold text-cobalt text-[clamp(2.25rem,5.5vw,3.5rem)] leading-tight tracking-[-0.02em] mt-2">
              Everything a sitter actually needs, nothing they don't.
            </h2>
          </div>

          <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 mt-14">
            {FEATURES.map(({ Icon, title, body }) => (
              <div key={title}>
                <span className="size-11 rounded-full bg-card flex items-center justify-center">
                  <Icon size={20} className="text-cobalt" />
                </span>
                <p className="font-outfit font-bold text-[20px] text-text-primary mt-4">{title}</p>
                <p className="font-dm text-[16px] text-text-secondary leading-relaxed mt-2 max-w-[40ch]">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* ── Calendar sync detail ───────────────────────────────────────
            Deliberately concrete about what Google access is used for: this
            is the sub-section a Google OAuth reviewer reads, and the one a
            sitter reads before granting calendar permission — the hero's
            "How calendar sync works" link jumps straight here. */}
        <div id="calendar-sync" className="bg-cobalt-soft border-t border-border-faint pt-20 pb-20 scroll-mt-16">
          <div className="mx-auto max-w-[1100px] px-6">
            <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
              {/* Centered against the taller list beside it — top-aligning left
                  a dead quarter-screen under this column on desktop. */}
              <div className="lg:self-center">
                <div className="inline-flex items-center gap-2 rounded-full bg-white border border-border-light px-3 py-1.5">
                  <CalendarDays size={16} className="text-cobalt" />
                  <span className="font-dm font-bold text-[14px] text-text-primary">
                    Google Calendar
                  </span>
                </div>
                <h2 className="font-outfit font-bold text-cobalt text-[clamp(2.25rem,5.5vw,3.5rem)] leading-tight tracking-[-0.02em] mt-5">
                  Your bookings come in. Your tasks go out.
                </h2>
                <p className="font-dm text-[16px] text-text-secondary leading-relaxed mt-4 max-w-[46ch]">
                  Connecting Google Calendar is optional, and HeyPup asks for exactly what these two
                  jobs need, nothing broader.
                </p>
              </div>

              {/* One panel, hairline-separated rows — three separate cards read
                  as a template grid and said nothing the rules don't. */}
              <dl className="bg-white rounded-[18px] border border-border-faint divide-y divide-border-faint overflow-hidden">
                <div className="p-6 sm:p-7">
                  <dt className="flex items-center gap-2.5">
                    <Download size={18} className="text-green-vivid shrink-0" />
                    <span className="font-outfit font-bold text-[18px] text-text-primary">
                      Reading your bookings
                    </span>
                  </dt>
                  <dd className="font-dm text-[16px] text-text-secondary leading-relaxed mt-2.5">
                    If you use Rover's calendar sync, HeyPup finds that calendar automatically and
                    reads only its confirmed bookings, so a stay you accepted on Rover shows up here
                    without retyping it. No other calendar is read.
                  </dd>
                </div>

                <div className="p-6 sm:p-7">
                  <dt className="flex items-center gap-2.5">
                    <Upload size={18} className="text-cobalt shrink-0" />
                    <span className="font-outfit font-bold text-[18px] text-text-primary">
                      Writing your care tasks
                    </span>
                  </dt>
                  <dd className="font-dm text-[16px] text-text-secondary leading-relaxed mt-2.5">
                    Meals, meds, and walks are written as timed events to a separate calendar called
                    “HeyPup” that the app creates for you. Your personal calendar is never written
                    to, and you can turn pushing off while staying connected.
                  </dd>
                </div>

                <div className="p-6 sm:p-7">
                  <dt className="flex items-center gap-2.5">
                    <ShieldCheck size={18} className="text-coral shrink-0" />
                    <span className="font-outfit font-bold text-[18px] text-text-primary">
                      Ending it is one tap
                    </span>
                  </dt>
                  <dd className="font-dm text-[16px] text-text-secondary leading-relaxed mt-2.5">
                    Disconnect in Settings and HeyPup deletes the access it was given. You can also
                    revoke it from your Google Account at any time.{' '}
                    <Link
                      to="/privacy"
                      className="font-bold text-text-primary underline underline-offset-2 hover:text-coral transition-colors"
                    >
                      Read the privacy policy
                    </Link>
                    .
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────────────
          relative z-[1]: the closing CTA's dog circles spill up into this
          section and should pass behind its text, not over it. */}
      <section className="relative z-[1]">
        <div className="mx-auto max-w-[720px] px-6 py-20">
          <p className="font-dm font-bold text-[12px] uppercase tracking-wide text-coral text-center">
            Questions
          </p>
          <h2 className="font-outfit font-bold text-cobalt text-[clamp(2.25rem,5.5vw,3.5rem)] leading-tight tracking-[-0.02em] mt-2 text-center">
            Good to know
          </h2>
          <div className="mt-10">
            {FAQS.map((item) => (
              <FaqItem key={item.q} q={item.q} a={item.a} />
            ))}
          </div>
        </div>
      </section>

      {scatterCta ? (
        <ScatterCtaSection />
      ) : (
        <>
      {/* ── Closing CTA ───────────────────────────────────────────────────
          Cobalt, not coral-on-black — the brand's other committed color
          gets the big final moment, and Ember stays reserved for the one
          button that's actually an action. White on Cobalt clears AA at
          both body and display sizes. */}
      <section className="relative overflow-hidden bg-cobalt">
        <PawPrint
          aria-hidden="true"
          size={72}
          strokeWidth={1.5}
          className="absolute left-[8%] top-10 text-white/10 rotate-[-12deg] pointer-events-none"
        />
        <PawPrint
          aria-hidden="true"
          size={110}
          strokeWidth={1.5}
          className="absolute right-[6%] bottom-6 text-white/10 rotate-[16deg] pointer-events-none"
        />
        <div className="relative mx-auto max-w-[1100px] px-6 py-20 sm:py-24 text-center">
          <h2
            className="font-outfit font-bold text-white text-[clamp(2.25rem,6vw,4rem)] leading-[1.05] tracking-[-0.02em] mx-auto max-w-[18ch]"
            style={{ textWrap: 'balance' }}
          >
            Zero missed meals. Zero missed meds.
          </h2>
          <p className="font-dm text-[18px] text-white/90 leading-relaxed mt-5 mx-auto max-w-[48ch]">
            Free to use while HeyPup is finding its feet. Bring your own dogs.
          </p>
          <a
            href={APP_URL}
            className="inline-flex items-center gap-2 rounded-full bg-coral px-7 py-4 font-dm font-bold text-[16px] text-white mt-8 hover:bg-coral-deep transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Open HeyPup
            <ArrowRight size={18} />
          </a>
        </div>
      </section>
        </>
      )}
    </PublicPageShell>
  )
}
