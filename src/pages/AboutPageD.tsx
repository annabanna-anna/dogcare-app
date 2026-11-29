import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import AboutPage, { PAW_BURST_CONFIGS } from './AboutPage'
import { APP_URL } from '../lib/host'
import PawPrintFilled from '../components/icons/PawPrintFilled'

/* Direction D from Figma (section 442:423, node 443:742): the headline *is*
   a checklist. Each row checks itself off in turn on load — circle fills,
   paws burst, the title strikes through, the counter badge bumps — then the
   rows stay tappable so a visitor can play with them. Everything below the
   hero is the shared AboutPage. */

const ROWS = [
  { id: 'george', time: '7:00 AM', title: 'Feed George', photo: '/how-it-works/step1-george.png' },
  { id: 'nino', time: '7:30 AM', title: 'Walk Nino', photo: '/how-it-works/step1-nino-2.png' },
  { id: 'merline', time: '8:00 AM', title: "Merline's pill", photo: '/how-it-works/step1-merline.png' },
  { id: 'marjorie', time: '8:30 AM', title: 'Belly rubs', photo: '/how-it-works/step2-marjorie-2.png' },
]

const AUTOPLAY_START_MS = 1100
const AUTOPLAY_STEP_MS = 1300

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function ChecklistRow({
  row,
  done,
  burstKey,
  onToggle,
}: {
  row: (typeof ROWS)[number]
  done: boolean
  /** Changes each time the row is checked, remounting the paw burst so it replays. */
  burstKey: number
  onToggle: () => void
}) {
  return (
    <li>
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        onClick={onToggle}
        className="group w-full flex items-center gap-4 sm:gap-6 py-4 sm:py-6 border-b-2 border-border-faint text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-coral"
      >
        {/* Check circle */}
        <span className="relative shrink-0">
          <span
            className={`flex items-center justify-center size-10 sm:size-16 rounded-full border-[3px] transition-colors duration-300 ${
              done ? 'bg-coral border-coral' : 'bg-white border-border-light group-hover:border-coral'
            }`}
          >
            <Check
              strokeWidth={3.5}
              className={`size-6 sm:size-8 text-white ${done ? 'check-pop' : 'opacity-0'}`}
            />
          </span>
          {done &&
            burstKey > 0 &&
            PAW_BURST_CONFIGS.map((p, i) => (
              <PawPrintFilled
                key={`${burstKey}-${i}`}
                aria-hidden="true"
                className="paw-burst absolute left-1/2 top-1/2 -ml-2 -mt-2 text-coral"
                size={16}
                style={
                  {
                    '--tx': p.tx,
                    '--ty': p.ty,
                    '--rot': p.rot,
                    animationDelay: `${p.delay}ms`,
                  } as React.CSSProperties
                }
              />
            ))}
        </span>

        {/* Round-square photo */}
        <img
          src={row.photo}
          alt=""
          className={`shrink-0 size-14 sm:size-24 rounded-[14px] sm:rounded-[24px] object-cover transition-[filter,opacity] duration-500 ${
            done ? 'opacity-60 grayscale-[40%]' : ''
          }`}
        />

        {/* Time + title */}
        <span className="min-w-0 flex flex-col">
          <span
            className={`font-dm font-bold text-[14px] sm:text-[18px] uppercase tracking-[0.04em] transition-colors duration-300 ${
              done ? 'text-text-muted' : 'text-coral'
            }`}
          >
            {row.time}
          </span>
          <span
            className={`relative self-start font-outfit font-bold leading-[1.02] tracking-[-0.03em] text-[clamp(2rem,6.4vw,5.5rem)] transition-colors duration-500 ${
              done ? 'text-text-muted' : 'text-cobalt'
            }`}
          >
            {row.title}
            <span
              aria-hidden="true"
              className={`absolute left-[-2%] right-[-2%] top-[54%] h-[0.08em] rounded-full bg-coral origin-left transition-transform duration-500 ease-out ${
                done ? 'scale-x-100' : 'scale-x-0'
              }`}
            />
          </span>
        </span>
      </button>
    </li>
  )
}

function ChecklistHero() {
  const reduced = useRef(prefersReducedMotion())
  // Reduced motion: no autoplay, just a believable mid-morning state.
  const [done, setDone] = useState<boolean[]>(() =>
    reduced.current ? [true, true, false, false] : [false, false, false, false],
  )
  const [bursts, setBursts] = useState<number[]>([0, 0, 0, 0])
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  function check(i: number, value: boolean) {
    setDone((prev) => prev.map((d, j) => (j === i ? value : d)))
    if (value) setBursts((prev) => prev.map((b, j) => (j === i ? b + 1 : b)))
  }

  useEffect(() => {
    if (reduced.current) return
    timers.current = ROWS.map((_, i) =>
      setTimeout(() => check(i, true), AUTOPLAY_START_MS + i * AUTOPLAY_STEP_MS),
    )
    return () => timers.current.forEach(clearTimeout)
  }, [])

  function toggle(i: number) {
    // A tap takes over from the autoplay.
    timers.current.forEach(clearTimeout)
    timers.current = []
    check(i, !done[i])
  }

  const doneCount = done.filter(Boolean).length
  const allDone = doneCount === ROWS.length

  return (
    <section className="mx-auto max-w-[1100px] px-6 pt-12 pb-20 sm:pt-20 sm:pb-24">
      <div className="rise-in flex items-start justify-between gap-6">
        <div>
          <p className="font-dm font-bold text-[14px] uppercase tracking-[0.08em] text-coral">
            Today at your place
          </p>
          <h1 className="sr-only">HeyPup: every dog's care tasks, checked off one by one</h1>
        </div>

        {/* Counter sticker */}
        <div
          aria-live="polite"
          className="shrink-0 rotate-[6deg] rounded-[20px] sm:rounded-[28px] bg-coral text-white px-4 py-3 sm:px-6 sm:py-4 text-center shadow-[0_8px_0_0_rgba(0,0,0,0.12)]"
        >
          <span key={doneCount} className="badge-bump block font-outfit font-bold leading-none text-[28px] sm:text-[44px]">
            {allDone ? 'All done!' : `${doneCount} of ${ROWS.length}`}
          </span>
          <span className="block font-dm font-bold uppercase tracking-[0.06em] text-[12px] sm:text-[14px] mt-1">
            {allDone ? 'before 9 AM' : 'done before 9 AM'}
          </span>
        </div>
      </div>

      <ul className="rise-in mt-6 sm:mt-8" style={{ animationDelay: '90ms' }}>
        {ROWS.map((row, i) => (
          <ChecklistRow key={row.id} row={row} done={done[i]} burstKey={bursts[i]} onToggle={() => toggle(i)} />
        ))}
      </ul>

      <div
        className="rise-in mt-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6"
        style={{ animationDelay: '180ms' }}
      >
        <div>
          <p className="font-outfit font-bold text-text-primary text-[28px] sm:text-[36px] leading-tight tracking-[-0.02em]">
            Tap. Done. Next dog.
          </p>
          <p className="font-dm text-[16px] sm:text-[18px] text-text-secondary leading-relaxed mt-2 max-w-[48ch]">
            HeyPup turns every boarding stay into a list of care tasks, grouped by dog, with the
            time each one is due. Go on, tap a line above.
          </p>
        </div>
        <a
          href={APP_URL}
          className="shrink-0 self-start sm:self-auto inline-flex items-center gap-2 rounded-full bg-coral px-8 py-4 font-dm font-bold text-[18px] text-white hover:bg-coral-deep transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-primary"
        >
          Start tracking
          <ArrowRight size={20} />
        </a>
      </div>
    </section>
  )
}

export default function AboutPageD() {
  return <AboutPage hero={<ChecklistHero />} />
}
