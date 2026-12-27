import { supabase } from './supabase'
import { listDogs } from './dogs'
import { listStays } from './stays'
import { getLastOuting, listTasksBetween, mapTaskRow } from './tasks'
import { stayDisplayName } from '../utils/dogDisplay'
import { addDays } from '../utils/dateUtils'
import { lastOutOf, planStayDay } from '../utils/stayPlan'
import type { Task } from '../types'
import type { Database } from './database.types'

// Reminders for the times the going-out clock works out ("~3:43 PM"). Those
// times only exist on Today's screen, but push reminders are sent by a server
// job, so they're saved whenever something changes them:
//
// - a rough walk's planned time goes in tasks.remind_at (empty → the reminder
//   goes out when the walk's window opens);
// - potty breaks between walks aren't tasks, so they get rows of their own in
//   planned_reminders.
//
// Today and tomorrow are planned, so reminders still go out if HeyPup isn't
// opened in the morning.

type PlannedInsert = Database['public']['Tables']['planned_reminders']['Insert']

/** Keep in step with GRACE_MINUTES in the send-task-reminders function. */
const GRACE_MS = 10 * 60_000

const sameTime = (a: string | null | undefined, b: string | null) =>
  a && b ? new Date(a).getTime() === new Date(b).getTime() : !a && !b

async function syncNow(): Promise<void> {
  const { data: auth } = await supabase.auth.getSession()
  const ownerId = auth.session?.user.id
  if (!ownerId) return

  const now = new Date()
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const days = [today, addDays(today, 1)]
  const end = addDays(today, 2)
  end.setMilliseconds(-1)
  const [dogs, stays, tasks] = await Promise.all([
    listDogs(),
    listStays(),
    listTasksBetween(today.toISOString(), end.toISOString()),
  ])

  const walkTimes = new Map<string, string>()
  const potties: PlannedInsert[] = []
  await Promise.all(
    stays
      .filter((s) => new Date(s.startDate) <= now && new Date(s.endDate) >= now)
      .map(async (stay) => {
        const dog = dogs.find((d) => d.id === stay.dogId)
        if (!dog?.outingRule) return
        const last = lastOutOf(stay, await getLastOuting(stay.id))
        for (const day of days) {
          for (const p of planStayDay({ stay, rule: dog.outingRule, last, tasks, day, now }).plan) {
            if (p.taskId) walkTimes.set(p.taskId, p.at.toISOString())
            else if (p.at.getTime() > now.getTime() - GRACE_MS) {
              potties.push({
                owner_id: ownerId,
                stay_id: stay.id,
                dog_name: stayDisplayName(dog, stay.dogKeys),
                title: 'Potty break',
                type: 'potty',
                remind_for: p.at.toISOString(),
              })
            }
          }
        }
      }),
  )

  // Walks: a new time means a new reminder, even if the old one went out.
  const walkWrites = tasks
    .filter((t) => t.dayPart && t.status === 'pending')
    .map((t) => ({ id: t.id, was: t.remindAt, at: walkTimes.get(t.id) ?? null }))
    .filter((w) => !sameTime(w.was, w.at))
    .map((w) =>
      supabase
        .from('tasks')
        // Losing its time (the log was undone) isn't news worth a reminder.
        .update({ remind_at: w.at, ...(w.at ? { reminder_sent_at: null } : {}) })
        .eq('id', w.id),
    )

  // Potty breaks: drop the ones no longer planned, add the new ones. A time
  // that's still planned keeps its row, so it never notifies twice.
  const { data: existing, error } = await supabase.from('planned_reminders').select('id, stay_id, remind_for')
  if (error) throw error
  const key = (r: { stay_id: string; remind_for: string }) => `${r.stay_id}|${new Date(r.remind_for).getTime()}`
  const wanted = new Set(potties.map(key))
  const stale = existing.filter((r) => !wanted.has(key(r))).map((r) => r.id)
  const results = await Promise.all([
    ...walkWrites,
    ...(stale.length ? [supabase.from('planned_reminders').delete().in('id', stale)] : []),
    ...(potties.length
      ? [supabase.from('planned_reminders').upsert(potties, { onConflict: 'stay_id,remind_for', ignoreDuplicates: true })]
      : []),
  ])
  const failed = results.find((r) => r.error)
  if (failed?.error) throw failed.error
}

let timer: ReturnType<typeof setTimeout> | undefined
let running: Promise<void> = Promise.resolve()

/** Brings saved reminder times back in step with the plan. Call it after
 *  anything that moves an outing has been saved. Best-effort: calls close
 *  together run once, one run at a time, and a failure (offline, or a database
 *  without the columns yet) leaves reminders as they were. */
export function syncReminders(): void {
  clearTimeout(timer)
  timer = setTimeout(() => {
    running = running.then(syncNow).catch((e) => console.warn('Could not update reminder times', e))
  }, 400)
}

/** Everything due a reminder between two times, as tasks whose scheduledTime is
 *  the time to remind for. What the in-app alarm rings from. */
export async function listReminderTasks(startIso: string, endIso: string): Promise<Task[]> {
  const [scheduled, moved, planned] = await Promise.all([
    listTasksBetween(startIso, endIso),
    supabase.from('tasks').select('*').gte('remind_at', startIso).lte('remind_at', endIso),
    supabase.from('planned_reminders').select('*').gte('remind_for', startIso).lte('remind_for', endIso),
  ])
  // The last two come back empty on a database that predates them.
  return [
    ...scheduled.filter((t) => !t.remindAt),
    ...(moved.data ?? []).map((row) => ({
      ...mapTaskRow(row),
      scheduledTime: row.remind_at!,
      dayPart: undefined,
    })),
    ...(planned.data ?? []).map(
      (row): Task => ({
        id: `planned-${row.id}`,
        stayId: row.stay_id,
        dogId: '',
        dogName: row.dog_name,
        type: row.type,
        title: row.title,
        scheduledTime: row.remind_for,
        status: 'pending',
      }),
    ),
  ]
}
