'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Compass, Loader2, LogIn, ShieldCheck, Sparkles, UserPlus } from 'lucide-react'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { useAuth } from '@/components/auth-provider'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'

export default function AuthPage() {
  const router = useRouter()
  const { login, signup, loginDemo, user } = useAuth()

  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [homeCity, setHomeCity] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const result =
        mode === 'login'
          ? await login(email, password)
          : await signup({ name, email, password, homeCity })

      if (!result.ok) {
        toast.error(result.error || 'Authentication failed')
        return
      }
      toast.success(mode === 'login' ? 'Welcome back!' : 'Account created!')
      router.push('/dashboard')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDemoLogin = async () => {
    setSubmitting(true)
    try {
      const res = await loginDemo()
      if (!res.ok) {
        toast.error(res.error || 'Demo sign-in failed')
        return
      }
      toast.success('Signed in as Demo Explorer')
      router.push('/dashboard')
    } finally {
      setSubmitting(false)
    }
  }

  if (user) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <main className="flex-1 container mx-auto px-4 py-16 max-w-md text-center space-y-4">
          <h1 className="text-2xl font-bold">Already Signed In</h1>
          <p className="text-sm text-muted-foreground">
            You are signed in as <strong>{user.name}</strong> ({user.email}).
          </p>
          <Button onClick={() => router.push('/dashboard')}>Go to Dashboard</Button>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-12 max-w-md">
        <Card className="p-6 sm:p-8 space-y-6 border-border/80 shadow-xl shadow-sky-500/5">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-teal-500 text-white flex items-center justify-center mx-auto shadow-md">
              <Compass className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">
              {mode === 'login' ? 'Sign In to Smart City' : 'Create Explorer Account'}
            </h1>
            <p className="text-xs text-muted-foreground">
              Save destinations, sync favorites, and manage custom city itineraries.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-muted">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
                mode === 'signup'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Full Name</label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Irfan Pathan"
                  required
                  minLength={2}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Email Address</label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Password</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                required
                minLength={6}
              />
            </div>

            {mode === 'signup' && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">
                  Home / Favorite City (optional)
                </label>
                <Input
                  value={homeCity}
                  onChange={(e) => setHomeCity(e.target.value)}
                  placeholder="e.g., Pune, Paris, Tokyo"
                />
              </div>
            )}

            <Button type="submit" disabled={submitting} className="w-full h-10">
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : mode === 'login' ? (
                <>
                  <LogIn className="w-4 h-4" />
                  Sign In
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  Create Account
                </>
              )}
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border/60" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">Or quick preview</span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={handleDemoLogin}
            className="w-full gap-2"
          >
            <Sparkles className="w-4 h-4 text-primary" />
            Continue as Demo Explorer
          </Button>

          <p className="text-[11px] text-muted-foreground flex items-center justify-center gap-1.5 text-center">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            Secured with HTTP-only HMAC-signed session cookies &amp; scrypt hashing.
          </p>
        </Card>
      </main>

      <Footer />
    </div>
  )
}
