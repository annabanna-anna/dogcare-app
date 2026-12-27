import type { Task } from '../types'

// The alarm: an in-app sound that rings until it's stopped, as a louder
// option next to push reminders. Unlike push it needs no permission and no
// server — but a web app can only make its own sound while it's open, so it
// can't ring with the phone locked or the app closed (push covers that).
//
// This file holds the per-device settings, which tasks have already rung, and
// the sound itself. components/TaskAlarm decides when to ring.

// ─── Settings (this device only) ────────────────────────────────────────────

const SETTINGS_KEY = 'heypup-alarm'
const RUNG_KEY = 'heypup-alarm-rung'
const CHANGED_EVENT = 'heypup-alarm-changed'

export interface AlarmSettings {
  enabled: boolean
  /** How many minutes before each task to ring; 0 = on time. */
  minutes: number
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function getAlarmSettings(): AlarmSettings {
  return { enabled: false, minutes: 0, ...readJson<Partial<AlarmSettings>>(SETTINGS_KEY, {}) }
}

export function saveAlarmSettings(settings: AlarmSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  window.dispatchEvent(new Event(CHANGED_EVENT))
}

export function onAlarmSettingsChanged(callback: () => void): () => void {
  window.addEventListener(CHANGED_EVENT, callback)
  return () => window.removeEventListener(CHANGED_EVENT, callback)
}

// ─── What rings when ────────────────────────────────────────────────────────

/** A task still rings this long after its time, so opening the app a little
 *  late catches it, but reopening hours later doesn't set off a pile-up.
 *  Matches GRACE_MINUTES in the send-task-reminders function. */
export const ALARM_GRACE_MS = 10 * 60_000
export const SNOOZE_MINUTES = 5

/** Rung tasks → when to ring again (snoozed), or null once stopped. Keyed by
 *  time as well as id, so a task moved to a later time rings again. */
type RungMap = Record<string, { again: number | null; at: number }>

const rungKey = (task: Task) => `${task.id}@${new Date(task.scheduledTime).getTime()}`

/** When this task should ring next, or null if it shouldn't any more. */
export function nextRingAt(task: Task, leadMinutes: number, now: number): number | null {
  if (task.status !== 'pending') return null
  const rung = readJson<RungMap>(RUNG_KEY, {})[rungKey(task)]
  if (rung) return rung.again
  const scheduled = new Date(task.scheduledTime).getTime()
  if (now > scheduled + ALARM_GRACE_MS) return null
  return scheduled - leadMinutes * 60_000
}

/** Records that these tasks were stopped, or snoozed until `again`. */
export function markRung(tasks: Task[], again: number | null): void {
  const now = Date.now()
  const map = readJson<RungMap>(RUNG_KEY, {})
  for (const key of Object.keys(map)) {
    if (now - map[key].at > 24 * 60 * 60_000) delete map[key]
  }
  for (const task of tasks) map[rungKey(task)] = { again, at: now }
  localStorage.setItem(RUNG_KEY, JSON.stringify(map))
}

// ─── Sound ──────────────────────────────────────────────────────────────────

const RING_EVERY_MS = 1600
/** The sound gives up after this; the alarm stays on screen until stopped. */
const MAX_RING_MS = 60_000

let ctx: AudioContext | null = null
let stopCurrent: (() => void) | null = null

/** Browsers keep sound locked until the user touches the page, so this runs
 *  on taps (and must be called from one to have any effect). */
export function unlockAlarmSound(): void {
  if (!('AudioContext' in window)) return
  ctx ??= new AudioContext()
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
}

/** iPhones mute web audio when the ring/silent switch is on silent, unless
 *  the page says it's playing media. Safari only; ignored elsewhere. */
function setAudioSession(type: 'playback' | 'auto'): void {
  const session = (navigator as { audioSession?: { type: string } }).audioSession
  if (session) session.type = type
}

/** Two quick rising pairs of notes: "ding-ding, ding-ding". */
function chime(audio: AudioContext, out: AudioNode): void {
  const notes: [number, number][] = [[0, 880], [0.16, 1175], [0.48, 880], [0.64, 1175]]
  for (const [offset, frequency] of notes) {
    const start = audio.currentTime + 0.02 + offset
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'triangle'
    osc.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.8, start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28)
    osc.connect(gain).connect(out)
    osc.start(start)
    osc.stop(start + 0.3)
  }
}

/** Rings until the returned function is called (or MAX_RING_MS passes). */
export function startAlarmSound(durationMs = MAX_RING_MS): () => void {
  stopCurrent?.()
  unlockAlarmSound()
  setAudioSession('playback')

  const audio = ctx
  const out = audio?.createGain()
  if (audio && out) out.connect(audio.destination)

  let lastChime = -Infinity
  const ring = () => {
    // Skipped while locked: notes queued then would all play at once later.
    // Also skipped mid-chime, as unlocking can land right next to a tick.
    if (audio?.state === 'running' && out && performance.now() - lastChime > 1000) {
      lastChime = performance.now()
      chime(audio, out)
    }
    navigator.vibrate?.([200, 100, 200])
  }
  // If the sound was still locked, start the moment a tap unlocks it.
  const onStateChange = () => {
    if (audio?.state === 'running') ring()
  }
  audio?.addEventListener('statechange', onStateChange)
  ring()
  const interval = setInterval(ring, RING_EVERY_MS)
  const timeout = setTimeout(stop, durationMs)

  function stop() {
    if (stopCurrent !== stop) return
    stopCurrent = null
    clearInterval(interval)
    clearTimeout(timeout)
    audio?.removeEventListener('statechange', onStateChange)
    out?.disconnect()
    navigator.vibrate?.(0)
    setAudioSession('auto')
  }
  stopCurrent = stop
  return stop
}

/** One round of the alarm, so the sitter hears what to expect. */
export function previewAlarmSound(): void {
  startAlarmSound(RING_EVERY_MS - 100)
}
