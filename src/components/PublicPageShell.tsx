import { type ReactNode, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { APP_URL } from '../lib/host'
import { CONTACT_EMAIL } from '../lib/siteConfig'
import { LogoLockup } from './Logo'

interface Props {
  children: ReactNode
}

/**
 * Chrome for the logged-out public pages (/, /privacy).
 *
 * `data-public-page` is what releases these pages from the 430px phone
 * frame `#root` imposes on the app — see the `:has()` rule in index.css.
 * Without it a landing page would render inside a narrow column on desktop.
 */
/**
 * True while the header should be tucked away: the visitor is scrolling
 * down past the header's own height. Any upward scroll (or being back near
 * the top) brings it back. A few px of jitter is ignored so trackpad
 * wobble doesn't make it flicker.
 */
function useHideOnScrollDown(offset = 64, jitter = 6) {
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    let lastY = window.scrollY
    let frame = 0
    function onScroll() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const y = window.scrollY
        if (y <= offset) setHidden(false)
        else if (y - lastY > jitter) setHidden(true)
        else if (lastY - y > jitter) setHidden(false)
        else return // too small to count; keep the old reference point
        lastY = y
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [offset, jitter])

  return hidden
}

export default function PublicPageShell({ children }: Props) {
  const headerHidden = useHideOnScrollDown()
  return (
    <div data-public-page className="min-h-svh bg-cream flex flex-col">
      {/* Slides away on scroll down, back on scroll up. focus-within keeps it
          on screen while a keyboard user is tabbing through its links. */}
      <header
        className={`sticky top-0 z-20 bg-cream/90 backdrop-blur-sm border-b border-border-faint transition-transform duration-300 ease-out motion-reduce:transition-none focus-within:translate-y-0 ${
          headerHidden ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
        <div className="mx-auto max-w-[1180px] [--page-pad:24px] md:[--page-pad:40px] lg:[--page-pad:48px] xl:[--page-pad:64px] px-[var(--page-pad)] h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            aria-label="HeyPup home"
            className="flex rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-coral"
          >
            <LogoLockup size={28} />
          </Link>
          <nav className="flex items-center gap-5" aria-label="Site">
            <Link
              to="/privacy"
              className="font-dm font-bold text-[14px] text-text-secondary hover:text-cobalt transition-colors rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-coral"
            >
              Privacy
            </Link>
            <a
              href={APP_URL}
              className="font-dm font-bold text-[14px] px-4 py-2 rounded-full bg-cobalt text-white hover:bg-[#1c37b8] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral"
            >
              Open app
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-card text-text-primary">
        <div className="mx-auto max-w-[1180px] [--page-pad:24px] md:[--page-pad:40px] lg:[--page-pad:48px] xl:[--page-pad:64px] px-[var(--page-pad)] py-12 flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <LogoLockup size={44} />
            <p className="font-dm text-[14px] text-text-secondary mt-2 max-w-[38ch] leading-relaxed">
              A task-tracking companion for dog sitters and boarders.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:items-end">
            <Link
              to="/privacy"
              className="font-dm font-bold text-[14px] text-text-primary hover:text-coral transition-colors rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-coral"
            >
              Privacy Policy
            </Link>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-dm text-[14px] text-text-secondary hover:text-text-primary transition-colors rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-coral"
            >
              {CONTACT_EMAIL}
            </a>
            <p className="font-dm text-[14px] text-text-secondary mt-2">
              © {new Date().getFullYear()} HeyPup
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
