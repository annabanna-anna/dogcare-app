import type { OutingRule, Stay, Task } from '../types'
import { toLocalDateKey } from './dateUtils'
import { OUTING_TYPES, atTime, dayPartInfo, planOutings, type PlannedOuting } from './outingClock'

// What Today shows for one stay on one day. Reminders are planned with the
// same functions (lib/reminders), so they go off at the times on screen.

/** What a stay's clock counts from: the later of the last checked-off walk or
 *  potty break and the "when was the dog last out?" answer. */
export function lastOutOf(stay: Stay, latest?: Task | null): { at: Date; label: string; task?: Task } | null {
  const taskAt = latest?.completedAt ? new Date(latest.completedAt) : null
  const stayAt = stay.lastOutAt ? new Date(stay.lastOutAt) : null
  if (latest && taskAt && (!stayAt || taskAt >= stayAt)) {
    return { at: taskAt, label: `the ${latest.title.toLowerCase()}`, task: latest }
  }
  return stayAt ? { at: stayAt, label: 'last out' } : null
}

/** A stay's walks and potty breaks still to do on `day`. */
export function pendingOutingsOn(tasks: Task[], stayId: string, day: Date): Task[] {
  const key = toLocalDateKey(day)
  return tasks.filter(
    (t) =>
      t.stayId === stayId &&
      t.status === 'pending' &&
      OUTING_TYPES.includes(t.type) &&
      toLocalDateKey(new Date(t.scheduledTime)) === key,
  )
}

/** Plans a stay's day: rough walks placed in their windows, potty breaks in
 *  the gaps. Nothing logged yet → no plan. */
export function planStayDay(input: {
  stay: Stay
  rule: OutingRule
  last: ReturnType<typeof lastOutOf>
  tasks: Task[]
  day: Date
  now: Date
}): { plan: PlannedOuting[]; passed: Set<string> } {
  const { stay, rule, last, tasks, day, now } = input
  const outings = pendingOutingsOn(tasks, stay.id, day)
  // On the first day, a long walk whose window closed before the clock
  // started (or before now, if it hasn't) is past — we can't know whether
  // it happened, so it moves to past tasks instead of showing overdue.
  const firstDay = toLocalDateKey(new Date(stay.startDate)) === toLocalDateKey(day)
  const startedAt = stay.lastOutAt ? new Date(stay.lastOutAt) : last ? null : now
  const passed = new Set(
    outings
      .filter((t) => {
        if (!firstDay || !startedAt || !t.dayPart) return false
        return atTime(new Date(t.scheduledTime), dayPartInfo(t.dayPart).end) <= startedAt
      })
      .map((t) => t.id),
  )
  const plan = last
    ? planOutings({
        lastOut: last.at,
        lastLabel: last.label,
        rule,
        pending: outings.filter((t) => !passed.has(t.id)),
        today: day,
        until: new Date(stay.endDate),
      })
    : []
  return { plan, passed }
}
