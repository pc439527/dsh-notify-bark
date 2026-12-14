import test from 'node:test'
import assert from 'node:assert/strict'
import {
  assistantTextOf,
  composeBody,
  createDedupLedger,
  createEventListener,
  intentOfEvent,
  lastAssistantText,
  workspaceNameOf,
} from '../lib/event-listener.js'
import { DEFAULT_SETTINGS } from '../lib/settings-store.js'

/** Minimal session stub satisfying the fields the listener reads. */
function session({ id = 's1', cwd, events = [] } = {}) {
  const header = {}
  if (cwd !== undefined) header.cwd = cwd
  return { id, header, events }
}

function sessionWithCwd(cwd) {
  return session({ cwd })
}

function event(type, data, seq = 1) {
  return { type, seq, time: Date.now(), data }
}

test('workspaceNameOf derives the workspace title from the cwd basename', () => {
  assert.equal(workspaceNameOf(sessionWithCwd('/home/u/dsh-notify-bark')), 'dsh-notify-bark')
  assert.equal(workspaceNameOf(session()), 's1')
  assert.equal(workspaceNameOf(sessionWithCwd('')), 's1')
})

test('intentOfEvent maps all six turn/end reasons', () => {
  const cases = [
    ['completed', 'completed', '✅ 任务完成'],
    ['error', 'error', '❌ 执行失败'],
    ['blocked', 'blocked', '🚫 执行被阻塞'],
    ['aborted', 'aborted', '⏹ 已中止'],
    ['max-tokens', 'maxTokens', '⚠️ Token 达到上限'],
    ['interrupted', 'interrupted', '⏸ 异常中断'],
  ]
  for (const [kind, flag, headline] of cases) {
    const intent = intentOfEvent(event('turn/end', { turn: 1, reason: { kind } }))
    assert.equal(intent?.flag, flag, kind)
    assert.equal(intent?.headline, headline, kind)
  }
})

test('intentOfEvent carries the error message for error turns', () => {
  const intent = intentOfEvent(event('turn/end', { turn: 1, reason: { kind: 'error', error: { message: 'npm build failed' } } }))
  assert.equal(intent?.detail, 'npm build failed')
})

test('intentOfEvent maps ask_user_question tool calls to the question intent', () => {
  const intent = intentOfEvent(event('tool/call', {
    turn: 1,
    step: 1,
    callId: 'c1',
    name: 'ask_user_question',
    arguments: JSON.stringify({ questions: [{ id: 'q1', question: '请选择通知消息的展示方式' }] }),
  }))
  assert.equal(intent?.flag, 'question')
  assert.equal(intent?.detail, '请选择通知消息的展示方式')
  assert.equal(intent?.headline, '❓ 等待你的回答')
})

test('intentOfEvent maps exit_plan_mode tool calls to the plan-review intent', () => {
  const intent = intentOfEvent(event('tool/call', { turn: 1, step: 1, callId: 'c2', name: 'exit_plan_mode', arguments: '{}' }))
  assert.equal(intent?.flag, 'planReview')
})

test('intentOfEvent maps approval/asked events to the approval intent', () => {
  const intent = intentOfEvent(event('approval/asked', { id: 'a1', toolName: 'bash', reason: '命令需要授权' }))
  assert.equal(intent?.flag, 'approval')
  assert.ok(intent?.detail.includes('bash'))
  assert.ok(intent?.detail.includes('需要授权'))
})

test('unrelated events produce no intent', () => {
  assert.equal(intentOfEvent(event('user/message', { turn: 1, content: [], source: { kind: 'user' } })), undefined)
  assert.equal(intentOfEvent(event('tool/call', { turn: 1, step: 1, callId: 'c3', name: 'bash', arguments: '{}' })), undefined)
})

test('lastAssistantText returns the newest assistant text block', () => {
  const events = [
    event('assistant/message', { turn: 1, step: 1, message: { content: [{ type: 'text', text: 'older' }] } }, 1),
    event('assistant/message', { turn: 2, step: 1, message: { content: [{ type: 'text', text: 'newest reply' }] } }, 2),
    event('tool/call', { turn: 2, step: 2, callId: 'c', name: 'bash', arguments: '{}' }, 3),
  ]
  assert.equal(lastAssistantText(events), 'newest reply')
  assert.equal(lastAssistantText([]), '')
})

test('assistantTextOf reads only assistant text blocks', () => {
  const assistantEvent = {
    type: 'assistant/message',
    seq: 1,
    time: Date.now(),
    data: { turn: 1, step: 1, message: { content: [
      { type: 'text', text: 'line one' },
      { type: 'tool-call', id: 'c1', name: 'bash', arguments: '{}' },
      { type: 'text', text: 'line two' },
    ] } },
  }
  assert.equal(assistantTextOf(assistantEvent), 'line one\nline two')
  assert.equal(assistantTextOf(event('user/message', { turn: 1, content: [] })), '')
})

test('composeBody appends assistant text only when enabled', () => {
  const intent = { flag: 'completed', headline: '✅ 任务完成', detail: '' }
  const withText = composeBody(intent, { ...DEFAULT_SETTINGS, includeAssistantText: true }, '完成啦')
  assert.ok(withText.includes('完成啦'))
  const without = composeBody(intent, { ...DEFAULT_SETTINGS, includeAssistantText: false }, '完成啦')
  assert.ok(!without.includes('完成啦'))
})

test('composeBody truncates to maxBodyChars with an ellipsis', () => {
  const intent = { flag: 'completed', headline: '✅ 任务完成', detail: 'x'.repeat(500) }
  const body = composeBody(intent, { ...DEFAULT_SETTINGS, maxBodyChars: 50 }, '')
  assert.ok(body.length <= 51)
  assert.ok(body.endsWith('…'))
})

test('dedup ledger admits each key once', () => {
  const ledger = createDedupLedger(10)
  assert.equal(ledger.test('s1:5'), true)
  assert.equal(ledger.test('s1:5'), false)
  assert.equal(ledger.test('s1:6'), true)
})

test('intentOfEvent formats DSH 0.3 aborted causes and ignores forked turn/end', () => {
  assert.equal(
    intentOfEvent(event('turn/end', { turn: 1, reason: { kind: 'aborted', reason: { kind: 'user' } } })).detail,
    '已手动中止',
  )
  assert.equal(
    intentOfEvent(event('turn/end', { turn: 1, reason: { kind: 'aborted', reason: { kind: 'parent' } } })).detail,
    '由父会话中止',
  )
  assert.equal(
    intentOfEvent(event('turn/end', { turn: 1, reason: { kind: 'aborted', reason: { kind: 'hook', reason: 'budget' } } })).detail,
    '被 Hook 中止：budget',
  )
  assert.equal(
    intentOfEvent(event('turn/end', { turn: 1, reason: { kind: 'aborted', reason: { kind: 'disposed' } } })).detail,
    '因宿主关闭而中止',
  )
  assert.equal(
    intentOfEvent(event('turn/end', { turn: 1, reason: { kind: 'forked' } })),
    undefined,
  )
})

test('createEventListener applies quiet-hours passive downgrade and mute suppression', async () => {
  const pushed = []
  const deliveries = []
  globalThis.fetch = async (_url, init) => {
    pushed.push(JSON.parse(init.body))
    return new Response('{"code":200}', { status: 200 })
  }

  let settings = {
    ...DEFAULT_SETTINGS,
    barkUrl: 'https://api.day.app/testkey',
    sound: 'minuet',
    quietHoursEnabled: true,
    quietHoursStart: '23:00',
    quietHoursEnd: '08:00',
    quietHoursMode: 'passive',
  }
  let listener
  const fakeCtx = {
    on: (_ev, fn) => {
      listener = fn
      return () => {}
    },
    logger: { warn: () => {} },
  }
  createEventListener(fakeCtx, () => settings, undefined, {
    now: () => new Date(2026, 0, 1, 23, 30),
    onDelivery: (rec) => deliveries.push(rec),
  })

  // Passive mode downgrades level to passive and omits sound.
  listener(
    { id: 's-quiet-1', header: { cwd: '/tmp/app' } },
    event('turn/end', { turn: 1, reason: { kind: 'completed' } }, 1),
  )
  await new Promise((resolve) => setTimeout(resolve, 30))
  assert.equal(pushed.length, 1)
  assert.equal(pushed[0].level, 'passive')
  assert.equal(pushed[0].sound, undefined)
  assert.equal(deliveries.length, 1)
  assert.equal(deliveries[0].ok, true)

  // Mute mode skips pushing altogether.
  settings = { ...settings, quietHoursMode: 'mute' }
  listener(
    { id: 's-quiet-2', header: { cwd: '/tmp/app' } },
    event('turn/end', { turn: 1, reason: { kind: 'completed' } }, 2),
  )
  await new Promise((resolve) => setTimeout(resolve, 30))
  assert.equal(pushed.length, 1)
})
