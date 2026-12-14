/**
 * dsh-notify-bark Bark HTTP sender: JSON POST to the configured endpoint with
 * bounded timeout, transient-failure retry, and a stable error taxonomy.
 * The endpoint is treated as a credential — callers must never log it.
 * @module dsh-notify-bark/bark-service
 */

import { sanitizeBarkUrl, sanitizeBaseUrl, type BarkLevel } from './constants.ts'

/** Payload accepted by the Bark V2 server (POST <base> as JSON). */
export interface BarkPayload {
  title: string
  body: string
  group?: string
  level?: BarkLevel
  sound?: string
  url?: string
}

/** Stable send-failure taxonomy surfaced to the settings section. */
export const BARK_ERROR_CODES = {
  NOT_CONFIGURED: 'BARK_NOT_CONFIGURED',
  HTTP_ERROR: 'BARK_HTTP_ERROR',
  NETWORK_ERROR: 'BARK_NETWORK_ERROR',
  TIMEOUT: 'BARK_TIMEOUT',
  CANCELLED: 'BARK_CANCELLED',
} as const

/** A Bark delivery failure with a stable machine code. */
export class BarkSendError extends Error {
  /** Stable machine code from {@link BARK_ERROR_CODES}. */
  code: string
  /** Optional HTTP status when {@link code} is `BARK_HTTP_ERROR`. */
  status?: number

  constructor(message: string, code: string, status?: number) {
    super(message)
    this.name = 'BarkSendError'
    this.code = code
    if (status !== undefined) this.status = status
  }
}

/** Sleep for `ms`, aborting immediately if `signal` fires. */
function waitWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) {
    if (signal?.aborted) return Promise.reject(new BarkSendError('Bark 推送已取消', BARK_ERROR_CODES.CANCELLED))
    return Promise.resolve()
  }
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new BarkSendError('Bark 推送已取消', BARK_ERROR_CODES.CANCELLED))
      return
    }
    const onAbort = (): void => {
      clearTimeout(timer)
      reject(new BarkSendError('Bark 推送已取消', BARK_ERROR_CODES.CANCELLED))
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

function isRetryableError(error: BarkSendError): boolean {
  if (error.code === BARK_ERROR_CODES.NETWORK_ERROR || error.code === BARK_ERROR_CODES.TIMEOUT) return true
  if (error.code === BARK_ERROR_CODES.HTTP_ERROR && error.status !== undefined && error.status >= 500) return true
  return false
}

async function sendOnce(
  base: string,
  payload: BarkPayload,
  timeoutMs: number,
  lifetime?: AbortSignal,
): Promise<void> {
  const timeout = new AbortController()
  const signal = lifetime === undefined ? timeout.signal : AbortSignal.any([lifetime, timeout.signal])
  const timer = setTimeout(() => timeout.abort(), timeoutMs)
  try {
    signal.throwIfAborted()
    const response = await fetch(base, {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
      signal,
    })
    // The response body and transport errors can echo the endpoint or payload.
    void response.body?.cancel().catch(() => {})
    if (!response.ok) {
      throw new BarkSendError(`Bark HTTP ${response.status}`, BARK_ERROR_CODES.HTTP_ERROR, response.status)
    }
  } catch (error) {
    if (error instanceof BarkSendError) throw error
    if (timeout.signal.aborted && signal.reason === timeout.signal.reason) {
      throw new BarkSendError(`Bark 请求超时（${timeoutMs}ms）`, BARK_ERROR_CODES.TIMEOUT)
    }
    if (lifetime?.aborted) throw new BarkSendError('Bark 推送已取消', BARK_ERROR_CODES.CANCELLED)
    throw new BarkSendError('Bark 网络请求失败，请检查连接和推送地址', BARK_ERROR_CODES.NETWORK_ERROR)
  } finally {
    clearTimeout(timer)
  }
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
export async function sendBark(
  endpoint: string,
  payload: BarkPayload,
  timeoutMs = 5000,
  lifetime?: AbortSignal,
  retries = 2,
  retryDelayMs = 300,
): Promise<void> {
  const base = sanitizeBarkUrl(endpoint)
  if (base.length === 0) {
    const message = endpoint.trim().length === 0
      ? '未配置 Bark 推送地址'
      : 'Bark 推送地址不是合法 http(s) URL，请检查基础地址'
    throw new BarkSendError(message, BARK_ERROR_CODES.NOT_CONFIGURED)
  }

  const maxAttempts = Math.max(1, Math.floor(retries) + 1)
  let lastError: BarkSendError | undefined
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      await sendOnce(base, payload, timeoutMs, lifetime)
      return
    } catch (error) {
      const barkError = error instanceof BarkSendError
        ? error
        : new BarkSendError('Bark 网络请求失败，请检查连接和推送地址', BARK_ERROR_CODES.NETWORK_ERROR)
      lastError = barkError
      if (attempt + 1 >= maxAttempts || !isRetryableError(barkError)) {
        throw barkError
      }
      await waitWithSignal(retryDelayMs * (2 ** attempt), lifetime)
    }
  }
  throw lastError ?? new BarkSendError('Bark 网络请求失败，请检查连接和推送地址', BARK_ERROR_CODES.NETWORK_ERROR)
}

/**
 * Build a click-to-open DSH Web URL for one session when `dshBaseUrl` is set.
 * Returns `undefined` when `dshBaseUrl` is blank or invalid.
 */
export function buildSessionUrl(dshBaseUrl: string, sessionId?: string): string | undefined {
  const base = sanitizeBaseUrl(dshBaseUrl)
  if (base.length === 0) return undefined
  if (sessionId === undefined || sessionId.length === 0) return base
  return `${base}/?session=${encodeURIComponent(sessionId)}`
}

/**
 * Build the test-notification payload. The test fires from the settings
 * section, so the workspace title is fixed copy.
 */
export function buildTestPayload(group: string, sound?: string, dshBaseUrl?: string): BarkPayload {
  const payload: BarkPayload = {
    title: 'DeepSeek Harness',
    body: '🔔 Bark 通知已连通\n这是一条来自 DSH 的测试推送。',
    group,
    level: 'active',
  }
  const trimmedSound = sound?.trim() ?? ''
  if (trimmedSound.length > 0) payload.sound = trimmedSound
  const url = dshBaseUrl !== undefined ? buildSessionUrl(dshBaseUrl) : undefined
  if (url !== undefined) payload.url = url
  return payload
}
