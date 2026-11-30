import { useState, useEffect, useId } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  motion,
  AnimatePresence,
  useReducedMotion,
  LayoutGroup,
} from 'framer-motion'
import {
  LayoutDashboard,
  BookOpen,
  BarChart3,
  Bookmark,
  ShieldCheck,
  Settings,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { logoutApi } from '../../api/auth'
import { LogoMark } from '../ui/Logo'
import toast from 'react-hot-toast'

export const NAV_LINKS = [
  {
    to: '/dashboard',
    icon: LayoutDashboard,
    label: 'Dashboard',
    group: 'Overview',
  },
  {
    to: '/analytics',
    icon: BarChart3,
    label: 'Analytics',
    group: 'Overview',
  },
  {
    to: '/journal',
    icon: BookOpen,
    label: 'Journal',
    group: 'Trading',
  },
  {
    to: '/watchlist',
    icon: Bookmark,
    label: 'Watchlist',
    group: 'Trading',
  },
  {
    to: '/rules',
    icon: ShieldCheck,
    label: 'Rules',
    group: 'Trading',
  },
  {
    to: '/settings',
    icon: Settings,
    label: 'Settings',
    group: 'Account',
  },
]

const STORAGE_KEY = 'edgeledger-sidebar-collapsed'
const EXPANDED_WIDTH = 248
const COLLAPSED_WIDTH = 64

const GROUPS = Array.from(
  new Set(NAV_LINKS.map((link) => link.group))
)

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true'
    } catch {
      return false
    }
  })

  const [loggingOut, setLoggingOut] = useState(false)

  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const navigationId = useId()

  const toggleSidebar = () => {
    setCollapsed((previous) => !previous)
  }

  // Persist sidebar preference
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(collapsed))
    } catch {}
  }, [collapsed])

  // Keyboard shortcut: Ctrl/Cmd + B
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target

      if (
        target instanceof HTMLElement &&
        (
          target.closest('input, textarea, select') ||
          target.isContentEditable
        )
      ) {
        return
      }

      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === 'b' &&
        !event.repeat
      ) {
        event.preventDefault()
        setCollapsed((previous) => !previous)
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const handleLogout = async () => {
    if (loggingOut) return

    setLoggingOut(true)

    try {
      await logoutApi()
    } catch {
      // Clear local authentication even if the API fails.
    } finally {
      logout()
      navigate('/', { replace: true })
      toast.success('Logged out')
      setLoggingOut(false)
    }
  }

  const initials =
    user?.fullName
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((name) => name[0]?.toUpperCase())
      .join('') || 'U'

  const labelTransition = {
    duration: reduceMotion ? 0 : 0.15,
  }

  return (
    <LayoutGroup id={navigationId}>
      <motion.aside
        initial={false}
        animate={{
          width: collapsed
            ? COLLAPSED_WIDTH
            : EXPANDED_WIDTH,
        }}
        transition={{
          duration: reduceMotion ? 0 : 0.24,
          ease: [0.25, 0.8, 0.25, 1],
        }}
        className="
          relative hidden md:flex
          flex-col h-dvh shrink-0
          overflow-hidden
        "
        style={{
          background: 'var(--card)',
          borderRight: '1px solid var(--border)',
        }}
      >
        {/* ================= HEADER ================= */}

        <div className="flex items-center h-16 px-4 shrink-0">
          <NavLink
            to="/"
            aria-label="EdgeLedger home"
            title={collapsed ? 'EdgeLedger' : undefined}
            className="
              flex items-center gap-3 min-w-0
              rounded-lg outline-none
              focus-visible:ring-2
              focus-visible:ring-[var(--brand)]
            "
            style={{ color: 'var(--text)' }}
          >
            <div className="w-8 h-8 flex items-center justify-center shrink-0">
              <LogoMark size={30} />
            </div>

            <AnimatePresence initial={false}>
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0, x: -5 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -5 }}
                  transition={labelTransition}
                  className="
                    font-display text-[23px]
                    tracking-tight leading-none
                    whitespace-nowrap
                  "
                >
                  EdgeLedger
                </motion.span>
              )}
            </AnimatePresence>
          </NavLink>
        </div>

        {/* ================= NAVIGATION ================= */}

        <nav
          id={navigationId}
          aria-label="Main navigation"
          className="
            flex-1 min-h-0
            overflow-y-auto overflow-x-hidden
            px-3 pt-3 pb-4
            [scrollbar-width:thin]
          "
        >
          {GROUPS.map((group) => (
            <div key={group} className="mb-5">
              {/* Group heading */}
              <div className="h-6 flex items-center mb-1">
                {collapsed ? (
                  <div
                    className="mx-auto w-5 h-px"
                    style={{
                      background: 'var(--border)',
                    }}
                  />
                ) : (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={labelTransition}
                    className="
                      px-3 text-[11px] font-semibold
                      tracking-wide whitespace-nowrap
                    "
                    style={{ color: 'var(--text3)' }}
                  >
                    {group}
                  </motion.p>
                )}
              </div>

              <div className="space-y-1">
                {NAV_LINKS
                  .filter((link) => link.group === group)
                  .map(({ to, icon: Icon, label }) => (
                    <NavLink
                      key={to}
                      to={to}
                      aria-label={label}
                      title={collapsed ? label : undefined}
                      className="
                        relative flex items-center
                        h-10 w-full rounded-lg
                        text-[13.5px] overflow-hidden
                        transition-colors duration-150
                        outline-none
                        focus-visible:ring-2
                        focus-visible:ring-inset
                        focus-visible:ring-[var(--brand)]
                      "
                      style={({ isActive }) => ({
                        color: isActive
                          ? 'var(--brand)'
                          : 'var(--text2)',

                        fontWeight: isActive ? 600 : 500,
                      })}
                    >
                      {({ isActive }) => (
                        <>
                          {/* Hover background */}
                          <span
                            className="
                              absolute inset-0 rounded-lg
                              transition-colors
                              hover:bg-[var(--bg2)]
                            "
                            aria-hidden="true"
                          />

                          {/* Animated active background */}
                          {isActive && (
                            <motion.span
                              layoutId="active-nav-background"
                              className="
                                absolute inset-0 rounded-lg
                                pointer-events-none
                              "
                              transition={{
                                duration: reduceMotion
                                  ? 0
                                  : 0.2,
                              }}
                              style={{
                                background: `linear-gradient(
                                  90deg,
                                  var(--brand-bg),
                                  color-mix(
                                    in srgb,
                                    var(--brand-bg) 40%,
                                    transparent
                                  )
                                )`,
                              }}
                            />
                          )}

                          {/* Active accent indicator */}
                          {isActive && (
                            <motion.span
                              layoutId="active-nav-indicator"
                              className="
                                absolute left-0 top-2
                                bottom-2 w-[3px]
                                rounded-r-full
                                pointer-events-none
                              "
                              style={{
                                background: 'var(--brand)',
                              }}
                            />
                          )}

                          {/* Fixed icon position */}
                          <div
                            className="
                              relative z-10 w-10 h-10
                              shrink-0 flex items-center
                              justify-center
                              pointer-events-none
                            "
                          >
                            <Icon
                              size={18}
                              strokeWidth={isActive ? 2 : 1.75}
                            />
                          </div>

                          <AnimatePresence initial={false}>
                            {!collapsed && (
                              <motion.span
                                initial={{
                                  opacity: 0,
                                  x: -4,
                                }}
                                animate={{
                                  opacity: 1,
                                  x: 0,
                                }}
                                exit={{
                                  opacity: 0,
                                  x: -4,
                                }}
                                transition={labelTransition}
                                className="
                                  relative z-10
                                  whitespace-nowrap
                                  pointer-events-none
                                "
                              >
                                {label}
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </>
                      )}
                    </NavLink>
                  ))}
              </div>
            </div>
          ))}
        </nav>

        {/* ================= FOOTER ================= */}

        <div
          className="shrink-0 px-3 pt-3 pb-3 space-y-1"
          style={{
            borderTop: '1px solid var(--border)',
          }}
        >
          {/* User profile */}
          <div
            className="
              flex items-center h-12
              rounded-lg overflow-hidden
            "
            title={collapsed ? user?.fullName : undefined}
          >
            <div
              className="
                w-10 shrink-0
                flex items-center justify-center
              "
            >
              <div
                className="
                  w-8 h-8 rounded-full
                  flex items-center justify-center
                  text-[11px] font-semibold
                "
                style={{
                  background: `linear-gradient(
                    135deg,
                    var(--brand),
                    color-mix(
                      in srgb,
                      var(--brand) 65%,
                      var(--card)
                    )
                  )`,
                  color: 'var(--on-brand)',
                }}
              >
                {initials}
              </div>
            </div>

            <AnimatePresence initial={false}>
              {!collapsed && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={labelTransition}
                  className="min-w-0 flex-1 pr-2"
                >
                  <p
                    className="text-[13px] font-semibold truncate"
                    style={{ color: 'var(--text)' }}
                  >
                    {user?.fullName}
                  </p>

                  <p
                    className="text-[11.5px] truncate"
                    style={{ color: 'var(--text3)' }}
                  >
                    @{user?.username}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Logout */}
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            aria-label="Log out"
            title={collapsed ? 'Log out' : undefined}
            className="
              flex items-center h-10 w-full
              rounded-lg text-[13px] font-medium
              overflow-hidden transition-colors
              hover:bg-[var(--loss-bg)]
              disabled:opacity-50
              disabled:cursor-not-allowed
              outline-none
              focus-visible:ring-2
              focus-visible:ring-[var(--loss)]
            "
            style={{ color: 'var(--loss)' }}
          >
            <div className="w-10 h-10 shrink-0 flex items-center justify-center">
              <LogOut size={17} strokeWidth={1.75} />
            </div>

            <AnimatePresence initial={false}>
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={labelTransition}
                  className="whitespace-nowrap"
                >
                  {loggingOut ? 'Logging out...' : 'Log out'}
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          {/* Footer divider */}
          <div
            className="my-2 h-px"
            style={{ background: 'var(--border)' }}
          />

          {/* Collapse / Expand */}
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={
              collapsed
                ? 'Expand sidebar'
                : 'Collapse sidebar'
            }
            aria-expanded={!collapsed}
            aria-controls={navigationId}
            title={
              collapsed
                ? 'Expand sidebar (Ctrl/⌘ + B)'
                : 'Collapse sidebar (Ctrl/⌘ + B)'
            }
            className="
              flex items-center h-10 w-full
              rounded-lg overflow-hidden
              text-[12.5px] font-medium
              transition-colors
              hover:bg-[var(--bg2)]
              outline-none
              focus-visible:ring-2
              focus-visible:ring-[var(--brand)]
            "
            style={{ color: 'var(--text3)' }}
          >
            <div className="w-10 h-10 shrink-0 flex items-center justify-center">
              {collapsed ? (
                <PanelLeftOpen
                  size={18}
                  strokeWidth={1.75}
                />
              ) : (
                <PanelLeftClose
                  size={18}
                  strokeWidth={1.75}
                />
              )}
            </div>

            <AnimatePresence initial={false}>
              {!collapsed && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={labelTransition}
                  className="
                    flex items-center justify-between
                    flex-1 pr-2 gap-2 whitespace-nowrap
                  "
                >
                  <span>Collapse</span>

                  <kbd
                    className="
                      text-[10px] px-1.5 py-0.5
                      rounded font-medium
                    "
                    style={{
                      background: 'var(--bg2)',
                      border: '1px solid var(--border)',
                      color: 'var(--text3)',
                    }}
                  >
                    Ctrl B
                  </kbd>
                </motion.div>
              )}
            </AnimatePresence>
          </button>
        </div>
      </motion.aside>
    </LayoutGroup>
  )
}