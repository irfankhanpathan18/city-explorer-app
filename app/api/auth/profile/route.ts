import { NextRequest, NextResponse } from 'next/server'
import {
  ACCOUNTS_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  getSessionUser,
  getStoredAccounts,
  signPayload,
} from '@/lib/auth'
import type { BudgetTier, PlaceCategory, UserProfile } from '@/lib/types'

export async function PATCH(request: NextRequest) {
  const current = await getSessionUser()
  if (!current) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }

  try {
    const body = (await request.json()) as {
      name?: string
      homeCity?: string
      preferredInterests?: PlaceCategory[]
      preferredBudget?: BudgetTier
    }

    const updatedUser: UserProfile = {
      ...current,
      name: body.name?.trim() || current.name,
      homeCity: body.homeCity !== undefined ? body.homeCity.trim() || undefined : current.homeCity,
      preferredInterests: body.preferredInterests || current.preferredInterests,
      preferredBudget: body.preferredBudget || current.preferredBudget,
    }

    const accounts = await getStoredAccounts()
    const updatedAccounts = accounts.map((acc) =>
      acc.id === current.id
        ? {
            ...acc,
            name: updatedUser.name,
            homeCity: updatedUser.homeCity,
            preferredInterests: updatedUser.preferredInterests,
            preferredBudget: updatedUser.preferredBudget,
          }
        : acc
    )

    const sessionToken = signPayload({
      user: updatedUser,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    })

    const res = NextResponse.json({ user: updatedUser })
    const cookieOpts = {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    }
    res.cookies.set(SESSION_COOKIE_NAME, sessionToken, cookieOpts)
    if (accounts.length > 0) {
      res.cookies.set(ACCOUNTS_COOKIE_NAME, signPayload({ accounts: updatedAccounts }), {
        ...cookieOpts,
        maxAge: 60 * 60 * 24 * 30,
      })
    }

    return res
  } catch (error) {
    console.error('Profile update error:', error)
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 })
  }
}
