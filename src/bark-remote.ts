/**
 * dsh-notify-bark Host Remote service — the barkNotify namespace.
 *
 * The service rides DSH's Typert Remote path: `TypertRemoteService` publishes
 * the binding, the Gateway discovers the `@Remote` methods (SRC mode derives
 * the descriptor from the live method signatures), and every browser call
 * crosses the authenticated shared /api channel.
 * @module dsh-notify-bark/bark-remote
 */

import type { Context } from '@deepseek-ai/cordis'
import { Remote, RemoteError, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import { BARK_ERROR_CODES, BarkSendError, buildTestPayload, sendBark } from './bark-service.ts'
import { maskBarkUrl, type BarkDeliveryRecord, type BarkSettings } from './constants.ts'
import {
  BARK_REMOTE_NAMESPACE,
  type BarkGetValue,
  type BarkSetPatch,
  type BarkSetResult,
  type BarkTestResult,
  validateSetPatch,
} from './remote-contract.ts'

/** What the Remote service needs from the plugin body. */
export interface BarkRemoteDeps {
  /** Live resolved settings (follows the settings document). */
  getSettings(): BarkSettings
  /** Cancels test deliveries when the plugin unloads. */
  deliverySignal?: AbortSignal
  /** Persist a validated patch into the plugin's settings namespace. */
  update(patch: BarkSetPatch): Promise<void>
  /** Read the most recent Host-side delivery outcome (optional). */
  getLastDelivery?: () => BarkDeliveryRecord | null
  /** Record the outcome of a delivery attempt (optional). */
  recordDelivery?: (record: BarkDeliveryRecord) => void
}

/**
 * The barkNotify Remote service: get / set / test over the shared /api channel.
 * get answers with the masked status and never echoes the endpoint; set
 * accepts new values only; test sends one push from the configured endpoint.
 */
export class BarkSettingsRemote extends TypertRemoteService {
  private readonly deps: BarkRemoteDeps

  constructor(ctx: Context, deps: BarkRemoteDeps) {
    super(ctx, BARK_REMOTE_NAMESPACE)
    this.deps = deps
  }

  @Remote async get(): Promise<BarkGetValue> {
    const settings = this.deps.getSettings()
    const { configured, masked } = maskBarkUrl(settings.barkUrl)
    return {
      settings: {
        enabled: settings.enabled,
        events: settings.events,
        includeAssistantText: settings.includeAssistantText,
        maxBodyChars: settings.maxBodyChars,
        group: settings.group,
        includeSubagents: settings.includeSubagents,
        sound: settings.sound,
        dshBaseUrl: settings.dshBaseUrl,
        minDurationSec: settings.minDurationSec,
        quietHoursEnabled: settings.quietHoursEnabled,
        quietHoursStart: settings.quietHoursStart,
        quietHoursEnd: settings.quietHoursEnd,
        quietHoursMode: settings.quietHoursMode,
      },
      status: {
        enabled: settings.enabled,
        configured,
        masked,
        lastDelivery: this.deps.getLastDelivery?.() ?? null,
      },
    }
  }

  @Remote async set(patch: unknown): Promise<BarkSetResult> {
    const verdict = validateSetPatch(patch)
    if (verdict.message !== undefined || verdict.patch === undefined) {
      throw new RemoteError('gateway/bad-request', verdict.message ?? 'set: patch must be an object', {})
    }
    await this.deps.update(verdict.patch)
    return { saved: true }
  }

  @Remote async test(group?: string): Promise<BarkTestResult> {
    const settings = this.deps.getSettings()
    const resolved = typeof group === 'string' && group.trim().length > 0 ? group.trim() : settings.group
    try {
      await sendBark(
        settings.barkUrl,
        buildTestPayload(resolved, settings.sound, settings.dshBaseUrl),
        undefined,
        this.deps.deliverySignal,
      )
      this.deps.recordDelivery?.({ at: Date.now(), event: 'test', ok: true })
    } catch (error) {
      if (!(error instanceof BarkSendError)) {
        this.deps.recordDelivery?.({ at: Date.now(), event: 'test', ok: false, error: 'Bark 测试推送失败' })
        throw new RemoteError('gateway/internal', 'Bark 测试推送失败', {})
      }
      if (error.code === BARK_ERROR_CODES.NOT_CONFIGURED) {
        throw new RemoteError('gateway/bad-request', `${error.message}，请先修正并保存`, {})
      }
      if (error.code === BARK_ERROR_CODES.CANCELLED) {
        throw new RemoteError('gateway/cancelled', error.message, {})
      }
      this.deps.recordDelivery?.({ at: Date.now(), event: 'test', ok: false, error: error.message })
      throw new RemoteError('gateway/internal', error.message, {})
    }
    return { sent: true }
  }
}

/**
 * Publish the Remote service for the plugin's fiber.
 * @param ctx - plugin context.
 * @param deps - settings read/write access.
 */
export function registerBarkRemote(ctx: Context, deps: BarkRemoteDeps): void {
  new BarkSettingsRemote(ctx, deps)
}
