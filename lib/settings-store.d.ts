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
import type { Volatile } from '@deepseek-ai/cordis';
import z from '@deepseek-ai/schemastery';
import { type BarkEventSettings, type BarkSettings, type QuietHoursMode } from './constants.ts';
export { DEFAULT_SETTINGS, EVENT_META, MAX_BODY_CHARS, MAX_DURATION_SEC, MAX_SOUND_LENGTH, MIN_BODY_CHARS, MIN_DURATION_SEC, TURN_END_EVENT_FLAG, isInQuietHours, isValidTimeOfDay, maskBarkUrl, sanitizeBarkUrl, sanitizeBaseUrl, type BarkDeliveryRecord, type BarkEventMeta, type BarkEventSettings, type BarkLevel, type BarkSettings, type QuietHoursMode, } from './constants.ts';
/**
 * The resolved plugin config the Loader hands `apply`: every used field is a
 * retained volatile reference, so reading it inside the event listener always
 * follows the latest settings write.
 */
export interface Config {
    /** Master switch; when off nothing is sent. */
    enabled: Volatile<boolean>;
    /** Full Bark endpoint — treated as a secret and never echoed to the browser. */
    barkUrl: Volatile<string>;
    /** Per-event notification switches (one volatile object). */
    events: Volatile<BarkEventSettings>;
    /** Append the AI's last reply to turn-end notifications. */
    includeAssistantText: Volatile<boolean>;
    /** Truncation bound for the notification body. */
    maxBodyChars: Volatile<number>;
    /** Bark group the notifications land in. */
    group: Volatile<string>;
    /** Whether subagent child sessions (`origin: 'subagent'`) also notify. */
    includeSubagents?: Volatile<boolean>;
    /** Optional Bark notification sound name. */
    sound?: Volatile<string>;
    /** Optional DSH Web base URL for click-to-open session links. */
    dshBaseUrl?: Volatile<string>;
    /** Minimum turn duration in seconds before pushing `completed` / `aborted`. */
    minDurationSec?: Volatile<number>;
    /** Enable quiet-hours suppression / passive downgrade. */
    quietHoursEnabled?: Volatile<boolean>;
    /** Quiet-hours start (`HH:MM`). */
    quietHoursStart?: Volatile<string>;
    /** Quiet-hours end (`HH:MM`). */
    quietHoursEnd?: Volatile<string>;
    /** Quiet-hours behavior (`'passive'` or `'mute'`). */
    quietHoursMode?: Volatile<QuietHoursMode>;
}
/**
 * The plugin's Loader config schema. Every editable field is `volatile()` so
 * the settings transport can edit it live; `barkUrl` is `role('secret')` so
 * any redacted describe never carries it.
 */
export declare const Config: z<Schemastery.ObjectS<NoInfer<{
    enabled: z<boolean, boolean, "volatile-defined">;
    barkUrl: z<string, string, "volatile-defined">;
    events: z<NoInfer<Schemastery.ObjectS<NoInfer<{
        completed: z<boolean, boolean, "defined">;
        error: z<boolean, boolean, "defined">;
        blocked: z<boolean, boolean, "defined">;
        aborted: z<boolean, boolean, "defined">;
        maxTokens: z<boolean, boolean, "defined">;
        interrupted: z<boolean, boolean, "defined">;
        question: z<boolean, boolean, "defined">;
        approval: z<boolean, boolean, "defined">;
        planReview: z<boolean, boolean, "defined">;
    }>>>, NoInfer<Schemastery.ObjectT<NoInfer<{
        completed: z<boolean, boolean, "defined">;
        error: z<boolean, boolean, "defined">;
        blocked: z<boolean, boolean, "defined">;
        aborted: z<boolean, boolean, "defined">;
        maxTokens: z<boolean, boolean, "defined">;
        interrupted: z<boolean, boolean, "defined">;
        question: z<boolean, boolean, "defined">;
        approval: z<boolean, boolean, "defined">;
        planReview: z<boolean, boolean, "defined">;
    }>>>, "volatile">;
    includeAssistantText: z<boolean, boolean, "volatile-defined">;
    maxBodyChars: z<number, number, "volatile-defined">;
    group: z<string, string, "volatile-defined">;
    includeSubagents: z<boolean, boolean, "volatile-defined">;
    sound: z<string, string, "volatile-defined">;
    dshBaseUrl: z<string, string, "volatile-defined">;
    minDurationSec: z<number, number, "volatile-defined">;
    quietHoursEnabled: z<boolean, boolean, "volatile-defined">;
    quietHoursStart: z<string, string, "volatile-defined">;
    quietHoursEnd: z<string, string, "volatile-defined">;
    quietHoursMode: z<"mute" | "passive", "mute" | "passive", "volatile-defined">;
}>>, Schemastery.ObjectT<NoInfer<{
    enabled: z<boolean, boolean, "volatile-defined">;
    barkUrl: z<string, string, "volatile-defined">;
    events: z<NoInfer<Schemastery.ObjectS<NoInfer<{
        completed: z<boolean, boolean, "defined">;
        error: z<boolean, boolean, "defined">;
        blocked: z<boolean, boolean, "defined">;
        aborted: z<boolean, boolean, "defined">;
        maxTokens: z<boolean, boolean, "defined">;
        interrupted: z<boolean, boolean, "defined">;
        question: z<boolean, boolean, "defined">;
        approval: z<boolean, boolean, "defined">;
        planReview: z<boolean, boolean, "defined">;
    }>>>, NoInfer<Schemastery.ObjectT<NoInfer<{
        completed: z<boolean, boolean, "defined">;
        error: z<boolean, boolean, "defined">;
        blocked: z<boolean, boolean, "defined">;
        aborted: z<boolean, boolean, "defined">;
        maxTokens: z<boolean, boolean, "defined">;
        interrupted: z<boolean, boolean, "defined">;
        question: z<boolean, boolean, "defined">;
        approval: z<boolean, boolean, "defined">;
        planReview: z<boolean, boolean, "defined">;
    }>>>, "volatile">;
    includeAssistantText: z<boolean, boolean, "volatile-defined">;
    maxBodyChars: z<number, number, "volatile-defined">;
    group: z<string, string, "volatile-defined">;
    includeSubagents: z<boolean, boolean, "volatile-defined">;
    sound: z<string, string, "volatile-defined">;
    dshBaseUrl: z<string, string, "volatile-defined">;
    minDurationSec: z<number, number, "volatile-defined">;
    quietHoursEnabled: z<boolean, boolean, "volatile-defined">;
    quietHoursStart: z<string, string, "volatile-defined">;
    quietHoursEnd: z<string, string, "volatile-defined">;
    quietHoursMode: z<"mute" | "passive", "mute" | "passive", "volatile-defined">;
}>>, "plain">;
/**
 * Read a detached plain settings object from the live volatile config.
 * @param config - resolved config handed to `apply`.
 * @returns the current settings, defaults applied.
 */
export declare function readBarkSettings(config: Config): BarkSettings;
//# sourceMappingURL=settings-store.d.ts.map