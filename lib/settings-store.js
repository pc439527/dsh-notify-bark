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
import z from '@deepseek-ai/schemastery';
import { DEFAULT_SETTINGS, MAX_BODY_CHARS, MAX_DURATION_SEC, MIN_BODY_CHARS, MIN_DURATION_SEC, } from "./constants.js";
export { DEFAULT_SETTINGS, EVENT_META, MAX_BODY_CHARS, MAX_DURATION_SEC, MAX_SOUND_LENGTH, MIN_BODY_CHARS, MIN_DURATION_SEC, TURN_END_EVENT_FLAG, isInQuietHours, isValidTimeOfDay, maskBarkUrl, sanitizeBarkUrl, sanitizeBaseUrl, } from "./constants.js";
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
});
/**
 * Read a detached plain settings object from the live volatile config.
 * @param config - resolved config handed to `apply`.
 * @returns the current settings, defaults applied.
 */
export function readBarkSettings(config) {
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
    };
}
//# sourceMappingURL=settings-store.js.map