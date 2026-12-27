import type { CareScheduleEntry, OutingRule } from '../types'
import { dayPartInfo } from './outingClock'

/** Only "Other" tasks carry a title. Older setups saved titled meals (e.g.
 *  Snack time) and named medicines — a titled meal becomes Other, and any
 *  other title moves to the front of the note so nothing is lost. */
export function normalizeScheduleEntry(e: CareScheduleEntry): CareScheduleEntry {
  if (e.taskType === 'other' || e.customTitle === undefined) return { ...e }
  if (e.taskType === 'meal') return { ...e, taskType: 'other' }
  const { customTitle, ...rest } = e
  const title = customTitle.trim()
  const note = e.note?.trim() ?? ''
  if (!title || note.toLowerCase().includes(title.toLowerCase())) return { ...rest, note }
  return { ...rest, note: note ? `${title} · ${note}` : title }
}

/** The schedule with every planned walk in it. Setup saves rough walks on the
 *  going-out rule (dayPartWalks) and ignores set-time walks unless the rule
 *  uses them; here each walk that counts is an entry, rough ones with a dayPart. */
export function scheduleWithWalks(careSchedule: CareScheduleEntry[], rule: OutingRule | null): CareScheduleEntry[] {
  // A rough walk's time always follows its window, even if saved when the
  // window started at another hour.
  const schedule = careSchedule
    .map(normalizeScheduleEntry)
    .map((e) => (e.dayPart ? { ...e, time: dayPartInfo(e.dayPart).start } : e))
  if (!rule || rule.longWalks === 'set-times') return schedule
  const others = schedule.filter((e) => e.taskType !== 'walk')
  if (rule.longWalks === 'unsure') return others
  return [
    ...others,
    ...rule.dayPartWalks.map((w) => ({
      time: dayPartInfo(w.dayPart).start,
      taskType: 'walk' as const,
      note: w.note ?? '',
      dayPart: w.dayPart,
    })),
  ].sort((a, b) => a.time.localeCompare(b.time))
}
