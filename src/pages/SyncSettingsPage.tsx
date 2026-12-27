import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import {
  CalendarDays,
  Bell,
  AlarmClock,
  ChevronRight,
  CheckCircle2,
  Circle,
  Shield,
  LogOut,
  AlertCircle,
  Info,
  ExternalLink,
  Bug,
  Mail,
  Trash2,
} from 'lucide-react'
import { MARKETING_URL } from '../lib/host'
import PageHeader from '../components/PageHeader'
import Button from '../components/Button'
import Switch from '../components/Switch'
import {
  connectGoogleCalendar,
  disconnectGoogleCalendar,
  isGoogleCalendarConnected,
  isPushEnabled,
  setPushEnabled,
  getLastPushError,
  getLastPullError,
  listUpcomingGoogleEvents,
  onGoogleConnectionChanged,
} from '../lib/googleCalendar'
import {
  enablePushReminders,
  disablePushReminders,
  isPushReminderEnabled,
  getReminderMinutes,
  setReminderMinutes as savePushReminderMinutes,
} from '../lib/pushNotifications'
import { getAlarmSettings, previewAlarmSound, saveAlarmSettings } from '../lib/alarm'
import type { AlarmSettings } from '../lib/alarm'

function PurposeRow({ done, label, soon }: { done: boolean; label: string; soon?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      {done ? (
        <CheckCircle2 size={16} className="text-coral shrink-0" />
      ) : (
        <Circle size={16} className="text-[#d1d5db] shrink-0" />
      )}
      <p className="font-dm text-[14px] text-text-secondary min-w-0">
        {label}
        {soon && <span className="text-text-muted"> (soon)</span>}
      </p>
    </div>
  )
}

function SettingRow({
  icon,
  label,
  description,
  right,
  danger = false,
}: {
  icon: React.ReactNode
  label: string
  description?: string
  right?: React.ReactNode
  danger?: boolean
}) {
  return (
    <div className="flex items-center gap-3 py-4">
      <div
        className={`size-9 rounded-[10px] flex items-center justify-center shrink-0 ${
          danger ? 'bg-[#fee2e2] text-[#b91c1c]' : 'bg-[#f3f4f6] text-text-secondary'
        }`}
      >
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-dm font-bold text-[16px] text-text-primary leading-none">
          {label}
        </p>
        {description && (
          <p className="font-dm text-[14px] text-text-secondary mt-0.5">{description}</p>
        )}
      </div>
      {right}
    </div>
  )
}

const LEAD_OPTIONS = [0, 5, 10, 15, 30, 60]

/** Pills for how long before a task to remind — shared by push and alarm. */
function LeadTimePicker({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (minutes: number) => void
}) {
  return (
    <div role="group" aria-label={label}>
      <p className="font-dm font-bold text-[14px] text-text-secondary uppercase tracking-widest mb-3">
        {label}
      </p>
      <div className="flex gap-2 flex-wrap">
        {LEAD_OPTIONS.map((min) => (
          <button
            key={min}
            type="button"
            aria-pressed={value === min}
            onClick={() => onChange(min)}
            className={`px-4 py-2 rounded-full font-dm font-bold text-[14px] border transition-colors ${
              value === min
                ? 'bg-coral border-coral text-white'
                : 'bg-white border-border-light text-text-secondary'
            }`}
          >
            {min === 0 ? 'On time' : min < 60 ? `${min}m` : '1h'}
          </button>
        ))}
      </div>
    </div>
  )
}

function FeedbackModal({
  type,
  defaultEmail,
  onClose,
}: {
  type: 'bug' | 'contact'
  defaultEmail: string | null
  onClose: () => void
}) {
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState(defaultEmail ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  async function submit() {
    if (!message.trim()) return
    setSubmitting(true)
    setError(null)
    try {
      const { data } = await supabase.auth.getUser()
      const ownerId = data.user?.id
      if (!ownerId) throw new Error('You need to be signed in to send this.')
      const { error: insertError } = await supabase.from('feedback_reports').insert({
        owner_id: ownerId,
        type,
        message: message.trim(),
        contact_email: email.trim() || null,
        page_context: window.location.pathname,
      })
      if (insertError) throw insertError
      setSent(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send this. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center px-6">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-[380px] bg-cream rounded-[22px] p-6">
        {sent ? (
          <>
            <p className="font-outfit font-bold text-[20px] text-text-primary leading-tight mb-2">
              Thanks!
            </p>
            <p className="font-dm text-[14px] text-text-secondary leading-relaxed mb-5">
              {type === 'bug'
                ? "We've got your bug report and will look into it."
                : "We've got your message and will get back to you if you left an email."}
            </p>
            <Button fullWidth variant="ghost" onClick={onClose}>
              Done
            </Button>
          </>
        ) : (
          <>
            <p className="font-outfit font-bold text-[20px] text-text-primary leading-tight mb-2">
              {type === 'bug' ? 'Report a bug' : 'Contact us'}
            </p>
            <p className="font-dm text-[14px] text-text-secondary leading-relaxed mb-4">
              {type === 'bug'
                ? 'Tell us what happened and what you expected instead.'
                : "Questions, feedback, anything — we'd love to hear it."}
            </p>
            {error && (
              <div className="flex items-start gap-2 bg-[#fee2e2] rounded-[12px] px-3 py-2.5 mb-3">
                <AlertCircle size={16} className="text-[#b91c1c] shrink-0 mt-0.5" />
                <p className="font-dm text-[12px] text-[#b91c1c] leading-snug">{error}</p>
              </div>
            )}
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={type === 'bug' ? "What went wrong?" : 'Your message'}
              rows={4}
              className="w-full font-dm text-[14px] text-text-primary bg-white border border-border-light rounded-[14px] px-4 py-3 mb-3 resize-none focus:outline-none focus:border-coral"
            />
            <label className="block font-dm font-bold text-[12px] text-text-secondary mb-1.5">
              Your email (optional, so we can reply)
            </label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              className="w-full font-dm text-[14px] text-text-primary bg-white border border-border-light rounded-[14px] px-4 py-3 mb-5 focus:outline-none focus:border-coral"
            />
            <div className="flex flex-col gap-2">
              <Button
                fullWidth
                onClick={() => void submit()}
                disabled={!message.trim() || submitting}
              >
                {submitting ? 'Sending…' : 'Send'}
              </Button>
              <Button fullWidth variant="ghost" onClick={onClose}>
                Cancel
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default function SyncSettingsPage() {
  const navigate = useNavigate()
  const [calendarConnected, setCalendarConnected] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const [connectError, setConnectError] = useState<string | null>(null)
  const [showDisconnectConfirm, setShowDisconnectConfirm] = useState(false)
  const [showCalendarInfo, setShowCalendarInfo] = useState(false)
  const [pushEnabled, setPushEnabledState] = useState(true)
  const [pushError, setPushError] = useState<string | null>(null)
  const [pullError, setPullError] = useState<string | null>(null)
  const [reminders, setReminders] = useState(false)
  const [reminderMinutes, setReminderMinutes] = useState(15)
  const [reminderBusy, setReminderBusy] = useState(false)
  const [reminderError, setReminderError] = useState<string | null>(null)
  const [alarm, setAlarm] = useState(getAlarmSettings)
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [feedbackModal, setFeedbackModal] = useState<'bug' | 'contact' | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [deleteError, setDeleteError] = useState<string | null>(null)

  function openDeleteConfirm() {
    setDeleteConfirmText('')
    setDeleteError(null)
    setShowDeleteConfirm(true)
  }

  function closeDeleteConfirm() {
    setShowDeleteConfirm(false)
    setDeleteConfirmText('')
  }

  async function confirmDeleteAccount() {
    setDeleting(true)
    setDeleteError(null)
    try {
      const { error } = await supabase.functions.invoke('delete-account')
      if (error) throw error
      navigate('/', { replace: true })
      await supabase.auth.signOut()
    } catch {
      setDeleteError('Could not delete your account. Try again.')
      setDeleting(false)
    }
  }

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUserEmail(data.user?.email ?? null))
    const connected = isGoogleCalendarConnected()
    setCalendarConnected(connected)
    setPushEnabledState(isPushEnabled())
    setPushError(getLastPushError())
    setPullError(getLastPullError())
    isPushReminderEnabled().then((on) => {
      setReminders(on)
      if (on) getReminderMinutes().then(setReminderMinutes)
    })
    // The toggle otherwise only reflects the last-cached "connected" flag,
    // which stays true across a token revoke until something actually
    // calls the Google API and finds out — landing straight on Settings
    // (rather than Upcoming, which does this fetch already) would leave
    // the toggle stuck "on" with no error shown. Poke the API here too so
    // Settings surfaces the same disconnect on its own.
    if (connected) {
      listUpcomingGoogleEvents()
        .then(() => setPullError(null))
        .catch(() => {
          setCalendarConnected(isGoogleCalendarConnected())
          setPullError(getLastPullError())
        })
    }
    // Connecting finishes asynchronously after the OAuth redirect has
    // already landed back here, so the mount read above can be stale —
    // this catches the flag flipping shortly after (and also catches the
    // check above, or a fetch from another mounted page, dropping it).
    return onGoogleConnectionChanged(() => {
      setCalendarConnected(isGoogleCalendarConnected())
      setPullError(getLastPullError())
    })
  }, [])

  function togglePush(on: boolean) {
    setPushEnabled(on)
    setPushEnabledState(on)
  }

  async function toggleReminders(on: boolean) {
    setReminderBusy(true)
    setReminderError(null)
    try {
      if (on) {
        await enablePushReminders(reminderMinutes)
      } else {
        await disablePushReminders()
      }
      setReminders(on)
    } catch (e) {
      setReminderError(e instanceof Error ? e.message : 'Could not update reminders.')
    } finally {
      setReminderBusy(false)
    }
  }

  function pickReminderMinutes(min: number) {
    setReminderMinutes(min)
    if (reminders) void savePushReminderMinutes(min).catch(() => {})
  }

  function updateAlarm(next: AlarmSettings) {
    saveAlarmSettings(next)
    setAlarm(next)
  }

  async function handleCalendarToggle(on: boolean) {
    if (!on) {
      setShowDisconnectConfirm(true)
      return
    }
    setConnecting(true)
    setConnectError(null)
    try {
      await connectGoogleCalendar()
      // Browser navigates away to Google here; nothing after this runs
      // unless the request itself failed before redirecting.
    } catch (e) {
      setConnectError(e instanceof Error ? e.message : 'Could not connect Google Calendar.')
      setConnecting(false)
    }
  }

  function confirmDisconnect() {
    // Local state is cleared synchronously inside disconnectGoogleCalendar,
    // so the UI can flip immediately while the stored refresh token is
    // dropped server-side in the background.
    void disconnectGoogleCalendar()
    setCalendarConnected(false)
    setPullError(null)
    setShowDisconnectConfirm(false)
  }

  return (
    <div className="min-h-svh bg-cream pb-28">
      <div className="sticky top-0 z-30 bg-cream">
        <PageHeader title="Settings" />
      </div>

      <div className="px-6 mt-4 flex flex-col gap-4">
        {/* Sync section */}
        <section>
          <p className="font-dm font-bold text-[14px] text-text-secondary uppercase tracking-widest mb-3">
            Calendar Sync
          </p>
          {connectError && (
            <div className="flex items-start gap-2 bg-[#fee2e2] rounded-[12px] px-4 py-3 mb-3">
              <AlertCircle size={16} className="text-[#b91c1c] shrink-0 mt-0.5" />
              <p className="font-dm text-[14px] text-[#b91c1c]">{connectError}</p>
            </div>
          )}
          <div className="bg-white border border-border-light rounded-[16px] px-4">
            <SettingRow
              icon={<CalendarDays size={18} />}
              label="Google Calendar"
              description={
                connecting ? 'Connecting…' : calendarConnected ? userEmail ?? 'Connected' : 'Not connected'
              }
              right={
                <Switch
                  label="Google Calendar"
                  checked={calendarConnected}
                  onChange={(on) => void handleCalendarToggle(on)}
                />
              }
            />
            <div className="pb-4 flex flex-col gap-3">
              {pullError && (
                <div className="flex items-start gap-2 bg-[#fee2e2] rounded-[12px] px-3 py-2.5">
                  <AlertCircle size={16} className="text-[#b91c1c] shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-dm text-[12px] text-[#b91c1c] leading-snug">{pullError}</p>
                    {!calendarConnected && (
                      <button
                        type="button"
                        onClick={() => void handleCalendarToggle(true)}
                        className="font-dm font-bold text-[12px] text-[#b91c1c] underline mt-1"
                      >
                        Reconnect
                      </button>
                    )}
                  </div>
                </div>
              )}
              <div className="flex flex-col gap-1 pb-3 border-b border-border-light">
                <PurposeRow done={calendarConnected} label="Shows your Rover bookings" />
                <div className="flex flex-col items-start gap-1 pl-[26px]">
                  <p className="font-dm text-[12px] text-text-secondary leading-snug">
                    Works if Rover is already syncing to your Google Calendar. No Rover
                    ↔︎ Google connection means no data here either.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowCalendarInfo(true)}
                    className="font-dm font-bold text-[12px] text-cobalt"
                  >
                    Learn more
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex-1 min-w-0 flex items-center gap-2.5">
                  {calendarConnected && pushEnabled ? (
                    <CheckCircle2 size={16} className="text-coral shrink-0" />
                  ) : (
                    <Circle size={16} className="text-[#d1d5db] shrink-0" />
                  )}
                  <p className="font-dm text-[14px] text-text-secondary">
                    Shows tasks on your Google calendar
                  </p>
                </div>
                <Switch
                  label="Show tasks on your Google calendar"
                  checked={pushEnabled}
                  onChange={togglePush}
                  disabled={!calendarConnected}
                />
              </div>

              {calendarConnected && pushEnabled && pushError && (
                <div className="flex items-start gap-2 bg-[#fee2e2] rounded-[12px] px-3 py-2.5">
                  <AlertCircle size={16} className="text-[#b91c1c] shrink-0 mt-0.5" />
                  <p className="font-dm text-[12px] text-[#b91c1c] leading-snug">
                    Last push didn't go through: {pushError}
                  </p>
                </div>
              )}

            </div>
          </div>
        </section>

        {/* Reminders section */}
        <section>
          <p className="font-dm font-bold text-[14px] text-text-secondary uppercase tracking-widest mb-3">
            Reminders
          </p>
          <div className="bg-white border border-border-light rounded-[16px] px-4 divide-y divide-border-faint">
            <SettingRow
              icon={<Bell size={18} />}
              label="Push Notifications"
              description={reminderBusy ? 'Updating…' : 'Get reminded before each task'}
              right={
                <Switch
                  label="Push notifications"
                  checked={reminders}
                  onChange={(on) => void toggleReminders(on)}
                  disabled={reminderBusy}
                />
              }
            />
            {reminderError && (
              <div className="py-3">
                <div className="flex items-start gap-2 bg-[#fee2e2] rounded-[12px] px-3 py-2.5">
                  <AlertCircle size={16} className="text-[#b91c1c] shrink-0 mt-0.5" />
                  <p className="font-dm text-[12px] text-[#b91c1c] leading-snug">{reminderError}</p>
                </div>
              </div>
            )}
            {reminders && (
              <div className="py-4">
                <LeadTimePicker
                  label="Remind me before"
                  value={reminderMinutes}
                  onChange={pickReminderMinutes}
                />
              </div>
            )}
            <SettingRow
              icon={<AlarmClock size={18} />}
              label="Alarm Sound"
              description="Rings until you stop it, while HeyPup is open"
              right={
                <Switch
                  label="Alarm sound"
                  checked={alarm.enabled}
                  onChange={(on) => {
                    updateAlarm({ ...alarm, enabled: on })
                    if (on) previewAlarmSound()
                  }}
                />
              }
            />
            {alarm.enabled && (
              <div className="py-4">
                <LeadTimePicker
                  label="Ring before"
                  value={alarm.minutes}
                  onChange={(minutes) => updateAlarm({ ...alarm, minutes })}
                />
                <Button variant="secondary" size="sm" className="mt-4" onClick={previewAlarmSound}>
                  Play test sound
                </Button>
                <p className="font-dm text-[12px] text-text-secondary leading-snug mt-3">
                  The alarm can't ring when your phone is locked or HeyPup is closed. Keep Push
                  Notifications on for those times.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Support */}
        <section>
          <p className="font-dm font-bold text-[14px] text-text-secondary uppercase tracking-widest mb-3">
            Support
          </p>
          <div className="bg-white border border-border-light rounded-[16px] px-4 divide-y divide-border-faint">
            <button className="w-full text-left" onClick={() => setFeedbackModal('bug')}>
              <SettingRow
                icon={<Bug size={18} />}
                label="Report a Bug"
                right={<ChevronRight size={18} className="text-[#d1d1d1]" />}
              />
            </button>
            <button className="w-full text-left" onClick={() => setFeedbackModal('contact')}>
              <SettingRow
                icon={<Mail size={18} />}
                label="Contact Us"
                right={<ChevronRight size={18} className="text-[#d1d1d1]" />}
              />
            </button>
          </div>
        </section>

        {/* Privacy */}
        <section>
          <p className="font-dm font-bold text-[14px] text-text-secondary uppercase tracking-widest mb-3">
            About
          </p>
          <div className="bg-white border border-border-light rounded-[16px] px-4 divide-y divide-border-faint">
            <a className="block w-full text-left" href={MARKETING_URL} target="_blank" rel="noreferrer">
              <SettingRow
                icon={<Info size={18} />}
                label="About HeyPup"
                right={<ExternalLink size={18} className="text-[#d1d1d1]" />}
              />
            </a>
            <a className="block w-full text-left" href="/privacy" target="_blank" rel="noreferrer">
              <SettingRow
                icon={<Shield size={18} />}
                label="Privacy Policy"
                right={<ExternalLink size={18} className="text-[#d1d1d1]" />}
              />
            </a>
            <button
              className="w-full text-left"
              onClick={() => {
                navigate('/', { replace: true })
                void supabase.auth.signOut()
              }}
            >
              <SettingRow
                icon={<LogOut size={18} />}
                label="Log Out"
                description={userEmail ?? undefined}
                right={<ChevronRight size={18} className="text-[#d1d1d1]" />}
              />
            </button>
            <button className="w-full text-left" onClick={openDeleteConfirm}>
              <SettingRow
                icon={<Trash2 size={18} />}
                label="Delete Account"
                danger
                description="Permanently remove your HeyPup data"
                right={<ChevronRight size={18} className="text-[#d1d1d1]" />}
              />
            </button>
          </div>
        </section>
      </div>

      {feedbackModal && (
        <FeedbackModal
          type={feedbackModal}
          defaultEmail={userEmail}
          onClose={() => setFeedbackModal(null)}
        />
      )}

      {showCalendarInfo && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center px-6">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowCalendarInfo(false)} />
          <div className="relative w-full max-w-[380px] bg-cream rounded-[22px] p-6">
            <p className="font-outfit font-bold text-[20px] text-text-primary leading-tight mb-2">
              How Google Calendar sync works
            </p>
            <p className="font-dm text-[14px] text-text-secondary leading-relaxed mb-3">
              This app doesn't connect to Rover directly. If your Rover account is already set
              up to sync bookings to your Google Calendar, connecting Google here lets this app
              read that same calendar and pull those bookings in.
            </p>
            <p className="font-dm text-[14px] text-text-secondary leading-relaxed mb-5">
              If Rover isn't syncing to Google Calendar, or you skip connecting Google, this
              feature won't have anything to show — you'll still be able to add stays manually.
            </p>
            <Button fullWidth variant="ghost" onClick={() => setShowCalendarInfo(false)}>
              Got it
            </Button>
          </div>
        </div>
      )}

      {showDisconnectConfirm && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center px-6">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setShowDisconnectConfirm(false)}
          />
          <div className="relative w-full max-w-[380px] bg-cream rounded-[22px] p-6">
            <p className="font-outfit font-bold text-[20px] text-text-primary leading-tight mb-2">
              Disconnect Google Calendar?
            </p>
            <p className="font-dm text-[14px] text-text-secondary leading-relaxed mb-5">
              You'll stop seeing Rover bookings and Google Calendar events in the Calendar
              tab until you reconnect.
            </p>
            <div className="flex flex-col gap-2">
              <Button fullWidth variant="danger" onClick={confirmDisconnect}>
                Disconnect
              </Button>
              <Button fullWidth variant="ghost" onClick={() => setShowDisconnectConfirm(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center px-6">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => !deleting && closeDeleteConfirm()}
          />
          <div className="relative w-full max-w-[380px] bg-cream rounded-[22px] p-6">
            <p className="font-outfit font-bold text-[20px] text-text-primary leading-tight mb-2">
              Delete your account?
            </p>
            <p className="font-dm text-[14px] text-text-secondary leading-relaxed mb-5">
              This permanently deletes your dogs, stays, tasks and settings from HeyPup. It
              can't be undone. Your Google account isn't affected.
            </p>
            <p className="font-dm text-[14px] text-text-secondary mb-2">
              Type <span className="font-bold">delete</span> to confirm.
            </p>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="delete"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              disabled={deleting}
              className="w-full font-dm text-[14px] text-text-primary bg-white border border-border-light rounded-[14px] px-4 py-3 mb-4 focus:outline-none focus:border-coral"
            />
            {deleteError && (
              <p className="font-dm text-[14px] text-red-600 mb-3">{deleteError}</p>
            )}
            <div className="flex flex-col gap-2">
              <Button
                fullWidth
                variant="danger"
                onClick={() => void confirmDeleteAccount()}
                disabled={deleting || deleteConfirmText.trim().toLowerCase() !== 'delete'}
              >
                {deleting ? 'Deleting…' : 'Delete account'}
              </Button>
              <Button
                fullWidth
                variant="ghost"
                onClick={closeDeleteConfirm}
                disabled={deleting}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
