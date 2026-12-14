/**
 * Pure shared constants, types, and sanitizers with zero external runtime
 * dependencies so both the Host half and the browser bundle can import them
 * without pulling `@deepseek-ai/schemastery` into the client bundle.
 * @module dsh-notify-bark/constants
 */

/** The nine notification events the section can toggle. */
export interface BarkEventSettings {
  /** ✅ turn ended completed. */
  completed: boolean
  /** ❌ turn ended with an error. */
  error: boolean
  /** 🚫 turn ended blocked (waiting on something the agent cannot do alone). */
  blocked: boolean
  /** ⏹ turn aborted by the user or host. */
  aborted: boolean
  /** ⚠️ a step hit its output-token ceiling. */
  maxTokens: boolean
  /** ⏸ a crash-orphaned turn was closed on reload. */
  interrupted: boolean
  /** ❓ ask_user_question is waiting for an answer. */
  question: boolean
  /** 🔐 an approval request is waiting for a decision. */
  approval: boolean
  /** 📋 exit_plan_mode presented a plan for review. */
  planReview: boolean
}

/** Quiet-hours behavior when an event fires during the configured window. */
export type QuietHoursMode = 'mute' | 'passive'

/** Outcome summary of the most recent Bark delivery attempt (in-memory). */
export interface BarkDeliveryRecord {
  /** Unix epoch ms when the delivery settled. */
  at: number
  /** Event flag (e.g. 'completed', 'approval') or 'test'. */
  event: string
  /** Whether Bark accepted the push. */
  ok: boolean
  /** Safe, redacted failure message when `ok` is false. */
  error?: string
}

/** Complete Bark plugin settings. */
export interface BarkSettings {
  /** Master switch; when off nothing is sent. */
  enabled: boolean
  /** Full Bark endpoint, e.g. https://api.day.app/<key> — treated as a secret. */
  barkUrl: string
  /** Per-event notification switches. */
  events: BarkEventSettings
  /** Append the AI's last reply to turn-end notifications. */
  includeAssistantText: boolean
  /** Truncation bound for the notification body. */
  maxBodyChars: number
  /** Bark group the notifications land in. */
  group: string
  /** Whether subagent child sessions (`origin: 'subagent'`) also trigger pushes. */
  includeSubagents: boolean
  /** Optional Bark notification sound name (empty = device default). */
  sound: string
  /** Optional DSH Web base URL so tapping a Bark push opens the session. */
  dshBaseUrl: string
  /** Minimum turn duration in seconds before pushing `completed` / `aborted` (0 = no minimum). */
  minDurationSec: number
  /** Enable quiet-hours suppression or passive downgrade. */
  quietHoursEnabled: boolean
  /** Quiet-hours start time in 24-hour `HH:MM` format (Host local time). */
  quietHoursStart: string
  /** Quiet-hours end time in 24-hour `HH:MM` format (Host local time). */
  quietHoursEnd: string
  /** Quiet-hours mode: `'passive'` downgrades level & drops sound; `'mute'` skips pushing. */
  quietHoursMode: QuietHoursMode
}

/** Minimum allowed notification body length. */
export const MIN_BODY_CHARS = 1

/** Maximum allowed notification body length. */
export const MAX_BODY_CHARS = 4000

/** Minimum allowed turn-duration threshold (seconds). */
export const MIN_DURATION_SEC = 0

/** Maximum allowed turn-duration threshold (seconds). */
export const MAX_DURATION_SEC = 3600

/** Maximum allowed length for a Bark sound name. */
export const MAX_SOUND_LENGTH = 64

/** Composition defaults — what a fresh install ships with. */
export const DEFAULT_SETTINGS: BarkSettings = {
  enabled: true,
  barkUrl: '',
  events: {
    completed: true,
    error: true,
    blocked: true,
    aborted: false,
    maxTokens: true,
    interrupted: true,
    question: true,
    approval: true,
    planReview: false,
  },
  includeAssistantText: true,
  maxBodyChars: 300,
  group: 'DeepSeek Harness',
  includeSubagents: false,
  sound: '',
  dshBaseUrl: '',
  minDurationSec: 0,
  quietHoursEnabled: false,
  quietHoursStart: '23:00',
  quietHoursEnd: '08:00',
  quietHoursMode: 'passive',
}

/**
 * Map a `turn/end` reason kind onto the settings event flag. Kinds outside
 * the official set (e.g. `forked` or plugin extensions) yield undefined and stay silent.
 */
export const TURN_END_EVENT_FLAG: Record<string, keyof BarkEventSettings> = {
  completed: 'completed',
  error: 'error',
  blocked: 'blocked',
  aborted: 'aborted',
  'max-tokens': 'maxTokens',
  interrupted: 'interrupted',
}

/**
 * Bark push levels:
 * completed → active; waiting/error states → timeSensitive; aborted → passive.
 * critical is intentionally never used by default.
 */
export type BarkLevel = 'active' | 'timeSensitive' | 'passive' | 'critical'

/** Per-event presentation metadata. */
export interface BarkEventMeta {
  /** One-line headline shown as the notification body's first line. */
  headline: string
  /** Bark level for this event. */
  level: BarkLevel
}

/** Event metadata keyed by the settings event flag. */
export const EVENT_META: Record<keyof BarkEventSettings, BarkEventMeta> = {
  completed: { headline: '✅ 任务完成', level: 'active' },
  error: { headline: '❌ 执行失败', level: 'timeSensitive' },
  blocked: { headline: '🚫 执行被阻塞', level: 'timeSensitive' },
  aborted: { headline: '⏹ 已中止', level: 'passive' },
  maxTokens: { headline: '⚠️ Token 达到上限', level: 'timeSensitive' },
  interrupted: { headline: '⏸ 异常中断', level: 'timeSensitive' },
  question: { headline: '❓ 等待你的回答', level: 'timeSensitive' },
  approval: { headline: '🔐 等待你的授权', level: 'timeSensitive' },
  planReview: { headline: '📋 计划待确认', level: 'timeSensitive' },
}

/**
 * Normalize a Bark endpoint.
 *
 * Accepts the plain V2 base URL (`https://api.day.app/<key>` or self-hosted)
 * as well as pasted `curl -X GET 'https://api.day.app/<key>/title/body?...'`
 * examples, reducing them back to the base URL.
 */
export function sanitizeBarkUrl(input: string): string {
  let value = input.trim()
  if (value.length === 0) return ''

  const embedded = value.match(/https?:\/\/[^\s'"`<>\\]+/i)
  if (embedded !== null && embedded[0].length < value.length) value = embedded[0]

  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    return ''
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return ''

  const segments = parsed.pathname.split('/').filter((part) => part.length > 0)
  if (segments.length >= 3) parsed.pathname = `/${segments[0]}`
  parsed.search = ''
  parsed.hash = ''
  return parsed.toString().replace(/\/+$/, '')
}

/**
 * Normalize a generic http(s) base URL (used for `dshBaseUrl`).
 * Preserves path prefixes while stripping query/hash and trailing slashes.
 */
export function sanitizeBaseUrl(input: string): string {
  const value = input.trim()
  if (value.length === 0) return ''
  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    return ''
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return ''
  parsed.search = ''
  parsed.hash = ''
  return parsed.toString().replace(/\/+$/, '')
}

/**
 * Mask a Bark URL for display: the URL carries the device key, so only a
 * configured/unconfigured fact plus the last four characters cross the wire.
 */
export function maskBarkUrl(url: string): { configured: boolean; masked: string } {
  const normalized = sanitizeBarkUrl(url)
  if (normalized.length === 0) return { configured: false, masked: '' }
  return { configured: true, masked: `••••••••${normalized.slice(-4)}` }
}

const TIME_OF_DAY_RE = /^([01]\d|2[0-3]):([0-5]\d)$/

/** Validate a 24-hour `HH:MM` clock string. */
export function isValidTimeOfDay(value: string): boolean {
  return TIME_OF_DAY_RE.test(value)
}

function toMinutes(hhmm: string): number | null {
  const match = TIME_OF_DAY_RE.exec(hhmm)
  if (match === null) return null
  return Number(match[1]) * 60 + Number(match[2])
}

/**
 * Check whether `now` (in Host local time) falls inside `[start, end)`.
 * Supports overnight ranges (e.g. `23:00` → `08:00`) as well as same-day
 * ranges (e.g. `12:00` → `14:00`). Equal or invalid bounds return `false`.
 */
export function isInQuietHours(now: Date, start: string, end: string): boolean {
  const startMin = toMinutes(start)
  const endMin = toMinutes(end)
  if (startMin === null || endMin === null || startMin === endMin) return false
  const current = now.getHours() * 60 + now.getMinutes()
  if (startMin < endMin) {
    return current >= startMin && current < endMin
  }
  return current >= startMin || current < endMin
}
