'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import {
  Compass,
  LayoutDashboard,
  LogIn,
  LogOut,
  Map,
  Menu,
  Moon,
  Route,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/components/auth-provider'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { href: '/explore', label: 'Explore Map', icon: Map },
  { href: '/assistant', label: 'AI Assistant', icon: Sparkles },
  { href: '/itinerary', label: 'Itinerary', icon: Route },
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
]

export function Header() {
  const pathname = usePathname()
  const { resolvedTheme, setTheme } = useTheme()
  const { user, logout } = useAuth()
  const [mounted, setMounted] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const isDark = mounted && resolvedTheme === 'dark'

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/85 backdrop-blur-md">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 via-cyan-500 to-teal-500 flex items-center justify-center shadow-sm shadow-sky-500/20 group-hover:scale-105 transition-transform">
            <Compass className="w-5 h-5 text-white" />
          </div>
          <div className="leading-tight">
            <span className="text-base sm:text-lg font-bold tracking-tight text-foreground block">
              Smart City Explorer
            </span>
            <span className="text-[11px] text-muted-foreground hidden sm:block">
              Urban Intelligence &amp; Discovery
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors',
                  active
                    ? 'bg-primary/12 text-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                )}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Toggle color theme"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            className="rounded-lg"
          >
            {mounted ? (
              isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )
            ) : (
              <Sun className="w-4 h-4 opacity-50" />
            )}
          </Button>

          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border/70 bg-card hover:bg-muted/60 text-sm font-medium transition-colors"
              >
                <User className="w-3.5 h-3.5 text-primary" />
                <span className="max-w-[120px] truncate">{user.name.split(' ')[0]}</span>
              </Link>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Log out"
                onClick={() => logout()}
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <Button asChild size="sm" className="hidden sm:inline-flex rounded-lg">
              <Link href="/auth">
                <LogIn className="w-4 h-4" />
                Sign In
              </Link>
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((o) => !o)}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-border/60 bg-background/95 backdrop-blur-md px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium',
                  active ? 'bg-primary/12 text-primary' : 'text-foreground hover:bg-muted'
                )}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            )
          })}
          <div className="pt-2 border-t border-border/50 flex items-center justify-between">
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium text-foreground flex items-center gap-2 py-2"
                >
                  <User className="w-4 h-4 text-primary" />
                  {user.name}
                </Link>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    logout()
                    setMobileOpen(false)
                  }}
                >
                  Log Out
                </Button>
              </>
            ) : (
              <Button asChild size="sm" className="w-full" onClick={() => setMobileOpen(false)}>
                <Link href="/auth">Sign In / Create Account</Link>
              </Button>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
