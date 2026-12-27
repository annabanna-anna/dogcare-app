import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp, FileText, Search } from 'lucide-react'

/* "Without HeyPup" loops for the marketing problem section: three small,
   endlessly looping scenes of where a sitter goes to find one answer.
   Lists loop seamlessly by rendering their content twice and sliding up
   exactly half (.loop-up in index.css); prefers-reduced-motion freezes them. */

const MARJORIE_PHOTO = '/how-it-works/step2-marjorie-2.png'

/** Wraps every "breakfast" in a search-hit highlight. */
function Highlight({ text }: { text: string }) {
  const parts = text.split(/(breakfast)/i)
  return (
    <>
      {parts.map((p, i) =>
        /breakfast/i.test(p) ? (
          <mark key={i} className="bg-yellow-200 text-text-primary rounded-[4px] px-0.5">
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  )
}

const CHAT: { me?: boolean; text: string }[] = [
  { text: 'Hiii so excited for this weekend!!' },
  { text: 'She eats twice a day' },
  { text: "oh and don't forget her pill" },
  { text: 'the green bottle, not the white one' },
  { me: true, text: 'Got it!' },
  { text: 'Breakfast around 7? or 7:30 on weekends' },
  { text: "lol she'll pretend she hasn't eaten" },
  { text: 'vet is 555-0142 just in case' },
  { me: true, text: 'Perfect, thanks' },
  { text: 'sometimes she skips breakfast when it’s hot' },
  { text: 'she LOVES the squeaky duck' },
  { text: 'walk her before 8 or she gets antsy' },
]

function ChatLoop() {
  return (
    <div className="relative h-full bg-[#f4f4f6] overflow-hidden">
      {/* Search bar, like a chat app's in-thread search. */}
      <div className="absolute inset-x-0 top-0 z-10 flex items-center gap-2 bg-white px-4 py-3 border-b border-border-faint">
        <Search size={16} className="text-text-muted shrink-0" />
        <span className="font-dm text-[14px] text-text-primary flex-1">breakfast</span>
        <span className="font-dm text-[12px] text-text-muted">2 of 23</span>
        <ChevronUp size={16} className="text-text-muted" />
        <ChevronDown size={16} className="text-text-muted" />
      </div>
      <div className="loop-up flex flex-col pt-16 px-4" style={{ '--loop-dur': '14s' } as React.CSSProperties}>
        {[0, 1].map((copy) => (
          <div key={copy} className="flex flex-col gap-2 pb-2">
            {CHAT.map((m, i) => (
              <p
                key={i}
                className={`max-w-[80%] px-3 py-2 rounded-[16px] font-dm text-[14px] leading-snug ${
                  m.me ? 'self-end bg-cobalt text-white rounded-br-[4px]' : 'self-start bg-white text-text-primary rounded-bl-[4px]'
                }`}
              >
                {m.me ? m.text : <Highlight text={m.text} />}
              </p>
            ))}
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#f4f4f6] to-transparent" />
    </div>
  )
}

/** One page of a text-heavy care PDF: a heading and a wall of lines. */
function PdfPage({ heading }: { heading: string }) {
  // Fixed widths so every page reads as dense prose, not a pattern.
  const widths = [96, 88, 92, 70, 94, 90, 84, 60, 92, 96, 80, 88, 66, 94, 86, 74]
  return (
    <div className="bg-white rounded-[4px] shadow-[0_2px_8px_rgba(0,0,0,0.08)] px-5 py-5">
      <p className="font-dm font-bold text-[12px] text-text-primary">{heading}</p>
      <div className="flex flex-col gap-1.5 mt-3">
        {widths.map((w, i) => (
          <span key={i} className="block h-1.5 rounded-full bg-[#d9d9de]" style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  )
}

const PDF_HEADINGS = [
  '3.1 Daily routine (see also 7.4)',
  '3.2 Feeding, general notes',
  '4. Medical history, 2019–present',
]

function PdfLoop() {
  // Page counter ticks along with the scroll; it never reaches the answer.
  const [page, setPage] = useState(3)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setPage((p) => (p >= 10 ? 1 : p + 1)), 1400)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="relative h-full bg-[#5b5b66] overflow-hidden">
      <div className="absolute inset-x-0 top-0 z-10 flex items-center gap-2 bg-[#2f2f36] px-4 py-3">
        <FileText size={16} className="text-white/80 shrink-0" />
        <span className="font-dm text-[14px] text-white truncate flex-1">Marjorie_care_FINAL_v3.pdf</span>
        <span className="font-dm text-[12px] text-white/70 tabular-nums shrink-0">
          {page} / 10
        </span>
      </div>
      <div className="loop-up flex flex-col pt-16 px-6" style={{ '--loop-dur': '10s' } as React.CSSProperties}>
        {[0, 1].map((copy) => (
          <div key={copy} className="flex flex-col gap-4 pb-4">
            {PDF_HEADINGS.map((h) => (
              <PdfPage key={h} heading={h} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function formatClock(minutesAfter7: number) {
  return `7:${String(minutesAfter7).padStart(2, '0')}`
}

/** A hand-drawn teardrop, traced from the reference sketch: one thick,
 *  round-capped white stroke, pointed at the top, flatter on the
 *  left, fuller on the right. No fill. */
function HandTear({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="120 105 160 265" className={className} aria-hidden="true">
      <path
        d="M160 122C185 150 228 190 245 220C262 255 262 300 250 320C240 338 210 345 190 352C165 360 140 345 137 310C135 275 150 215 155 175C158 150 158 130 160 122"
        fill="none"
        stroke="#ffffff"
        strokeWidth="28"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function AskAgainLoop() {
  // The clock runs from 7:02 to 7:58 and starts over: still "Delivered".
  const [mins, setMins] = useState(2)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setMins(41)
      return
    }
    const t = setInterval(() => setMins((m) => (m >= 58 ? 2 : m + 1)), 180)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="relative h-full bg-[#f4f4f6] overflow-hidden flex flex-col">
      <div className="flex items-center gap-3 bg-white px-4 py-3 border-b border-border-faint">
        {/* Round photo in a round slot (Shape Match Rule). */}
        <img src={MARJORIE_PHOTO} alt="" className="size-8 rounded-full object-cover" />
        <div className="min-w-0">
          <p className="font-dm font-bold text-[14px] text-text-primary leading-tight">Marjorie's owner</p>
          <p className="font-dm text-[12px] text-text-muted leading-tight">last seen 2h ago</p>
        </div>
      </div>
      <div className="flex-1 flex flex-col justify-center gap-2 px-4">
        <p className="self-end max-w-[85%] px-3 py-2 rounded-[16px] rounded-br-[4px] bg-cobalt text-white font-dm text-[14px] leading-snug">
          Sorry, one more question! Is it one scoop or two?
        </p>
        <p className="self-end font-dm text-[12px] text-text-muted">Delivered</p>
      </div>
      <div className="flex items-center justify-between gap-3 bg-white px-4 py-3 border-t border-border-faint">
        <div className="flex items-center gap-2">
          {/* Rounded-square photo, matching its rounded-square spot, with a
              hand-drawn tear under her eye. */}
          <div className="relative shrink-0">
            <img src={MARJORIE_PHOTO} alt="" className="size-10 rounded-[10px] object-cover" />
            <HandTear className="absolute left-[64%] top-[40%] w-[8px]" />
          </div>
          <p className="font-dm text-[14px] text-text-secondary leading-tight">
            Marjorie, still waiting
            <br />
            for breakfast
          </p>
        </div>
        <p className="font-outfit font-bold text-[32px] text-coral tabular-nums leading-none">{formatClock(mins)}</p>
      </div>
    </div>
  )
}

const LOOPS = [
  { title: 'Scroll the chat', body: 'Was it 7 or 7:30? It’s in there somewhere, between the duck and the vet.', Scene: ChatLoop },
  { title: 'Dig through the PDF', body: 'Ten pages. Breakfast is under “Misc.” Probably.', Scene: PdfLoop },
  { title: 'Ask the owner. Again.', body: 'Then wait, while a hungry dog stares at you.', Scene: AskAgainLoop },
]

export default function ProblemLoops({ className = '' }: { className?: string }) {
  return (
    <div className={`grid gap-6 md:grid-cols-3 ${className}`}>
      {LOOPS.map(({ title, body, Scene }) => (
        <div key={title}>
          <div aria-hidden="true" className="h-[320px] rounded-[28px] overflow-hidden shadow-[0_16px_40px_rgba(80,20,0,0.18)]">
            <Scene />
          </div>
          <p className="font-outfit font-bold text-[24px] text-white tracking-[-0.01em] mt-5">{title}</p>
          <p className="font-dm text-[16px] text-white/90 leading-relaxed mt-1">{body}</p>
        </div>
      ))}
    </div>
  )
}
