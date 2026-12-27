import { firstOutWalk, scheduleWithWalks } from './scheduleEntry'
import type { Dog, Stay, Task, TaskType } from '../types'
import { scheduleEntryDogName, stayDisplayName, stayingDogs } from './dogDisplay'
import { atTime, dayPartInfo, walkCoversTime } from './outingClock'

const TASK_TITLES: Record<TaskType, string> = {
  walk: 'Walk',
  meal: 'Meal',
  medication: 'Medication',
  potty: 'Potty break',
  other: 'Care task',
}

export function generateTasksForStay(dog: Dog, stay: Stay): Task[] {
  const tasks: Task[] = []
  const start = new Date(stay.startDate)
  const end = new Date(stay.endDate)

  // Walk through each day of the stay
  const current = new Date(start)
  current.setHours(0, 0, 0, 0)

  let taskIndex = 0

  // Entries limited to a dog who isn't on this stay are left out entirely
  const staying = new Set(stayingDogs(dog, stay.dogKeys).map((d) => d.key))
  const rule = dog.outingRule
  const schedule = scheduleWithWalks(dog.careSchedule, rule).filter((entry) => !entry.forDog || staying.has(entry.forDog))
  const stayDogName = stayDisplayName(dog, stay.dogKeys)
  const setWalkTimes = schedule.filter((e) => e.taskType === 'walk' && !e.dayPart).map((e) => e.time)

  const firstWalk = rule ? firstOutWalk(schedule, rule) : undefined

  while (current <= end) {
    for (const entry of schedule) {
      const [hours, minutes] = entry.time.split(':').map(Number)
      let scheduledTime = new Date(current)
      scheduledTime.setHours(hours, minutes, 0, 0)

      // Walks planned for a part of the day sit at the window's start; Today
      // labels them by the window instead of a clock time.
      const part = entry.taskType === 'walk' && entry.dayPart ? dayPartInfo(entry.dayPart) : null
      // The rough walk that's the first time out has a real time: first out.
      // Not on a day the dog arrives later than that — then it's still rough.
      const firstOutAt = firstWalk?.entry === entry ? atTime(current, firstWalk.time) : null
      const isFirstOut = !!firstOutAt && firstOutAt >= start
      if (isFirstOut) scheduledTime = firstOutAt
      // A window still open at drop-off counts from drop-off.
      else if (part && scheduledTime < start && atTime(current, part.end) > start) scheduledTime = new Date(start)

      // Skip tasks before stay start or after stay end
      if (scheduledTime < start || scheduledTime > end) continue

      const title = part ? `${part.label} walk` : entry.customTitle?.trim() || TASK_TITLES[entry.taskType] || 'Care task'

      tasks.push({
        id: `generated-${stay.id}-${taskIndex++}`,
        stayId: stay.id,
        dogId: dog.id,
        dogName: scheduleEntryDogName(dog, entry.forDog) ?? stayDogName,
        type: entry.taskType,
        title,
        scheduledTime: scheduledTime.toISOString(),
        note: part && !isFirstOut ? [`Around ${part.range}`, entry.note?.trim()].filter(Boolean).join(' · ') : entry.note || undefined,
        status: 'pending',
        dayPart: isFirstOut ? undefined : part?.key,
      })
    }

    if (rule) {
      const outings = [
        // The day's bookends are potty breaks, unless a walk sits right
        // there — then that walk is the first / last time out.
        ...(firstWalk || walkCoversTime(rule.wakeTime, setWalkTimes)
          ? []
          : [{ type: 'potty' as const, title: 'Morning potty', at: atTime(current, rule.wakeTime) }]),
        ...(walkCoversTime(rule.bedtime, setWalkTimes)
          ? []
          : [{ type: 'potty' as const, title: 'Before bed', at: atTime(current, rule.bedtime) }]),
      ]
      for (const o of outings) {
        if (o.at < start || o.at > end) continue
        tasks.push({
          id: `generated-${stay.id}-${taskIndex++}`,
          stayId: stay.id,
          dogId: dog.id,
          dogName: stayDogName,
          type: o.type,
          title: o.title,
          scheduledTime: o.at.toISOString(),
          status: 'pending',
        })
      }
    }

    current.setDate(current.getDate() + 1)
  }

  return tasks
}
