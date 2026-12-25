import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Context } from '@deepseek-ai/cordis'
import { DEFAULT_SETTINGS } from '../lib/settings-store.js'
import { apply as applyHost, Config as HostConfig, name as hostName, PROFILE_ENTRY_ID } from '../lib/index.js'
import { barkRemote } from '../lib/remote-contract.js'

test('host runtime imports are declared as production dependencies', () => {
  const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  for (const name of ['@deepseek-ai/schemastery', '@deepseek-ai/dsh-typert-protocol']) {
    assert.ok(manifest.dependencies?.[name], `${name} must be installed for consumers`)
    assert.equal(manifest.devDependencies?.[name], undefined)
  }
})

function liveConfig(overrides = {}) {
  const values = {
    ...DEFAULT_SETTINGS,
    barkUrl: 'https://api.day.app/testkey/',
    events: { ...DEFAULT_SETTINGS.events },
    ...overrides,
  }
  const live = {
    enabled: { get: () => values.enabled },
    barkUrl: { get: () => values.barkUrl },
    events: { get: () => values.events },
    includeAssistantText: { get: () => values.includeAssistantText },
    maxBodyChars: { get: () => values.maxBodyChars },
    group: { get: () => values.group },
    includeSubagents: { get: () => values.includeSubagents },
    sound: { get: () => values.sound },
    dshBaseUrl: { get: () => values.dshBaseUrl },
    minDurationSec: { get: () => values.minDurationSec },
    quietHoursEnabled: { get: () => values.quietHoursEnabled },
    quietHoursStart: { get: () => values.quietHoursStart },
    quietHoursEnd: { get: () => values.quietHoursEnd },
    quietHoursMode: { get: () => values.quietHoursMode },
  }
  return { values, live }
}

function settingsStub(overrides = {}) {
  return {
    configured: null,
    writes: [],
    describe: () => [{ ns: PROFILE_ENTRY_ID, revision: 7 }],
    configure(presentation) {
      this.configured = presentation
      return () => {}
    },
    async update(ns, patch, revision) {
      this.writes.push({ ns, patch, revision })
    },
    ...overrides,
  }
}

/** Boot the plugin the way the Loader composes it: sibling provider + plugin fiber. */
async function bootHost(live, settings) {
  const root = new Context()
  let listener
  const loggerLines = []
  root.logger.exporter({
    levels: { default: 1 },
    export: ({ type, name, args }) => loggerLines.push(type + ' ' + name + ': ' + args.map(String).join(' ')),
  })
  await root.plugin(async (ctxSettings) => {
    ctxSettings.provide('settings', settings)
  })
  const fiber = await root.plugin(async (ctxBark) => {
    // Capture the listener the plugin registers (ctx.on receives it verbatim).
    const originalOn = ctxBark.on
    const capturedOn = (event, fn) => {
      if (event === 'session/event') listener = fn
      return originalOn.call(ctxBark, event, fn)
    }
    Object.defineProperty(ctxBark, 'on', { value: capturedOn, configurable: true })
    applyHost(ctxBark, live)
  })
  await new Promise((resolve) => setTimeout(resolve, 60))
  return { root, fiber, listener, loggerLines, settings, remote: root.get('barkNotify') }
}

test('host apply mounts the barkNotify remote and suppresses the auto settings page', async () => {
  assert.equal(hostName, 'bark-notify')
  assert.equal(PROFILE_ENTRY_ID, 'bark-notify')
  assert.ok(HostConfig && typeof HostConfig.toJSON === 'function')

  const boot = await bootHost(liveConfig().live, settingsStub())
  assert.ok(boot.remote, 'barkNotify service provided')
  assert.equal(typeof boot.remote.get, 'function')
  assert.equal(typeof boot.remote.set, 'function')
  assert.equal(typeof boot.remote.test, 'function')
  assert.equal(typeof boot.listener, 'function')
  assert.deepEqual(boot.settings.configured, { auto: false })
  assert.equal(boot.loggerLines.filter((line) => /\berror\b/.test(line)).length, 0, JSON.stringify(boot.loggerLines))
})

test('barkNotify.get() answers the masked status and never echoes the URL', async () => {
  const boot = await bootHost(liveConfig().live, settingsStub())
  const got = await boot.remote.get()
  assert.equal(got.status.configured, true)
  assert.equal(got.status.masked.endsWith('tkey'), true)
  assert.equal('barkUrl' in got.settings, false)
  assert.equal(got.settings.events.completed, DEFAULT_SETTINGS.events.completed)
})

test('barkNotify.set() persists normalized patches with the entry revision and rejects bad ones', async () => {
  const boot = await bootHost(liveConfig().live, settingsStub())
  const okSet = await boot.remote.set({ enabled: false, events: { ...DEFAULT_SETTINGS.events, aborted: true } })
  assert.deepEqual(okSet, { saved: true })
  assert.equal(boot.settings.writes[0].ns, 'bark-notify')
  assert.equal(boot.settings.writes[0].revision, 7)
  assert.equal(boot.settings.writes[0].patch.enabled, false)

  const normalized = await boot.remote.set({ barkUrl: '  https://api.day.app/newkey// ' })
  assert.deepEqual(normalized, { saved: true })
  assert.equal(boot.settings.writes[1].patch.barkUrl, 'https://api.day.app/newkey')

  await assert.rejects(
    () => boot.remote.set({ nope: 1 }),
    (error) => error.code === 'gateway/bad-request' && error.message.includes('unknown field'),
  )
  await assert.rejects(() => boot.remote.set('x'), (error) => error.code === 'gateway/bad-request')
})

test('barkNotify.set() reads a redacted descriptor and requires its revision', async () => {
  const boot = await bootHost(liveConfig().live, settingsStub({
    describe(options) {
      assert.deepEqual(options, { redactSecrets: true })
      return []
    },
  }))
  await assert.rejects(() => boot.remote.set({ enabled: false }), /设置条目不可用/)
  assert.deepEqual(boot.settings.writes, [])
})

test('barkNotify.test() pushes from the configured endpoint', async () => {
  let captured = null
  globalThis.fetch = async (url, init) => {
    captured = { url, init }
    return new Response('{"code":200}', { status: 200 })
  }
  const boot = await bootHost(liveConfig().live, settingsStub())
  const sent = await boot.remote.test('Custom Group')
  assert.deepEqual(sent, { sent: true })
  assert.equal(captured.url, 'https://api.day.app/testkey')
  assert.equal(JSON.parse(captured.init.body).group, 'Custom Group')
})

test('Bark HTTP failures are safe in the test Remote and the Host log', async () => {
  globalThis.fetch = async (endpoint) => new Response(`Rejected ${endpoint}`, { status: 400 })
  const boot = await bootHost(liveConfig().live, settingsStub())
  const session = { id: 's1', header: {} }
  boot.listener(session, { type: 'turn/end', seq: 9, data: { turn: 1, reason: { kind: 'completed' } } })
  await assert.rejects(() => boot.remote.test(), (error) =>
    error.isDSHRemoteError === true && error.code === 'gateway/internal' && error.message === 'Bark HTTP 400',
  )
  assert.ok(boot.loggerLines.some((line) => line.includes('Bark HTTP 400')))
  assert.ok(boot.loggerLines.every((line) => !line.includes('testkey')))
})

test('unloading the Host fiber cancels in-flight event and test pushes', async () => {
  const signals = []
  globalThis.fetch = async (_endpoint, { signal }) => new Promise((_resolve, reject) => {
    signals.push(signal)
    signal.addEventListener('abort', () => reject(signal.reason), { once: true })
  })
  const boot = await bootHost(liveConfig().live, settingsStub())
  const session = { id: 's1', header: {} }
  boot.listener(session, { type: 'turn/end', seq: 9, data: { turn: 1, reason: { kind: 'completed' } } })
  const testPush = assert.rejects(() => boot.remote.test(), (error) => error.code === 'gateway/cancelled')
  assert.equal(signals.length, 2)
  await boot.fiber.dispose()
  await testPush
  assert.ok(signals.every((signal) => signal.aborted))
  assert.ok(boot.loggerLines.every((line) => !line.includes('推送失败')))
})

test('session/event listener pushes with the workspace title, level, and cached assistant text', async () => {
  let captured = null
  globalThis.fetch = async (url, init) => {
    captured = { url, init }
    return new Response('{"code":200}', { status: 200 })
  }
  const boot = await bootHost(liveConfig().live, settingsStub())
  const session = { id: 's1', header: { cwd: '/work/my-project' } }
  boot.listener(session, {
    type: 'assistant/message',
    seq: 1,
    time: Date.now(),
    data: { turn: 1, step: 1, message: { content: [{ type: 'text', text: 'done and dusted' }] } },
  })
  boot.listener(session, { type: 'turn/end', seq: 9, time: Date.now(), data: { turn: 1, reason: { kind: 'completed' } } })
  await new Promise((resolve) => setTimeout(resolve, 20))

  assert.ok(captured, 'a bark push should have been sent')
  const body = JSON.parse(captured.init.body)
  assert.equal(body.title, 'my-project')
  assert.equal(body.level, 'active')
  assert.ok(body.body.includes('✅ 任务完成'))
  assert.ok(body.body.includes('done and dusted'))
})

test('shipped client bundle mounts the remote and registers the settings section', async () => {
  const bundlePath = fileURLToPath(new URL('../lib/client.js', import.meta.url))
  const code = readFileSync(bundlePath, 'utf8')
  let registration
  const fakeWindow = { __ModuleLoader__: { load: (value) => { registration = value } } }
  // eslint-disable-next-line no-new-func
  new Function('window', code)(fakeWindow)
  assert.equal(registration.id, 'dsh-notify-bark')

  const require = (specifier) => {
    if (specifier === '@deepseek-ai/dsh-client-store') {
      return {
        createSnapshotStore(init) {
          let state = structuredClone(init)
          const listeners = new Set()
          return {
            getSnapshot: () => state,
            subscribe(listener) {
              listeners.add(listener)
              return () => listeners.delete(listener)
            },
            update(mutator) {
              const draft = structuredClone(state)
              mutator(draft)
              state = draft
              for (const l of [...listeners]) l()
            },
            set(next) {
              state = next
              for (const l of [...listeners]) l()
            },
          }
        },
      }
    }
    if (specifier === 'react') return { useState: (value) => [value, () => {}] }
    if (specifier === 'react/jsx-runtime') return { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) }
    throw new Error('unexpected client require: ' + specifier)
  }
  const exports = registration.factory(require)
  assert.equal(typeof exports.apply, 'function')
  assert.deepEqual([...exports.inject], ['slots', 'locale', 'remote'])

  const registered = []
  const mounted = []
  const dictionaries = []
  const calls = []
  let injectedServices = []
  const namespace = {
    async get() {
      calls.push('get')
      return { ok: true, value: { settings: { enabled: true, events: {}, includeAssistantText: true, maxBodyChars: 300, group: 'G' }, status: { configured: false, masked: '' } } }
    },
    async set(patch) {
      calls.push('set:' + JSON.stringify(patch))
      return { ok: true, value: { saved: true } }
    },
    async test(group) {
      calls.push('test:' + group)
      return { ok: true, value: { sent: true } }
    },
  }
  const remote = {
    async $mount(contribution) {
      mounted.push(contribution)
      return () => Promise.resolve()
    },
  }
  const scope = {
    get: (service) => (service === 'remote' ? remote : service === 'remote:barkNotify' ? namespace : undefined),
    locale: { bind: () => (key) => key },
    slots: {
      inject(_key, callback) {
        callback()
      },
      register(options, component) {
        registered.push({ options, component })
      },
    },
    effect(callback) {
      callback()
    },
  }
  const ctx = {
    remote,
    effect(callback) {
      callback()
    },
    inject(services, callback) {
      injectedServices = services
      callback(scope)
    },
    locale: {
      register(ns, dicts) {
        dictionaries.push({ ns, dicts })
      },
    },
  }
  exports.apply(ctx)

  await new Promise((resolve) => setTimeout(resolve, 20))
  assert.ok(injectedServices.includes('remote:barkNotify'), 'client inject must use the DSH 0.4 associated service key')
  assert.equal(injectedServices.includes('remote.barkNotify'), false, 'legacy dotted associated key must not be used')
  assert.equal(mounted.length, 1)
  assert.equal(mounted[0].package, barkRemote.package)
  assert.deepEqual(mounted[0].descriptors.map((d) => d.method), ['get', 'set', 'test'])
  assert.equal(dictionaries.length, 1)
  assert.equal(dictionaries[0].ns, 'bark-notify')
  assert.ok(dictionaries[0].dicts.zh && dictionaries[0].dicts.en)

  assert.equal(registered.length, 2)
  const sectionReg = registered.find((entry) => entry.options.name === 'settings.section')
  const iconReg = registered.find((entry) => entry.options.name === 'settings.section.icon')
  assert.ok(sectionReg, 'settings.section registered')
  assert.ok(iconReg, 'settings.section.icon registered')
  assert.equal(sectionReg.options.id, 'bark-notify')
  assert.equal(iconReg.options.id, 'bark-notify')
  assert.equal(typeof sectionReg.component, 'function')
  assert.equal(typeof iconReg.component, 'function')
  const iconTree = iconReg.component({ size: 16, active: true })
  assert.equal(iconTree.type, 'svg')
  assert.equal(iconTree.props.width, 16)

  const injected = sectionReg.options.inject()
  assert.equal(typeof injected.t, 'function')
  assert.equal(typeof injected.controller.save, 'function')
  const snapshot = injected.hooks.snapshot.getSnapshot()
  assert.ok(snapshot.status === 'loading' || snapshot.status === 'ready')
  assert.ok(calls.includes('get'))
})

test('barkNotify.set({ clearBarkUrl: true }) clears stored endpoint and test() updates lastDelivery', async () => {
  const cfg = liveConfig()
  const stub = settingsStub({
    async update(ns, patch, revision) {
      this.writes.push({ ns, patch, revision })
      if (typeof patch.barkUrl === 'string') cfg.values.barkUrl = patch.barkUrl
    },
  })
  const boot = await bootHost(cfg.live, stub)

  globalThis.fetch = async () => new Response('{"code":200}', { status: 200 })
  await boot.remote.test('MyGroup')
  let got = await boot.remote.get()
  assert.equal(got.status.configured, true)
  assert.equal(got.status.lastDelivery?.ok, true)
  assert.equal(got.status.lastDelivery?.event, 'test')

  await boot.remote.set({ clearBarkUrl: true })
  assert.equal(stub.writes.at(-1).patch.barkUrl, '')
  got = await boot.remote.get()
  assert.equal(got.status.configured, false)
  assert.equal(got.status.masked, '')
})

test('session/event listener filters subagents, enforces minDurationSec, and attaches sound & session url', async () => {
  const pushed = []
  globalThis.fetch = async (_url, init) => {
    pushed.push(JSON.parse(init.body))
    return new Response('{"code":200}', { status: 200 })
  }
  const cfg = liveConfig({
    includeSubagents: false,
    sound: 'bell',
    dshBaseUrl: 'https://dsh.example.com/',
    minDurationSec: 60,
  })
  const boot = await bootHost(cfg.live, settingsStub())

  // 1) Subagent session is ignored when includeSubagents is false.
  boot.listener(
    { id: 'sub-1', header: { cwd: '/tmp/proj', origin: 'subagent' } },
    { seq: 1, type: 'turn/end', data: { turn: 1, reason: { kind: 'completed' } } },
  )
  // 2) Short completed turn (< 60s) is ignored.
  boot.listener(
    { id: 'main-1', header: { cwd: '/tmp/proj' } },
    { seq: 1, type: 'turn/start', data: { turn: 1 } },
  )
  boot.listener(
    { id: 'main-1', header: { cwd: '/tmp/proj' } },
    { seq: 2, type: 'turn/end', data: { turn: 1, reason: { kind: 'completed' } } },
  )
  // 3) Error turn is NEVER suppressed by minDurationSec, and carries sound + session url.
  boot.listener(
    { id: 'main-2', header: { cwd: '/tmp/proj' } },
    { seq: 1, type: 'turn/start', data: { turn: 1 } },
  )
  boot.listener(
    { id: 'main-2', header: { cwd: '/tmp/proj' } },
    { seq: 2, type: 'turn/end', data: { turn: 1, reason: { kind: 'error', error: { message: 'boom' } } } },
  )
  // 4) Subagent pushes once includeSubagents is enabled.
  cfg.values.includeSubagents = true
  cfg.values.minDurationSec = 0
  boot.listener(
    { id: 'sub-2', header: { cwd: '/tmp/proj', origin: 'subagent' } },
    { seq: 1, type: 'turn/end', data: { turn: 1, reason: { kind: 'completed' } } },
  )

  await new Promise((resolve) => setTimeout(resolve, 40))
  assert.equal(pushed.length, 2)
  assert.equal(pushed[0].sound, 'bell')
  assert.equal(pushed[0].url, 'https://dsh.example.com/?session=main-2')
  assert.ok(pushed[0].body.includes('boom'))
  assert.equal(pushed[1].url, 'https://dsh.example.com/?session=sub-2')
})
