import { NextRequest, NextResponse } from 'next/server'
import {
  ACCOUNTS_COOKIE_NAME,
  DEMO_ACCOUNT_EMAIL,
  SESSION_COOKIE_NAME,
  getStoredAccounts,
  hashPassword,
  signPayload,
  toPublicProfile,
  type StoredAccount,
} from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string
      email?: string
      password?: string
      homeCity?: string
    }

    const name = body.name?.trim()
    const email = body.email?.trim().toLowerCase()
    const password = body.password || ''

    if (!name || name.length < 2) {
      return NextResponse.json({ error: 'Name must be at least 2 characters' }, { status: 400 })
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Valid email address is required' }, { status: 400 })
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      )
    }
    if (email === DEMO_ACCOUNT_EMAIL) {
      return NextResponse.json(
        { error: 'This email is reserved for the demo explorer account' },
        { status: 409 }
      )
    }

    const accounts = await getStoredAccounts()
    if (accounts.some((a) => a.email === email)) {
      return NextResponse.json(
        { error: 'An account with this email already exists' },
        { status: 409 }
      )
    }

    const newAccount: StoredAccount = {
      id: `usr-${Date.now().toString(36)}`,
      name,
      email,
      passwordHash: hashPassword(password),
      homeCity: body.homeCity?.trim() || undefined,
      preferredInterests: ['attractions', 'restaurants', 'parks'],
      preferredBudget: 'moderate',
      createdAt: new Date().toISOString(),
    }

    const updatedAccounts = [...accounts.slice(-9), newAccount]
    const publicUser = toPublicProfile(newAccount)

    const sessionToken = signPayload({
      user: publicUser,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    })
    const accountsToken = signPayload({ accounts: updatedAccounts })

    const res = NextResponse.json({ user: publicUser }, { status: 201 })
    const cookieOpts = {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    }
    res.cookies.set(SESSION_COOKIE_NAME, sessionToken, cookieOpts)
    res.cookies.set(ACCOUNTS_COOKIE_NAME, accountsToken, {
      ...cookieOpts,
      maxAge: 60 * 60 * 24 * 30,
    })
    return res
  } catch (error) {
    console.error('Signup error:', error)
    return NextResponse.json({ error: 'Unable to create account' }, { status: 500 })
  }
}
