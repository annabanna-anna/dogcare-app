import { useEffect, useState } from "react";
import { AlertTriangle, ArrowRight, Check } from "lucide-react";
import AboutPage from "./AboutPage";
import { APP_URL } from "../lib/host";
import { TASK_TYPE_STYLE } from "../components/taskTypeStyle";
import { LogoMark } from "../components/Logo";
import type { TaskType } from "../types";

/* Direction E from Figma (section 448:494): "From 'can you watch him?' to
   all set." The stage on the right loops through four steps:
   1. Nino's owner texts, you reply
   2. Start a stay sheet rises under Nino's card, the button gets tapped
   3. The day's tasks drop in, "+15 tasks" sticker lands
   4. A HeyPup push notification drops in: Nino's 8 AM walk is due
   5. The banner slides away and the list checks itself off, row by row
   Each scene remounts on entry, so its CSS entrance animations replay with
   their staggered delays (steps 3–5 share one mount, so the list
   doesn't re-enter before it gets checked off). Below the hero it's the shared AboutPage, with
   the problem + Without/With sections merged into one. */

const NINO_PHOTO = "/how-it-works/step1-nino-2.png";

// How long each scene stays on screen before the next one.
const SCENE_MS = [3600, 3000, 2600, 3000, 5200];
const SCENE_LABELS = [
  "Owner asks",
  "Start a stay",
  "Tasks ready",
  "Reminder",
  "Checked off",
];
const SCENE_REMINDER = 3;
const SCENE_CHECKING = 4;
const CHECK_START_MS = 300;
const CHECK_STEP_MS = 650;

/** Entrance with a per-element delay. */
function inAt(ms: number): React.CSSProperties {
  return { animationDelay: `${ms}ms` };
}

function TaskLine({
  time,
  type,
  title,
  note,
  done = false,
  className = "",
  style,
}: {
  time: string;
  type: TaskType;
  title: string;
  note?: string;
  done?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const { icon: Icon, bg } = TASK_TYPE_STYLE[type];
  return (
    <div className={`flex items-center gap-3 ${className}`} style={style}>
      <span className="w-[44px] sm:w-[52px] shrink-0 font-dm font-bold text-[12px] sm:text-[14px] text-text-secondary">
        {time}
      </span>
      <span
        className={`inline-flex items-center justify-center size-8 shrink-0 rounded-full transition-opacity duration-300 ${bg} ${
          done ? "opacity-40" : ""
        }`}
      >
        <Icon size={16} className="text-white" />
      </span>
      <span className="min-w-0 flex-1">
        {/* A real line-through (fading in via its color) rather than a drawn
            line, so it still sits on the text when a title wraps on phones. */}
        <span
          className={`block font-dm font-bold text-[16px] leading-tight line-through decoration-2 transition-[color,text-decoration-color] duration-300 ${
            done
              ? "text-text-muted decoration-coral"
              : "text-text-primary decoration-transparent"
          }`}
        >
          {title}
        </span>
        {/* Notes are dropped on phones so the list stays clear of the
            progress bar at the bottom of the stage. */}
        {note && (
          <span
            className={`hidden sm:block font-dm text-[14px] leading-snug transition-colors duration-300 ${
              done ? "text-text-muted" : "text-text-secondary"
            }`}
          >
            {note}
          </span>
        )}
      </span>
      <span
        className={`inline-flex items-center justify-center size-7 shrink-0 rounded-full border-2 transition-colors duration-200 ${
          done ? "bg-coral border-coral" : "border-border-light"
        }`}
      >
        {done && (
          <Check size={16} strokeWidth={3.5} className="check-pop text-white" />
        )}
      </span>
    </div>
  );
}

function AllergyTag() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-coral text-white font-dm font-bold text-[12px] px-2.5 py-1">
      <AlertTriangle size={12} strokeWidth={2.5} />
      Allergic to chicken
    </span>
  );
}

function NinoHeader() {
  return (
    <div className="flex items-center gap-4">
      {/* Concentric with the card: 32px card corner − 20px padding = 12px. */}
      <img
        src={NINO_PHOTO}
        alt=""
        className="size-20 shrink-0 rounded-[12px] object-cover"
      />
      <div className="min-w-0">
        <p className="font-outfit font-bold text-text-primary tracking-[-0.02em] leading-none text-[24px]">
          Nino
        </p>
        <p className="font-dm text-[14px] text-text-secondary mt-1">
          Corgi &amp; Pomeranian
        </p>
        <div className="mt-1.5">
          <AllergyTag />
        </div>
      </div>
    </div>
  );
}

function Bubble({
  children,
  out = false,
  delay,
}: {
  children: React.ReactNode;
  out?: boolean;
  delay: number;
}) {
  return (
    <div
      className={`e-pop max-w-[86%] px-5 py-3 rounded-[24px] font-dm text-[18px] leading-snug shadow-[0_8px_24px_rgba(13,20,77,0.16)] ${
        out
          ? "self-end bg-coral text-white rounded-br-[6px]"
          : "self-start bg-white text-text-primary rounded-bl-[6px]"
      }`}
      style={inAt(delay)}
    >
      {children}
    </div>
  );
}

function SceneAsk() {
  return (
    <div className="flex flex-col gap-3 w-full max-w-[440px]">
      <div className="e-pop flex items-center gap-3 mb-1" style={inAt(0)}>
        {/* Round photo in a round slot (Shape Match Rule). */}
        <img
          src={NINO_PHOTO}
          alt=""
          className="size-10 rounded-full object-cover"
        />
        <span className="font-dm font-bold text-[16px] text-white">
          Nino's owner
        </span>
      </div>
      <Bubble delay={200}>Hey! Can you watch Nino this weekend?</Bubble>
      <Bubble delay={1000}>Fri to Sun. I'll drop him off at 6</Bubble>
      <Bubble out delay={1900}>
        Of course! See you Friday at 6
      </Bubble>
    </div>
  );
}

function SceneStay() {
  return (
    <div className="w-full max-w-[460px] flex flex-col gap-6">
      <div className="e-pop bg-white rounded-[32px] p-5 rotate-[-1.5deg] shadow-[0_16px_40px_rgba(13,20,77,0.2)] mx-2">
        <NinoHeader />
      </div>
      <div
        className="e-slide-up bg-white rounded-[32px] p-6 shadow-[0_-8px_40px_rgba(13,20,77,0.24)]"
        style={inAt(400)}
      >
        <p className="font-outfit font-bold text-[28px] text-text-primary tracking-[-0.02em]">
          Start a stay
        </p>
        <div className="grid grid-cols-2 gap-3 mt-4">
          {[
            ["Drop-off", "Fri · 6:00 PM"],
            ["Pick-up", "Sun · 5:00 PM"],
          ].map(([label, value], i) => (
            <div key={label} className="rounded-[16px] bg-card px-4 py-3">
              <p className="font-dm font-bold text-[12px] uppercase tracking-[0.06em] text-text-muted">
                {label}
              </p>
              <p
                className="e-pop font-dm font-bold text-[16px] text-text-primary"
                style={inAt(900 + i * 250)}
              >
                {value}
              </p>
            </div>
          ))}
        </div>
        <div className="relative mt-5">
          <div
            className="e-press flex items-center justify-center gap-2 rounded-full bg-coral py-4 font-dm font-bold text-[18px] text-white"
            style={inAt(1900)}
          >
            Start stay
            <ArrowRight size={20} />
          </div>
          <span
            aria-hidden="true"
            className="e-tap absolute left-[62%] top-1/2 -mt-8 -ml-8 size-16 rounded-full bg-white/40 border-[3px] border-white"
            style={inAt(1800)}
          />
        </div>
      </div>
    </div>
  );
}

function SceneTasks({
  checking,
  reduced,
}: {
  checking: boolean;
  reduced: boolean;
}) {
  const rows: [string, TaskType, string, string | undefined][] = [
    ["8 AM", "walk", "Morning walk", "On leash, avoid dog parks"],
    ["9 AM", "meal", "Breakfast", "Two cups dry kibble · no chicken"],
    ["9 AM", "medication", "Medication", "One tablet with breakfast"],
    ["12 PM", "potty", "Potty break", undefined],
    ["5 PM", "meal", "Dinner", "Two cups dry kibble · no chicken"],
  ];
  const [doneCount, setDoneCount] = useState(reduced ? rows.length : 0);

  useEffect(() => {
    if (!checking || reduced) return;
    const timers = rows.map((_, i) =>
      setTimeout(() => setDoneCount(i + 1), CHECK_START_MS + i * CHECK_STEP_MS),
    );
    return () => timers.forEach(clearTimeout);
  }, [checking, reduced, rows.length]);

  const allDone = doneCount === rows.length;
  return (
    <div className="relative w-full max-w-[460px]">
      <div className="e-pop bg-white rounded-[32px] p-6 rotate-[1deg] shadow-[0_16px_40px_rgba(13,20,77,0.22)]">
        <p className="font-dm font-bold text-[12px] uppercase tracking-[0.06em] text-coral">
          Today · Saturday
        </p>
        <div className="flex items-center gap-3 mt-2">
          <img
            src={NINO_PHOTO}
            alt=""
            className="size-10 rounded-[12px] object-cover"
          />
          <p className="font-outfit font-bold text-[26px] text-text-primary tracking-[-0.02em]">
            Nino's stay
          </p>
        </div>
        <div className="flex flex-col gap-3 mt-4">
          {rows.map(([time, type, title, note], i) => (
            <TaskLine
              key={i}
              time={time}
              type={type}
              title={title}
              note={note}
              done={i < doneCount}
              className="e-drop"
              style={inAt(300 + i * 160)}
            />
          ))}
        </div>
      </div>
      <div
        className="e-slap absolute -top-6 -right-2 sm:-right-6 rotate-[8deg] rounded-[24px] bg-coral px-5 py-3 text-center shadow-[0_8px_0_rgba(0,0,0,0.14)]"
        style={inAt(1400)}
      >
        {/* Keyed so the bump replays when the sticker flips to "All done!". */}
        <div
          key={allDone ? "done" : "added"}
          className={allDone ? "badge-bump" : ""}
        >
          <p className="font-outfit font-bold text-[30px] text-white leading-none tracking-[-0.02em]">
            {allDone ? "All done!" : "+15 tasks"}
          </p>
          <p className="font-dm font-bold text-[12px] uppercase tracking-[0.06em] text-white mt-1">
            {allDone ? "Saturday, sorted" : "Fri – Sun, all set"}
          </p>
        </div>
      </div>
    </div>
  );
}
/** Push-notification banner, styled after the system banner a sitter sees
 *  on their lock screen — the app icon is the real HeyPup mark, and the
 *  copy is the service worker's own "due" phrasing for a walk (public/sw.js). */
function ReminderBanner({ show }: { show: boolean }) {
  return (
    <div
      className={`absolute inset-x-4 sm:inset-x-6 top-4 sm:top-6 z-20 flex items-start gap-3 rounded-[24px] bg-white/95 backdrop-blur p-4 shadow-[0_16px_40px_rgba(13,20,77,0.32)] transition-all ${
        show
          ? "translate-y-0 opacity-100 duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)]"
          : "-translate-y-[140%] opacity-0 duration-300 ease-in"
      }`}
    >
      {/* Rounded-square icon on a rounded card: 24px card − 16px padding ≈ the icon's own corner. */}
      <LogoMark size={40} className="shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-dm font-bold text-[14px] text-text-primary">
            HeyPup
          </p>
          <p className="font-dm text-[12px] text-text-muted">now</p>
        </div>
        <p className="font-dm font-bold text-[16px] text-text-primary leading-snug">
          Walkies! Nino's ready to go
        </p>
        <p className="font-dm text-[14px] text-text-secondary leading-snug">
          Morning walk (8 AM)
        </p>
      </div>
    </div>
  );
}

function StayStage() {
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Reduced motion: hold on the payoff, no looping.
  const [scene, setScene] = useState(reduced ? SCENE_CHECKING : 0);
  const [loop, setLoop] = useState(0);
  // Bumped on every tap of the progress bar, so the chosen step (and the
  // task list, if it's one of steps 3–5) replays from its start.
  const [jump, setJump] = useState(0);

  function goTo(i: number) {
    setScene(i);
    setJump((j) => j + 1);
  }

  useEffect(() => {
    if (reduced) return;
    const t = setTimeout(() => {
      setScene((s) => (s + 1) % SCENE_MS.length);
      if (scene === SCENE_MS.length - 1) setLoop((l) => l + 1);
    }, SCENE_MS[scene]);
    return () => clearTimeout(t);
  }, [scene, reduced, jump]);

  // Steps 3–5 are one mount of SceneTasks: the list drops in, the reminder
  // lands on top of it, then it checks itself off without re-entering.
  const mountKey = `${loop}-${jump}-${Math.min(scene, 2)}`;
  return (
    <div className="w-full max-w-[560px] justify-self-center">
      <div className="relative overflow-hidden rounded-[36px] bg-cobalt h-[600px] sm:h-[640px] flex items-center justify-center px-6">
        <div aria-hidden="true" className="absolute -top-20 -left-16 size-56 rounded-full bg-white/10" />
        <div aria-hidden="true" className="absolute -bottom-16 -right-12 size-48 rounded-full bg-white/10" />
        <div aria-hidden="true" className="contents">
          <ReminderBanner show={scene === SCENE_REMINDER} />
          {/* z-0 makes the list its own stacking layer, so the banner always
              sits above the "+15 tasks" sticker; the list eases down to make room. */}
          <div
            className={`relative z-0 w-full transition-transform duration-500 ease-out ${
              scene === SCENE_REMINDER ? "translate-y-12" : "translate-y-0"
            }`}
          >
            <div key={mountKey} className="relative w-full flex justify-center">
              {scene === 0 && <SceneAsk />}
              {scene === 1 && <SceneStay />}
              {scene >= 2 && (
                <SceneTasks
                  checking={scene === SCENE_CHECKING}
                  reduced={reduced}
                />
              )}
            </div>
          </div>
        </div>
        {/* Story-style progress bar: past steps full, the current one fills
            over its own duration, later ones empty. Each segment is a
            button with a tall hit area, so a visitor can tap back to any
            step. Keyed per play so the fill restarts with the step. It runs
            flush along the bottom edge; the stage's rounded corners clip
            the two outer ends. */}
        <div className="absolute inset-x-0 bottom-0 z-30 flex gap-0.5">
          {SCENE_LABELS.map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Show step ${i + 1}: ${label}`}
              aria-current={i === scene ? "step" : undefined}
              className="group flex-1 pt-5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white"
            >
              <span className="relative block h-1 bg-white/30 overflow-hidden transition-[height] group-hover:h-1.5">
                <span
                  key={i === scene ? `${loop}-${jump}-${scene}` : "static"}
                  className={`absolute inset-0 bg-white origin-left ${
                    i < scene || reduced
                      ? "scale-x-100"
                      : i === scene
                        ? "story-fill"
                        : "scale-x-0"
                  }`}
                  style={
                    i === scene && !reduced
                      ? { animationDuration: `${SCENE_MS[i]}ms` }
                      : undefined
                  }
                />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function StayHero() {
  return (
    <section className="mx-auto max-w-[1180px] [--page-pad:24px] md:[--page-pad:40px] lg:[--page-pad:48px] xl:[--page-pad:64px] px-[var(--page-pad)] pt-12 pb-20 sm:pt-20 sm:pb-24 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] xl:grid-cols-[minmax(0,1fr)_560px] lg:gap-14 lg:items-center">
      <div>
        <p className="rise-in font-dm font-bold text-[14px] uppercase tracking-[0.08em] text-coral">
          Task-tracking web app for dog sitters
        </p>
        <h1
          className="rise-in font-outfit font-bold text-cobalt leading-[0.98] tracking-[-0.03em] text-[clamp(2.5rem,5.2vw,4.5rem)] mt-4 [&>span]:whitespace-nowrap"
          style={inAt(60)}
        >
          <span className="block">From “can you</span>
          <span className="block">watch him?”</span>
          <span className="block text-coral">to all set.</span>
        </h1>
        <p
          className="rise-in font-dm text-[18px] sm:text-[20px] text-text-secondary leading-relaxed mt-6 max-w-[44ch]"
          style={{ ...inAt(140), textWrap: "pretty" }}
        >
          Their routine's already saved. Start a stay, and today's walks, meals
          and meds line up on your list.
        </p>
        <div className="rise-in flex flex-wrap gap-3 mt-8" style={inAt(220)}>
          <a
            href={APP_URL}
            className="inline-flex items-center gap-2 rounded-full bg-coral px-6 py-3.5 font-dm font-bold text-[16px] text-white hover:bg-coral-deep transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-primary"
          >
            Start tracking
            <ArrowRight size={18} />
          </a>
          <a
            href="#how-it-works"
            className="inline-flex items-center gap-2 rounded-full bg-white border-2 border-text-primary px-6 py-3.5 font-dm font-bold text-[16px] text-text-primary hover:bg-card transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral"
          >
            See how it works
          </a>
        </div>
      </div>
      <div className="rise-in" style={inAt(300)}>
        <StayStage />
      </div>
    </section>
  );
}

export default function AboutPageE() {
  return <AboutPage hero={<StayHero />} combinedProblem scatterCta horizontalSteps />;
}
