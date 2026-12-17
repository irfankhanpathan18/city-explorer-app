import crypto from 'node:crypto'
import { cookies } from 'next/headers'
import type { BudgetTier, PlaceCategory, UserProfile } from './types'

export const SESSION_COOKIE_NAME = 'smartcity_session'
export const ACCOUNTS_COOKIE_NAME = 'smartcity_accounts'

function getAuthSecret(): string {
  return process.env.AUTH_SECRET || 'smartcity-explorer-local-dev-secret-change-in-prod'
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':')
  if (parts.length !== 2) return false
  const [salt, keyHex] = parts
  const keyBuffer = Buffer.from(keyHex, 'hex')
  const derivedBuffer = crypto.scryptSync(password, salt, 64)
  if (keyBuffer.length !== derivedBuffer.length) return false
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer)
}

export function signPayload<T extends object>(payload: T): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const sig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(encoded)
    .digest('base64url')
  return `${encoded}.${sig}`
}

export function verifyPayload<T>(token: string | undefined): T | null {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [encoded, providedSig] = parts
  const expectedSig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(encoded)
    .digest('base64url')

  const a = Buffer.from(providedSig)
  const b = Buffer.from(expectedSig)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null
  }

  try {
    const json = Buffer.from(encoded, 'base64url').toString('utf8')
    return JSON.parse(json) as T
  } catch {
    return null
  }
}

export interface StoredAccount {
  id: string
  name: string
  email: string
  passwordHash: string
  homeCity?: string
  preferredInterests: PlaceCategory[]
  preferredBudget: BudgetTier
  createdAt: string
}

export const DEMO_ACCOUNT_EMAIL = 'demo@smartcity.app'
export const DEMO_ACCOUNT_PROFILE: UserProfile = {
  id: 'demo-explorer-01',
  name: 'Alex Rivera (Demo)',
  email: DEMO_ACCOUNT_EMAIL,
  homeCity: 'Pune',
  preferredInterests: ['attractions', 'restaurants', 'parks'],
  preferredBudget: 'moderate',
  createdAt: '2026-01-01T00:00:00.000Z',
}

export function toPublicProfile(account: StoredAccount): UserProfile {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    homeCity: account.homeCity,
    preferredInterests: account.preferredInterests,
    preferredBudget: account.preferredBudget,
    createdAt: account.createdAt,
  }
}

export async function getSessionUser(): Promise<UserProfile | null> {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value
  const session = verifyPayload<{ user: UserProfile; exp: number }>(sessionToken)
  if (!session || Date.now() > session.exp) {
    return null
  }
  return session.user
}

export async function getStoredAccounts(): Promise<StoredAccount[]> {
  const cookieStore = await cookies()
  const raw = cookieStore.get(ACCOUNTS_COOKIE_NAME)?.value
  const decoded = verifyPayload<{ accounts: StoredAccount[] }>(raw)
  return decoded?.accounts || []
}
