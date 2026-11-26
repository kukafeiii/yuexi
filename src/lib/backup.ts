import type { AppData } from './types'

const FORMAT = 'yja2'
const VERSION = 1
const ITER = 200000

/** Uint8Array → 独立 ArrayBuffer（避开 TS 的 ArrayBufferLike 联合类型问题） */
function ab(u8: Uint8Array): ArrayBuffer {
  const out = new ArrayBuffer(u8.length)
  new Uint8Array(out).set(u8)
  return out
}

function b64(u8: Uint8Array): string {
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

function randomBytes(n: number): Uint8Array {
  const out = new Uint8Array(n)
  crypto.getRandomValues(out)
  return out
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: ab(salt), iterations: ITER, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export interface BackupEnvelope {
  format: string
  version: number
  createdAt: string
  kdf: { salt: string; iterations: number }
  iv: string
  data: string
}

export async function encryptBackup(data: AppData, password: string): Promise<BackupEnvelope> {
  const salt = randomBytes(16)
  const iv = randomBytes(12)
  const key = await deriveKey(password, salt)
  const plain = new TextEncoder().encode(JSON.stringify(data))
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: ab(iv) }, key, ab(plain))
  return {
    format: FORMAT,
    version: VERSION,
    createdAt: new Date().toISOString(),
    kdf: { salt: b64(salt), iterations: ITER },
    iv: b64(iv),
    data: b64(new Uint8Array(cipher)),
  }
}

export async function decryptBackup(env: BackupEnvelope, password: string): Promise<AppData> {
  if (env.format !== FORMAT) throw new Error('不是本应用导出的备份文件')
  if (!env.kdf?.salt || !env.iv || !env.data) throw new Error('备份文件已损坏')
  const salt = unb64(env.kdf.salt)
  const iv = unb64(env.iv)
  const key = await deriveKey(password, salt)
  let plain: ArrayBuffer
  try {
    plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: ab(iv) },
      key,
      ab(unb64(env.data)),
    )
  } catch {
    throw new Error('密码不正确，或文件内容被篡改')
  }
  const parsed = JSON.parse(new TextDecoder().decode(plain))
  if (!Array.isArray(parsed?.periodRecords) || typeof parsed?.dailyRecords !== 'object') {
    throw new Error('备份内容格式不合法')
  }
  return parsed as AppData
}

export function backupFileName(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `备份_${y}${m}${day}.yja`
}
