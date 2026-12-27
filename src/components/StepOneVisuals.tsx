import { useEffect, useState } from 'react'
import { Check, Phone, Pill, PawPrint, ShieldAlert, Utensils } from 'lucide-react'
import { TASK_TYPE_STYLE } from './taskTypeStyle'

// Alternate visuals for How it works › step 1 ("Add the dog"). Each takes
// `play` (true once its card is highlighted) and runs a one-shot timeline.
// Pick one with ?step1=scraps | build | tags on the page URL.
//
// The cast across How it works: George and Artemis, same owner. George has
// a chicken allergy; only Artemis takes medicine.

export const GEORGE = { name: 'George', breed: 'West Highland Terrier', photo: '/how-it-works/step1-george.png' }
export const ARTEMIS = { name: 'Artemis', breed: 'Corgi', photo: '/how-it-works/artemis-2.png' }

/** Steps through phases 1..n at the given times once `play` turns true.
 *  Reduced motion jumps straight to the final state. */
function usePhase(play: boolean, times: readonly number[]) {
  const [phase, setPhase] = useState(0)
  useEffect(() => {
    if (!play) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPhase(times.length)
      return
    }
    const ids = times.map((t, i) => window.setTimeout(() => setPhase(i + 1), t))
    return () => ids.forEach(clearTimeout)
    // times is a module constant
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play])
  return phase
}

type Note = { Icon: typeof Pill; bg: string; label: string; value: string }

// ── A. Scraps → household ─────────────────────────────────────────────────
// One owner's scattered texts about both dogs arrive, then fold into a single
// household card: the owner on top, both dogs inside, their shared routine below.

const OWNER = { name: 'Sam Rivera', first: 'Sam', initial: 'S', phone: '555-0187' }

const TEXTS = [
  { text: 'George is allergic to chicken!! check the treats too', tilt: '-rotate-2', side: 'mr-8' },
  { text: 'Artemis gets half a thyroid pill w breakfast', tilt: 'rotate-1', side: 'ml-10' },
  { text: 'they eat together, 1 cup each at 7 and 6. walk at 5 🐾', tilt: '-rotate-1', side: 'mr-6' },
]
const HOUSEHOLD: { dog: typeof GEORGE; note: { Icon: typeof Pill; bg: string; text: string } }[] = [
  { dog: { ...GEORGE, breed: 'Westie' }, note: { Icon: ShieldAlert, bg: 'bg-coral', text: 'Allergic to chicken' } },
  { dog: ARTEMIS, note: { Icon: Pill, bg: 'bg-purple-task', text: 'Thyroid pill at 7 AM' } },
]
// Their shared routine; same times as the step 3 timeline.
const CARE: { type: 'meal' | 'walk'; title: string }[] = [
  { type: 'meal', title: 'Fed together, 7 AM & 6 PM' },
  { type: 'walk', title: 'Walk together at 5 PM' },
]
// 3 texts, fold, 2 dogs, care, saved badge
const SCRAPS_TIMES = [200, 700, 1200, 2500, 2900, 3200, 3500, 4000] as const

function OwnerAvatar({ size = 'size-10' }: { size?: string }) {
  return (
    <span
      className={`${size} rounded-full bg-cobalt-soft text-cobalt font-outfit font-bold text-[16px] flex items-center justify-center shrink-0`}
    >
      {OWNER.initial}
    </span>
  )
}

export function ScrapsToProfile({ play }: { play: boolean }) {
  const phase = usePhase(play, SCRAPS_TIMES)
  const folded = phase >= 4
  return (
    <div className="grid h-full">
      {/* Layer 1: the texts, all from the same owner */}
      <div
        className={`[grid-area:1/1] self-center flex flex-col gap-3 transition-all duration-500 ease-out ${
          folded ? 'opacity-0 scale-75 translate-y-8 pointer-events-none' : ''
        }`}
      >
        <div
          className={`flex items-center gap-2 transition-opacity duration-300 ${phase >= 1 ? 'opacity-100' : 'opacity-0'}`}
        >
          <OwnerAvatar size="size-8" />
          <p className="font-dm font-bold text-[14px] text-text-primary">
            {OWNER.first} <span className="font-normal text-text-secondary">· 3 texts</span>
          </p>
        </div>
        {TEXTS.map((t, i) => (
          <div key={t.text} className={`pop-in-target ${phase > i ? 'pop-in' : ''} ${t.side}`}>
            <div className={`${t.tilt} bg-white border border-border-light rounded-[20px] rounded-bl-[6px] px-4 py-3`}>
              <p className="font-dm text-[16px] leading-snug text-text-primary">{t.text}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Layer 2: the one household card they become */}
      <div
        className={`[grid-area:1/1] self-stretch transition-all duration-500 ease-out ${
          folded ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-90 -translate-y-6'
        }`}
      >
        <div className="relative h-full bg-white border border-border-light rounded-[28px] p-4 flex flex-col justify-between">
          <div className="flex items-center gap-3">
            <OwnerAvatar />
            <div className="flex-1 min-w-0">
              <p className="font-outfit font-semibold text-[18px] text-text-primary leading-tight">{OWNER.name}</p>
              <p className="font-dm text-[12px] text-text-secondary">Owner · {OWNER.phone}</p>
            </div>
            <div className={`shrink-0 pop-in-target ${phase >= 8 ? 'pop-in' : ''}`}>
              <span className="inline-flex items-center gap-1 rounded-full bg-green-vivid px-3 py-1 font-dm font-bold text-[12px] text-white">
                <Check size={12} strokeWidth={3} /> Saved
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2 mt-3">
            {HOUSEHOLD.map(({ dog, note: { Icon, bg, text } }, i) => (
              <div key={dog.name} className={`pop-in-target ${phase >= 5 + i ? 'pop-in' : ''}`}>
                {/* Concentric corners: 16 = photo 8 + padding 8. */}
                <div className="flex items-center gap-2 rounded-[16px] bg-[#f7f7f5] p-2">
                  <img src={dog.photo} alt="" className="size-12 rounded-[8px] object-cover shrink-0" />
                  <div className="min-w-0">
                    <p className="font-dm text-[12px] text-text-secondary leading-tight">
                      <span className="font-outfit font-semibold text-[16px] text-text-primary">{dog.name}</span>{' '}
                      · {dog.breed}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className={`size-5 rounded-full flex items-center justify-center shrink-0 ${bg}`}>
                        <Icon size={12} className="text-white" />
                      </span>
                      <span className="font-dm font-bold text-[14px] text-text-primary leading-tight">{text}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className={`border-t border-border-faint mt-4 pt-4 pop-in-target ${phase >= 7 ? 'pop-in' : ''}`}>
            <p className="font-dm font-bold text-[12px] uppercase tracking-wide text-text-secondary mb-3">
              Care for both
            </p>
            <div className="flex flex-col gap-3">
              {CARE.map(({ type, title }) => {
                const { icon: Icon, bg } = TASK_TYPE_STYLE[type]
                return (
                  <div key={title} className="flex items-center gap-3">
                    <span className={`size-8 rounded-full flex items-center justify-center shrink-0 ${bg}`}>
                      <Icon size={16} className="text-white" />
                    </span>
                    <p className="font-dm font-bold text-[14px] text-text-primary leading-tight">{title}</p>
                  </div>
                )
              })}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}

// ── B. Profile fills in ───────────────────────────────────────────────────
// George's profile; empty skeleton rows fill in and tick off, a bar tracks it.

const BUILD_NOTES: Note[] = [
  { Icon: ShieldAlert, bg: 'bg-coral', label: 'Allergy', value: 'Chicken. Check treat labels too.' },
  { Icon: Utensils, bg: 'bg-green-vivid', label: 'Food', value: 'Salmon kibble, 1 cup twice a day' },
  { Icon: PawPrint, bg: 'bg-cobalt', label: 'Behaviour', value: 'Not friendly with big dogs' },
  { Icon: Phone, bg: 'bg-text-primary', label: 'Emergency', value: 'Dr. Ames · 555-0142' },
]
// header, 4 rows, done
const BUILD_TIMES = [200, 800, 1300, 1800, 2300, 2800] as const

export function ProfileFillsIn({ play }: { play: boolean }) {
  const phase = usePhase(play, BUILD_TIMES)
  const filled = Math.max(0, Math.min(phase - 1, BUILD_NOTES.length))
  const done = phase >= BUILD_TIMES.length
  return (
    <div className="bg-white border border-border-light rounded-[28px] p-4">
      <div className={`flex items-center gap-4 pop-in-target ${phase >= 1 ? 'pop-in' : ''}`}>
        <img src={GEORGE.photo} alt="" className="size-16 rounded-[12px] object-cover shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="font-outfit font-semibold text-[20px] text-text-primary leading-tight">{GEORGE.name}</p>
          <p className="font-dm text-[12px] text-text-secondary">{GEORGE.breed}</p>
          <div className="mt-2 h-2 rounded-full bg-[#efefec] overflow-hidden">
            <div
              className={`h-full rounded-full transition-[width,background-color] duration-500 ease-out ${
                done ? 'bg-green-vivid' : 'bg-coral'
              }`}
              style={{ width: `${(filled / BUILD_NOTES.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 mt-4">
        {BUILD_NOTES.map(({ Icon, bg, label, value }, i) => {
          const on = filled > i
          return (
            <div
              key={label}
              className={`flex items-center gap-3 rounded-[14px] px-3 py-2 transition-colors duration-300 ${
                on ? 'bg-[#f7f7f5]' : 'bg-white border border-dashed border-border-light'
              }`}
            >
              <span
                className={`size-8 rounded-full flex items-center justify-center shrink-0 transition-colors duration-300 ${
                  on ? bg : 'bg-[#efefec]'
                }`}
              >
                <Icon size={16} className={on ? 'text-white' : 'text-text-secondary'} />
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-dm font-bold text-[12px] uppercase tracking-wide text-text-secondary leading-tight">
                  {label}
                </p>
                {on ? (
                  <p className="pop-in-target pop-in font-dm font-bold text-[14px] text-text-primary leading-tight mt-0.5">
                    {value}
                  </p>
                ) : (
                  <div className="h-2 w-3/5 rounded-full bg-[#efefec] mt-2" />
                )}
              </div>
              {on && (
                <span className="check-pop size-6 rounded-full bg-green-vivid flex items-center justify-center shrink-0">
                  <Check size={14} strokeWidth={3} className="text-white" />
                </span>
              )}
            </div>
          )
        })}
      </div>

      <p
        className={`mt-4 text-center font-dm font-bold text-[14px] transition-colors duration-300 ${
          done ? 'text-green-vivid' : 'text-text-secondary'
        }`}
      >
        {done ? 'Ready for the 6am shift' : `${filled} of ${BUILD_NOTES.length} care notes`}
      </p>
    </div>
  )
}

// ── C. Care tags ──────────────────────────────────────────────────────────
// Artemis, big, with the things you can't forget pinned around her.

const TAGS = [
  { Icon: Pill, bg: 'bg-purple-task', text: '½ pill at breakfast', pos: 'top-0 left-0', tilt: '-rotate-3', bob: '0s' },
  { Icon: Utensils, bg: 'bg-coral', text: '1 cup, twice a day', pos: 'top-10 right-0', tilt: 'rotate-2', bob: '-0.8s' },
  { Icon: PawPrint, bg: 'bg-cobalt', text: 'Herds at the door', pos: 'bottom-8 left-0', tilt: 'rotate-2', bob: '-1.6s' },
  { Icon: Phone, bg: 'bg-text-primary', text: 'Vet: Dr. Ames', pos: 'bottom-0 right-0', tilt: '-rotate-2', bob: '-2.4s' },
]
// photo, 4 tags
const TAGS_TIMES = [100, 700, 1000, 1300, 1600] as const

export function CareTags({ play }: { play: boolean }) {
  const phase = usePhase(play, TAGS_TIMES)
  return (
    <div className="relative h-full">
      <div
        className={`absolute inset-0 flex flex-col items-center justify-center pop-in-target ${
          phase >= 1 ? 'pop-in' : ''
        }`}
      >
        <img
          src={ARTEMIS.photo}
          alt=""
          className="size-44 rounded-full object-cover border-4 border-white outline outline-2 outline-border-light"
        />
        <p className="font-outfit font-bold text-[24px] text-text-primary leading-tight mt-3">{ARTEMIS.name}</p>
        <p className="font-dm text-[12px] text-text-secondary">{ARTEMIS.breed}</p>
      </div>
      {TAGS.map(({ Icon, bg, text, pos, tilt, bob }, i) => (
        <div key={text} className={`absolute ${pos} pop-in-target ${phase >= 2 + i ? 'pop-in' : ''}`}>
          <div className="tag-bob" style={{ animationDelay: bob }}>
            {/* Pill tag, so the icon inside is round. */}
            <div
              className={`${tilt} inline-flex items-center gap-2 rounded-full bg-white border border-border-light py-1.5 pl-1.5 pr-4`}
            >
              <span className={`size-8 rounded-full flex items-center justify-center shrink-0 ${bg}`}>
                <Icon size={16} className="text-white" />
              </span>
              <span className="font-dm font-bold text-[14px] text-text-primary whitespace-nowrap">{text}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
