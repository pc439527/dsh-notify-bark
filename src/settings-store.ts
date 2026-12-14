/**
 * dsh-notify-bark settings model: schema, defaults, and event metadata.
 *
 * The plugin entry's own config IS the settings namespace: the Host `Config`
 * schema below is registered by the Loader, exposed to the settings transport
 * (redacted, with `role('secret')` fields stripped), and hot-reloaded in place.
 * Every editable field is `volatile()`, so the Loader hands `apply` stable
 * `{ get() }` references instead of a frozen snapshot — reads always follow
 * the current document without remounting the plugin.
 * @module dsh-notify-bark/settings-store
 */

import type { Volatile } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import {
  DEFAULT_SETTINGS,
  MAX_BODY_CHARS,
  MAX_DURATION_SEC,
  MIN_BODY_CHARS,
  MIN_DURATION_SEC,
  type BarkEventSettings,
  type BarkSettings,
  type QuietHoursMode,
} from './constants.ts'

export {
  DEFAULT_SETTINGS,
  EVENT_META,
  MAX_BODY_CHARS,
  MAX_DURATION_SEC,
  MAX_SOUND_LENGTH,
  MIN_BODY_CHARS,
  MIN_DURATION_SEC,
  TURN_END_EVENT_FLAG,
  isInQuietHours,
  isValidTimeOfDay,
  maskBarkUrl,
  sanitizeBarkUrl,
  sanitizeBaseUrl,
  type BarkDeliveryRecord,
  type BarkEventMeta,
  type BarkEventSettings,
  type BarkLevel,
  type BarkSettings,
  type QuietHoursMode,
} from './constants.ts'

/**
 * The resolved plugin config the Loader hands `apply`: every used field is a
 * retained volatile reference, so reading it inside the event listener always
 * follows the latest settings write.
 */
export interface Config {
  /** Master switch; when off nothing is sent. */
  enabled: Volatile<boolean>
  /** Full Bark endpoint — treated as a secret and never echoed to the browser. */
  barkUrl: Volatile<string>
  /** Per-event notification switches (one volatile object). */
  events: Volatile<BarkEventSettings>
  /** Append the AI's last reply to turn-end notifications. */
  includeAssistantText: Volatile<boolean>
  /** Truncation bound for the notification body. */
  maxBodyChars: Volatile<number>
  /** Bark group the notifications land in. */
  group: Volatile<string>
  /** Whether subagent child sessions (`origin: 'subagent'`) also notify. */
  includeSubagents?: Volatile<boolean>
  /** Optional Bark notification sound name. */
  sound?: Volatile<string>
  /** Optional DSH Web base URL for click-to-open session links. */
  dshBaseUrl?: Volatile<string>
  /** Minimum turn duration in seconds before pushing `completed` / `aborted`. */
  minDurationSec?: Volatile<number>
  /** Enable quiet-hours suppression / passive downgrade. */
  quietHoursEnabled?: Volatile<boolean>
  /** Quiet-hours start (`HH:MM`). */
  quietHoursStart?: Volatile<string>
  /** Quiet-hours end (`HH:MM`). */
  quietHoursEnd?: Volatile<string>
  /** Quiet-hours behavior (`'passive'` or `'mute'`). */
  quietHoursMode?: Volatile<QuietHoursMode>
}

/**
 * The plugin's Loader config schema. Every editable field is `volatile()` so
 * the settings transport can edit it live; `barkUrl` is `role('secret')` so
 * any redacted describe never carries it.
 */
export const Config = z.object({
  enabled: z.boolean().default(true).volatile(),
  barkUrl: z.string().role('secret').default('').volatile(),
  events: z.object({
    completed: z.boolean().default(true),
    error: z.boolean().default(true),
    blocked: z.boolean().default(true),
    aborted: z.boolean().default(false),
    maxTokens: z.boolean().default(true),
    interrupted: z.boolean().default(true),
    question: z.boolean().default(true),
    approval: z.boolean().default(true),
    planReview: z.boolean().default(false),
  }).volatile(),
  includeAssistantText: z.boolean().default(true).volatile(),
  maxBodyChars: z.number().min(MIN_BODY_CHARS).max(MAX_BODY_CHARS).default(300).volatile(),
  group: z.string().default('DeepSeek Harness').volatile(),
  includeSubagents: z.boolean().default(false).volatile(),
  sound: z.string().default('').volatile(),
  dshBaseUrl: z.string().default('').volatile(),
  minDurationSec: z.number().min(MIN_DURATION_SEC).max(MAX_DURATION_SEC).default(0).volatile(),
  quietHoursEnabled: z.boolean().default(false).volatile(),
  quietHoursStart: z.string().default('23:00').volatile(),
  quietHoursEnd: z.string().default('08:00').volatile(),
  quietHoursMode: z.union(['mute', 'passive']).default('passive').volatile(),
})

/**
 * Read a detached plain settings object from the live volatile config.
 * @param config - resolved config handed to `apply`.
 * @returns the current settings, defaults applied.
 */
export function readBarkSettings(config: Config): BarkSettings {
  return {
    enabled: config.enabled.get(),
    barkUrl: config.barkUrl.get(),
    events: { ...DEFAULT_SETTINGS.events, ...config.events.get() },
    includeAssistantText: config.includeAssistantText.get(),
    maxBodyChars: config.maxBodyChars.get(),
    group: config.group.get(),
    includeSubagents: config.includeSubagents?.get() ?? DEFAULT_SETTINGS.includeSubagents,
    sound: config.sound?.get() ?? DEFAULT_SETTINGS.sound,
    dshBaseUrl: config.dshBaseUrl?.get() ?? DEFAULT_SETTINGS.dshBaseUrl,
    minDurationSec: config.minDurationSec?.get() ?? DEFAULT_SETTINGS.minDurationSec,
    quietHoursEnabled: config.quietHoursEnabled?.get() ?? DEFAULT_SETTINGS.quietHoursEnabled,
    quietHoursStart: config.quietHoursStart?.get() ?? DEFAULT_SETTINGS.quietHoursStart,
    quietHoursEnd: config.quietHoursEnd?.get() ?? DEFAULT_SETTINGS.quietHoursEnd,
    quietHoursMode: config.quietHoursMode?.get() ?? DEFAULT_SETTINGS.quietHoursMode,
  }
}
