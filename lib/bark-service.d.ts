/**
 * dsh-notify-bark Bark HTTP sender: JSON POST to the configured endpoint with
 * bounded timeout, transient-failure retry, and a stable error taxonomy.
 * The endpoint is treated as a credential — callers must never log it.
 * @module dsh-notify-bark/bark-service
 */
import { type BarkLevel } from './constants.ts';
/** Payload accepted by the Bark V2 server (POST <base> as JSON). */
export interface BarkPayload {
    title: string;
    body: string;
    group?: string;
    level?: BarkLevel;
    sound?: string;
    url?: string;
}
/** Stable send-failure taxonomy surfaced to the settings section. */
export declare const BARK_ERROR_CODES: {
    readonly NOT_CONFIGURED: "BARK_NOT_CONFIGURED";
    readonly HTTP_ERROR: "BARK_HTTP_ERROR";
    readonly NETWORK_ERROR: "BARK_NETWORK_ERROR";
    readonly TIMEOUT: "BARK_TIMEOUT";
    readonly CANCELLED: "BARK_CANCELLED";
};
/** A Bark delivery failure with a stable machine code. */
export declare class BarkSendError extends Error {
    /** Stable machine code from {@link BARK_ERROR_CODES}. */
    code: string;
    /** Optional HTTP status when {@link code} is `BARK_HTTP_ERROR`. */
    status?: number;
    constructor(message: string, code: string, status?: number);
}
/**
 * POST a Bark notification to `endpoint`, retrying transient failures
 * (network errors, timeouts, and 5xx HTTP statuses) with exponential backoff.
 *
 * @param endpoint - full Bark endpoint (https://api.day.app/<key> or a self-hosted server).
 * @param payload - Bark V2 JSON payload.
 * @param timeoutMs - abort bound for each attempt.
 * @param lifetime - optional signal that cancels delivery when the plugin unloads.
 * @param retries - number of retries on transient failures (default 2, i.e. up to 3 attempts).
 * @param retryDelayMs - initial backoff delay in milliseconds (doubles each retry).
 * @throws {BarkSendError} on invalid endpoint, non-2xx, cancellation, timeout, or network failure.
 */
export declare function sendBark(endpoint: string, payload: BarkPayload, timeoutMs?: number, lifetime?: AbortSignal, retries?: number, retryDelayMs?: number): Promise<void>;
/**
 * Build a click-to-open DSH Web URL for one session when `dshBaseUrl` is set.
 * Returns `undefined` when `dshBaseUrl` is blank or invalid.
 */
export declare function buildSessionUrl(dshBaseUrl: string, sessionId?: string): string | undefined;
/**
 * Build the test-notification payload. The test fires from the settings
 * section, so the workspace title is fixed copy.
 */
export declare function buildTestPayload(group: string, sound?: string, dshBaseUrl?: string): BarkPayload;
//# sourceMappingURL=bark-service.d.ts.map