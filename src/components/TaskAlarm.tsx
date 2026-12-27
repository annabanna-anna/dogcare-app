import { useEffect, useRef, useState } from 'react'
import Button from './Button'
import { TASK_TYPE_STYLE } from './taskTypeStyle'
import { listReminderTasks } from '../lib/reminders'
import {
  ALARM_GRACE_MS,
  SNOOZE_MINUTES,
  getAlarmSettings,
  markRung,
  nextRingAt,
  onAlarmSettingsChanged,
  startAlarmSound,
  unlockAlarmSound,
} from '../lib/alarm'
import { dayPartInfo } from '../utils/outingClock'
import { formatTime } from '../utils/dateUtils'
import type { Task } from '../types'

const CHECK_EVERY_MS = 30_000
/** How far back to look, so a snoozed task is still found after its time. */
const LOOK_BACK_MS = 60 * 60_000 + ALARM_GRACE_MS

/** Rings for tasks as they come due, on every signed-in screen, when Alarm
 *  sound is on in Settings. Renders nothing until something rings. */
export default function TaskAlarm() {
  const [settings, setSettings] = useState(getAlarmSettings)
  const [ringing, setRinging] = useState<Task[]>([])
  const { enabled, minutes } = settings

  useEffect(() => onAlarmSettingsChanged(() => setSettings(getAlarmSettings())), [])

  useEffect(() => {
    if (!enabled) return
    // Any tap keeps the sound unlocked — iPhones lock it again after the app
    // has been in the background.
    window.addEventListener('click', unlockAlarmSound, true)
    return () => window.removeEventListener('click', unlockAlarmSound, true)
  }, [enabled])

  useEffect(() => {
    if (!enabled) {
      setRinging([])
      return
    }
    let cancelled = false
    let run = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    let tasks: Task[] = []

    async function check() {
      const thisRun = ++run
      clearTimeout(timer)
      const from = Date.now()
      try {
        // Read fresh each time, so tasks just checked off, moved or added
        // (here or on another device) are right.
        const fresh = await listReminderTasks(
          new Date(from - LOOK_BACK_MS).toISOString(),
          new Date(from + minutes * 60_000 + 2 * CHECK_EVERY_MS).toISOString(),
        )
        if (thisRun === run) tasks = fresh
      } catch {
        // Offline — ring from the last list we got rather than stay silent.
      }
      if (cancelled || thisRun !== run) return

      const now = Date.now()
      const times = tasks
        .map((task) => ({ task, at: nextRingAt(task, minutes, now) }))
        .filter((t): t is { task: Task; at: number } => t.at !== null)
      const due = times.filter((t) => t.at <= now).map((t) => t.task)
      setRinging((prev) =>
        prev.length === due.length && prev.every((t, i) => t.id === due[i].id) ? prev : due,
      )
      const upcoming = times.filter((t) => t.at > now).map((t) => t.at - now)
      timer = setTimeout(() => void check(), Math.min(CHECK_EVERY_MS, ...upcoming))
    }

    const onVisible = () => {
      if (document.visibilityState === 'visible') void check()
    }
    void check()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [enabled, minutes])

  // Ring again from the top when another task joins, stop when none are left.
  const ringingIds = ringing.map((t) => t.id).join()
  useEffect(() => {
    if (ringingIds) return startAlarmSound()
  }, [ringingIds])

  const stopRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (ringingIds) stopRef.current?.querySelector('button')?.focus()
  }, [ringingIds])

  if (ringing.length === 0) return null

  function dismiss(again: number | null) {
    markRung(ringing, again)
    setRinging([])
  }

  return (
    // Above every sheet and dialog (z-70), below the splash (z-100).
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center px-6"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="task-alarm-title"
    >
      <div className="absolute inset-0 bg-black/40" />
      <div className="relative w-full max-w-[380px] bg-cream rounded-[22px] p-6">
        <p id="task-alarm-title" className="font-outfit font-bold text-[22px] text-text-primary leading-tight mb-4">
          {ringing.length === 1 ? 'Task reminder' : `${ringing.length} task reminders`}
        </p>
        <ul className="flex flex-col gap-4 mb-6 max-h-[40svh] overflow-y-auto">
          {ringing.map((task) => {
            const { icon: Icon, bg } = TASK_TYPE_STYLE[task.type] ?? TASK_TYPE_STYLE.other
            return (
              <li key={task.id} className="flex items-center gap-3">
                <span className={`size-10 rounded-full flex items-center justify-center shrink-0 ${bg}`}>
                  <Icon size={20} className="text-white" />
                </span>
                <div className="min-w-0">
                  <p className="font-dm font-bold text-[16px] text-text-primary leading-tight">
                    {task.dogName} · {task.title}
                  </p>
                  <p className="font-dm text-[14px] text-text-secondary">
                    {task.dayPart ? dayPartInfo(task.dayPart).short : formatTime(task.scheduledTime)}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
        <div ref={stopRef} className="flex flex-col gap-2">
          <Button fullWidth size="lg" onClick={() => dismiss(null)}>
            Stop alarm
          </Button>
          <Button
            fullWidth
            variant="ghost"
            onClick={() => dismiss(Date.now() + SNOOZE_MINUTES * 60_000)}
          >
            Snooze {SNOOZE_MINUTES} min
          </Button>
        </div>
      </div>
    </div>
  )
}
