import type { AppData, DailyRecord, Settings } from './types'
import { DEFAULT_SETTINGS } from './types'

const PREFIX = 'yueji_'
export const KEYS = {
  DATA: PREFIX + 'data_v2',
  PASSWORD: PREFIX + 'password_v2',
  LOCKED: PREFIX + 'locked',
} as const

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function todayStr(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function isValidDate(s: unknown): s is string {
  return typeof s === 'string' && DATE_RE.test(s)
}

export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(s: string, n: number): string {
  const d = parseDate(s)
  d.setDate(d.getDate() + n)
  return todayStr(d)
}

export function diffDays(a: string, b: string): number {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86400000)
}

export function loadData(): AppData {
  const raw = read<Partial<AppData>>(KEYS.DATA, {})
  const periodRecords = Array.isArray(raw.periodRecords)
    ? [...new Set(raw.periodRecords.filter(isValidDate))].sort()
    : []
  const dailyRecords: Record<string, DailyRecord> = {}
  if (raw.dailyRecords && typeof raw.dailyRecords === 'object') {
    for (const [k, v] of Object.entries(raw.dailyRecords)) {
      if (isValidDate(k) && v && typeof v === 'object') {
        dailyRecords[k] = { ...(v as DailyRecord), date: k }
      }
    }
  }
  const settings: Settings = { ...DEFAULT_SETTINGS, ...(raw.settings || {}) }
  settings.periodDays = clampInt(settings.periodDays, 2, 10, 5)
  settings.cycleLength = clampInt(settings.cycleLength, 20, 40, 28)
  return { periodRecords, dailyRecords, settings }
}

export function saveData(data: AppData): boolean {
  return write(KEYS.DATA, data)
}

export function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  const n = Number(v)
  if (!Number.isInteger(n) || n < min || n > max) return fallback
  return n
}

// ---------- 密码（PBKDF2-SHA256 200000 轮） ----------
const PBKDF2_ITER = 200000

function ab(u8: Uint8Array): ArrayBuffer {
  const out = new ArrayBuffer(u8.length)
  new Uint8Array(out).set(u8)
  return out
}
function b64(buf: ArrayBuffer | Uint8Array): string {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
  let s = ''
  for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i])
  return btoa(s)
}
function unb64(s: string): Uint8Array {
  const bin = atob(s)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: ab(salt), iterations: PBKDF2_ITER, hash: 'SHA-256' },
    key,
    256,
  )
  return `v2:${PBKDF2_ITER}:${b64(salt)}:${b64(bits)}`
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split(':')
  if (parts.length !== 4 || parts[0] !== 'v2') return false
  const iter = Number(parts[1])
  const salt = unb64(parts[2])
  const expect = parts[3]
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: ab(salt), iterations: iter, hash: 'SHA-256' },
    key,
    256,
  )
  return b64(bits) === expect
}

export function getStoredPassword(): string | null {
  try {
    return localStorage.getItem(KEYS.PASSWORD)
  } catch {
    return null
  }
}

export function setStoredPassword(v: string | null): void {
  try {
    if (v === null) localStorage.removeItem(KEYS.PASSWORD)
    else localStorage.setItem(KEYS.PASSWORD, v)
  } catch {
    /* ignore */
  }
}
