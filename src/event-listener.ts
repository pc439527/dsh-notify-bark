/**
 * dsh-notify-bark Host event listener: watches the `session/event` firehose
 * and maps turn endings, user questions, plan reviews, and approval requests
 * onto Bark pushes. Everything runs on the Host, so the browser being closed
 * does not matter.
 * @module dsh-notify-bark/event-listener
 */

import { basename } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type { Session, SessionEvent } from '@deepseek-ai/dsh-session'
// Type-only: pulls dsh-user-approval's session event-map augmentation, which
// adds the approval/asked event to the SessionEventMap interface.
import type {} from '@deepseek-ai/dsh-user-approval'
import { BARK_ERROR_CODES, BarkSendError, buildSessionUrl, sendBark, type BarkPayload } from './bark-service.ts'
import {
  EVENT_META,
  TURN_END_EVENT_FLAG,
  isInQuietHours,
  sanitizeBarkUrl,
  type BarkDeliveryRecord,
  type BarkEventSettings,
  type BarkSettings,
} from './constants.ts'

/** Workspace title for a session: last path segment of its cwd, else its id. */
export function workspaceNameOf(session: Session): string {
  const cwd = session.header.cwd
  return cwd !== undefined && cwd.length > 0 ? basename(cwd) : String(session.id)
}

/** A decided notification: which event fired, its headline, and extra detail. */
export interface NotificationIntent {
  /** The settings event flag this notification maps to. */
  flag: keyof BarkEventSettings
  /** Headline, e.g. "✅ 任务完成". */
  headline: string
  /** Event-specific detail line (error message, question text, …). */
  detail: string
}

/** Optional hooks for observing deliveries or injecting a deterministic clock in tests. */
export interface EventListenerOptions {
  /** Called whenever a Bark push settles (succeeded or failed). */
  onDelivery?: (record: BarkDeliveryRecord) => void
  /** Clock thunk for quiet-hours & turn-duration evaluation (defaults to `() => new Date()`). */
  now?: () => Date
}

/**
 * Extract the assistant reply text from one `assistant/message` event.
 * @param event - a session event; non-assistant events yield an empty string.
 * @returns the event's text blocks joined by newlines, trimmed.
 */
export function assistantTextOf(event: SessionEvent): string {
  if (event.type !== 'assistant/message') return ''
  const blocks = event.data.message.content ?? []
  return blocks
    .filter((block): block is { type: 'text'; text: string } => block.type === 'text')
    .map((block) => block.text)
    .join('\n')
    .trim()
}

/**
 * Scan an event list backwards for the newest assistant reply text. Kept as a
 * pure helper (and the unit-test seam); the live listener instead tracks the
 * latest reply incrementally.
 * @param events - session events in log order.
 * @returns the newest assistant text, or an empty string.
 */
export function lastAssistantText(events: readonly SessionEvent[]): string {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index]
    if (event === undefined) continue
    const text = assistantTextOf(event)
    if (text.length > 0) return text
  }
  return ''
}

/** Format DSH 0.3 `TurnEndCancelCause` into a concise human-readable line. */
function abortedDetailOf(reason: unknown): string {
  if (typeof reason !== 'object' || reason === null || !('kind' in reason)) return ''
  const cause = reason as { kind: string; reason?: string }
  switch (cause.kind) {
    case 'user':
      return '已手动中止'
    case 'parent':
      return '由父会话中止'
    case 'hook':
      return typeof cause.reason === 'string' && cause.reason.trim().length > 0
        ? `被 Hook 中止：${cause.reason.trim()}`
        : '被 Hook 中止'
    case 'disposed':
      return '因宿主关闭而中止'
    default:
      return ''
  }
}

/**
 * Decide whether a session event should notify, and with what content.
 *
 * `approval/asked` is declared by dsh-user-approval through a session
 * event-map augmentation (imported above), so it participates in the
 * discriminated union exactly like the core event types.
 * @returns the intent, or undefined when the event is not notifiable.
 */
export function intentOfEvent(event: SessionEvent): NotificationIntent | undefined {
  switch (event.type) {
    case 'turn/end': {
      const flag = TURN_END_EVENT_FLAG[event.data.reason.kind]
      if (flag === undefined) return undefined
      const meta = EVENT_META[flag]
      let detail = ''
      if (event.data.reason.kind === 'error') {
        detail = event.data.reason.error?.message ?? '任务执行出错'
      } else if (event.data.reason.kind === 'blocked') {
        detail = '任务被阻塞，等待你处理'
      } else if (event.data.reason.kind === 'max-tokens') {
        detail = '某一步骤达到输出 Token 上限'
      } else if (event.data.reason.kind === 'interrupted') {
        detail = '会话曾被异常中断，等待恢复'
      } else if (event.data.reason.kind === 'aborted') {
        detail = abortedDetailOf(event.data.reason.reason)
      }
      return { flag, headline: meta.headline, detail }
    }
    case 'tool/call': {
      if (event.data.name === 'ask_user_question') {
        let question = ''
        try {
          const parsed = JSON.parse(event.data.arguments) as { questions?: Array<{ question?: string }> }
          question = parsed.questions?.[0]?.question ?? ''
        } catch {
          question = ''
        }
        return {
          flag: 'question',
          headline: EVENT_META.question.headline,
          detail: question,
        }
      }
      if (event.data.name === 'exit_plan_mode') {
        return {
          flag: 'planReview',
          headline: EVENT_META.planReview.headline,
          detail: 'Agent 已提交计划，等待你的确认',
        }
      }
      return undefined
    }
    case 'approval/asked': {
      const tool = event.data.toolName.length > 0 ? `工具 ${event.data.toolName}` : '一个操作'
      const reason = event.data.reason !== undefined && event.data.reason.length > 0 ? `：${event.data.reason}` : ''
      return {
        flag: 'approval',
        headline: EVENT_META.approval.headline,
        detail: `${tool} 需要授权${reason}`,
      }
    }
    default:
      return undefined
  }
}

/** Compose the final body, honoring the content-length bound. */
export function composeBody(intent: NotificationIntent, settings: BarkSettings, assistantText: string): string {
  const parts = [intent.headline]
  if (intent.detail.length > 0) parts.push(intent.detail)
  if (settings.includeAssistantText && assistantText.length > 0) parts.push('', assistantText)
  const body = parts.join('\n')
  return body.length > settings.maxBodyChars ? `${body.slice(0, settings.maxBodyChars)}…` : body
}

/** Bounded dedup ledger: one entry per session:seq, evicting the oldest. */
export function createDedupLedger(maxEntries = 500): { test(key: string): boolean } {
  const seen = new Map<string, number>()
  const windowMs = 24 * 60 * 60 * 1000
  return {
    test(key: string): boolean {
      const now = Date.now()
      const previous = seen.get(key)
      if (previous !== undefined && now - previous < windowMs) return false
      seen.set(key, now)
      if (seen.size > maxEntries) {
        const oldest = seen.keys().next().value
        if (oldest !== undefined) seen.delete(oldest)
      }
      return true
    },
  }
}

function lruSet<K, V>(map: Map<K, V>, key: K, value: V, maxSize: number): void {
  map.delete(key)
  map.set(key, value)
  if (map.size > maxSize) {
    const oldest = map.keys().next().value
    if (oldest !== undefined) map.delete(oldest)
  }
}

/**
 * Subscribe the plugin to `session/event` and push Bark notifications.
 * @param ctx - plugin context.
 * @param getSettings - live settings thunk (follows the settings section).
 * @param deliverySignal - cancels pending sends when the plugin unloads.
 * @param options - optional delivery observer & clock override.
 * @returns the disposer removing the listener (cordis ctx.on returns one).
 */
export function createEventListener(
  ctx: Context,
  getSettings: () => BarkSettings,
  deliverySignal?: AbortSignal,
  options?: EventListenerOptions,
): () => void {
  const dedup = createDedupLedger()
  const maxTrackedSessions = 200
  const lastReply = new Map<string, string>()
  const turnStartedAt = new Map<string, number>()
  const getNow = options?.now ?? (() => new Date())

  const listener = (session: Session, event: SessionEvent): void => {
    const sessionKey = String(session.id)

    if (event.type === 'turn/start') {
      lruSet(turnStartedAt, sessionKey, getNow().getTime(), maxTrackedSessions)
      return
    }

    if (event.type === 'assistant/message') {
      const text = assistantTextOf(event)
      if (text.length > 0) {
        lruSet(lastReply, sessionKey, text, maxTrackedSessions)
      }
      return
    }

    // One push per logical event, even across reconnects or reloads.
    if (!dedup.test(`${sessionKey}:${event.seq}`)) return

    const startedAt = event.type === 'turn/end' ? turnStartedAt.get(sessionKey) : undefined
    if (event.type === 'turn/end') turnStartedAt.delete(sessionKey)

    const settings = getSettings()
    if (!settings.enabled) return

    // DSH 0.3 subagent child sessions (`origin: 'subagent'`) stay silent unless opted in.
    if (session.header.origin === 'subagent' && !settings.includeSubagents) return

    const endpoint = sanitizeBarkUrl(settings.barkUrl)
    if (endpoint.length === 0) return

    const intent = intentOfEvent(event)
    if (intent === undefined) return
    if (!settings.events[intent.flag]) return

    // Suppress short turns for routine completed / aborted turns only.
    const nowDate = getNow()
    if (
      (intent.flag === 'completed' || intent.flag === 'aborted')
      && settings.minDurationSec > 0
      && startedAt !== undefined
      && nowDate.getTime() - startedAt < settings.minDurationSec * 1000
    ) {
      return
    }

    // Quiet-hours handling: mute skips completely; passive downgrades level and drops sound.
    const inQuiet = settings.quietHoursEnabled
      && isInQuietHours(nowDate, settings.quietHoursStart, settings.quietHoursEnd)
    if (inQuiet && settings.quietHoursMode === 'mute') return

    const assistantText = event.type === 'turn/end' ? (lastReply.get(sessionKey) ?? '') : ''
    const meta = EVENT_META[intent.flag]
    const body = composeBody(intent, settings, assistantText)

    const payload: BarkPayload = {
      title: workspaceNameOf(session),
      body,
      group: settings.group,
      level: inQuiet ? 'passive' : meta.level,
    }
    const sound = settings.sound.trim()
    if (!inQuiet && sound.length > 0) payload.sound = sound
    const url = buildSessionUrl(settings.dshBaseUrl, sessionKey)
    if (url !== undefined) payload.url = url

    void sendBark(endpoint, payload, undefined, deliverySignal).then(
      () => {
        options?.onDelivery?.({ at: getNow().getTime(), event: intent.flag, ok: true })
      },
      (error: unknown) => {
        if (error instanceof BarkSendError && error.code === BARK_ERROR_CODES.CANCELLED) return
        const message = error instanceof BarkSendError ? error.message : '未知错误'
        options?.onDelivery?.({ at: getNow().getTime(), event: intent.flag, ok: false, error: message })
        ctx.logger.warn(`[bark-notify] 推送失败：${message}`)
      },
    )
  }

  return ctx.on('session/event', listener)
}
