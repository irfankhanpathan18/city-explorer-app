import { NextRequest, NextResponse } from 'next/server'
import {
  DEMO_ACCOUNT_EMAIL,
  DEMO_ACCOUNT_PROFILE,
  SESSION_COOKIE_NAME,
  getStoredAccounts,
  signPayload,
  toPublicProfile,
  verifyPassword,
} from '@/lib/auth'
import type { UserProfile } from '@/lib/types'

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      email?: string
      password?: string
      demo?: boolean
    }

    let user: UserProfile | null = null

    if (body.demo) {
      user = DEMO_ACCOUNT_PROFILE
    } else {
      const email = body.email?.trim().toLowerCase()
      const password = body.password || ''

      if (!email || !password) {
        return NextResponse.json(
          { error: 'Email and password are required' },
          { status: 400 }
        )
      }

      if (email === DEMO_ACCOUNT_EMAIL && password === 'Explore2026!') {
        user = DEMO_ACCOUNT_PROFILE
      } else {
        const accounts = await getStoredAccounts()
        const found = accounts.find((a) => a.email === email)
        if (!found || !verifyPassword(password, found.passwordHash)) {
          return NextResponse.json(
            { error: 'Invalid email or password' },
            { status: 401 }
          )
        }
        user = toPublicProfile(found)
      }
    }

    const sessionToken = signPayload({
      user,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    })

    const res = NextResponse.json({ user })
    res.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })
    return res
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json({ error: 'Unable to log in' }, { status: 500 })
  }
}
