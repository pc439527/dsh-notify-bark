# dsh-notify-bark

[![awesome · DSH plugin](https://awesome-dsh-plugin.com/badge.svg)](https://awesome-dsh-plugin.com)

> **License:** MIT · **Requires:** Node ^24.22.3 || >=26.13.1 · **DSH:** 0.4.0-alpha.1 (`^0.4.0-alpha.1`) · **Platform:** DSH Host + Web settings page

**[English](README.md) · [简体中文](README.zh-CN.md)**

A [Bark](https://github.com/Finb/Bark) push-notification plugin for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH): the **DSH Host** listens for events such as turn completion, waiting for your answer, and waiting for approval, and pushes notifications to your iPhone through a Bark Server. Notifications are sent entirely from the Host, so closing or refreshing the browser does not affect delivery. The machine running the Host must remain awake, with DSH running and network access available.

- **Host half** (`src/index.ts` + `lib/*.js`): session/event listener + Bark HTTP sending + the plugin entry's own `Config` schema (volatile fields persisted and hot-applied through DSH's `ctx.settings` document) + the `barkNotify` Typert Remote served on the shared `/api` channel.
- **Browser half** (`src/client/` + auto-built `lib/client.js`): registers both `settings.section` and `settings.section.icon` slots; the form calls the mounted `barkNotify` Remote namespace. **The Bark URL never crosses the wire to the browser** — only a masked status is shown (configured: `••••••••3F82`), with an explicit **Clear** button to remove the stored secret.

<p align="center">
  <img width="900" alt="Settings page" src="docs/images/settings-page.png" />
</p>

<p align="center">
  <img width="480" alt="dsh-notify-bark" src="docs/images/plugin-card.jpg" />
</p>

<p align="center">
  <img width="300" alt="Bark notification" src="docs/images/bark-notification.jpg" />
</p>

## Notification events (9 switches)

| Event | Trigger | Default | Bark level |
| --- | --- | :-: | --- |
| ✅ Task completed | `turn/end` reason `completed` | On | `active` |
| ❌ Execution failed | `turn/end` reason `error` | On | `timeSensitive` |
| 🚫 Execution blocked | `turn/end` reason `blocked` | On | `timeSensitive` |
| ⏹ Aborted | `turn/end` reason `aborted` | Off | `passive` |
| ⚠️ Token limit reached | `turn/end` reason `max-tokens` | On | `timeSensitive` |
| ⏸ Interrupted | `turn/end` reason `interrupted` | On | `timeSensitive` |
| ❓ Awaiting your answer | `tool/call` `ask_user_question` | On | `timeSensitive` |
| 🔐 Awaiting your approval | `approval/asked` | On | `timeSensitive` |
| 📋 Plan awaiting confirmation | `tool/call` `exit_plan_mode` | Off | `timeSensitive` |

The notification title is fixed to the workspace name (last path segment of `session.header.cwd`); the status is placed on the first line of the body.

### Additional features (v0.3.0)

- **Subagent filtering:** DSH 0.3 subagent sessions (`origin: 'subagent'`) stay silent by default to avoid notification spam; toggle **Include subagent notifications** if you want them.
- **Min turn duration:** Skip `completed` / `aborted` pushes shorter than `N` seconds (`0` disables the threshold). Errors, approvals, questions, and plan reviews always notify.
- **Quiet hours (DND):** Host-local time window supporting overnight ranges (e.g. `23:00 → 08:00`), with either **Passive** mode (silent push without sound) or **Mute** mode (skip pushing).
- **Bark sound & click-to-open DSH URL:** Optionally configure a Bark sound name (e.g. `minuet`, `bell`, `calypso`) and a DSH Web base URL so tapping a push opens the corresponding session.
- **Transient retry & delivery status:** Automatic exponential-backoff retries on network/timeout/5xx errors (never retrying 4xx), plus an in-memory last-delivery status indicator on the settings page.
- **Structured abort reasons:** DSH 0.3 `aborted` notifications include the cancel cause (`user`, `parent`, `hook`, or `disposed`).

## Installation

Install directly from GitHub (the repo ships compiled output — clone and use, no build step required):

    dsh plugin --profile web add https://github.com/pc439527/dsh-notify-bark.git

Or from a local path:

    dsh plugin --profile web add /path/to/dsh-notify-bark

`dsh plugin add` runs `pnpm add` (writing dependencies + `dsh.profile.bundles`), and the plugin's own `cordis.patch.yml` inserts the `bark-notify` line. **A running dsh web watches the profile's `cordis.patch.yml` through Cordis HMR** — appending the same insert line at the user layer hot-loads the plugin without restarting the service:

    # $DSH_HOME/profiles/web/cordis.patch.yml
    - insert:
        - id: bark-notify
          name: 'dsh-notify-bark'

Refresh the browser settings page (gear → Bark notifications) to see the configuration form.

### Configure notifications

1. Install [Bark](https://github.com/Finb/Bark) on your iPhone and copy its base push endpoint (for example, `https://api.day.app/your-key`).
2. Open **Settings → Bark notifications**, enable notifications, paste the endpoint, and save it. The saved endpoint is shown only as a masked status.
3. Click **Send test push** to check delivery, then choose which events to receive and adjust the notification content and group.

The page uses the settings panel's title once. A **Bark source on GitHub ↗** link below all configuration options opens the [Bark open-source repository](https://github.com/Finb/Bark) in a new tab.

### Module not found after installation

The previous manifest incorrectly listed the Host runtime packages `@deepseek-ai/schemastery` and `@deepseek-ai/dsh-typert-protocol` under `devDependencies`. This could let local development succeed while the installed plugin failed during Host imports. Both are now declared in `dependencies` so the package manager installs them with the plugin; removing the schema or rewriting RPC is unnecessary for this dependency issue.

Users with an older Git revision installed must update or reinstall a revision containing the fix; refreshing the page alone does not install missing dependencies. If loading still fails, retain the full error log and distinguish `ERR_MODULE_NOT_FOUND` (module resolution) from unavailable RPC methods or services (Host API compatibility).

## Security & privacy

- **No built-in keys:** `barkUrl` defaults to empty; each deployer fills in their own Bark URL on the settings page (`https://api.day.app/your-key`). This repository contains no real credentials (tests use only a fake `testkey`).
- **Credentials never reach the browser:** `barkUrl` is declared `role('secret')` in the schema; the Remote get answers only a masked status (configured: `••••••••3F82`) and logs only `configured: true/false`.
- **Config is stored on the Host only:** written to the profile's DSH settings document on the Host and never uploaded to any third party; notifications are sent only to the Bark URL you configured.
- **Paste-friendly endpoint field:** you can paste Bark's documented `curl` example (e.g. `curl -X GET 'https://api.day.app/KEY/title/body?...'`) — the plugin extracts the embedded URL and reduces it back to the base endpoint; non-URL text is rejected with an actionable error instead of an opaque parse failure.

## Development

    pnpm install              # typescript / @types/node + the DSH 0.4 peer types (lockfile: pnpm-lock.yaml)
    pnpm run typecheck        # Host half against the installed DSH 0.4 packages
    pnpm run typecheck:client # browser-half source against the DSH 0.4 client packages
    pnpm run build            # tsc compiles the Host half to lib/ and esbuild bundles src/client/ into lib/client.js
    pnpm test                 # node:test unit + smoke tests (send / mapping / defaults / dedup / masking / remote contract / client bundle)

## Structure

    dsh-notify-bark/
    ├── package.json          # dsh.client declaration + bundle patch declaration + repo metadata
    ├── pnpm-lock.yaml        # pnpm lockfile
    ├── cordis.patch.yml      # plugin line insertion
    ├── LICENSE               # MIT
    ├── src/
    │   ├── index.ts          # Host entry: Config schema + event listener + Remote service
    │   ├── bark-service.ts   # Bark HTTP sending (timeout / error classification)
    │   ├── event-listener.ts # session/event → notification intent (dedup / title / content)
    │   ├── settings-store.ts # settings model / schema / defaults / masking
    │   ├── remote-contract.ts # shared Remote contract: payloads, validation, descriptors
    │   ├── bark-remote.ts    # barkNotify Remote service (get masked / set / test)
    │   └── client/           # browser-half source (lib/client.js is its bundle mirror)
    ├── lib/                  # deployment artifacts (tsc-compiled Host + hand-maintained module-loader bundle)
    └── tests/                # node:test unit tests

## Design notes

- **Notifications go through the Host:** `ctx.on('session/event')` listens directly (the same path dsh-im-bridge uses); the browser is only a configuration panel.
- **Config is stored on the Host:** on DSH 0.2 a plugin entry *is* its settings namespace, so the plugin exports a `Config` schema whose fields are `volatile()` (stable live references, no remount) and writes go through `ctx.settings`. The plugin suppresses the auto-generated page (`configure({ auto: false })`) and owns its `settings.section`; the `barkNotify` Remote keeps reads masked and set write-only.
- **Settings writes are revision-fenced:** the set method reads the entry's revision from `ctx.settings.describe()` and passes it to `ctx.settings.update()`, so a stale editor cannot silently overwrite a concurrent change.
- **Credentials never reach the browser:** `barkUrl` is `role('secret')` and the Remote returns only masked status (`configured: ••••••••3F82`); logs output only `configured: true/false`.
- **Event dedup:** `sessionId` + `event.seq` key with a bounded ledger, so reconnects or replays never push duplicates.
- **No RPC channels were harmed:** the `barkNotify` methods ride the standard Typert `/api` gateway (SRC discovery from the live service), not a custom `connection.rpc.handle` channel — the one surface that cannot work cross-plugin on DSH 0.2.

## References & acknowledgments

- Architecture patterns referenced (design only — no code copied):
  - **dsh-im-bridge** — the session/event listening path (internal DeepSeek plugin, not public);
  - **dsh-codex-auth** — the pattern of a settings page reading/writing Host config through a dedicated RPC (internal DeepSeek plugin, not public).
- Plugin platform: [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (MIT).
- Push service: [Bark](https://github.com/Finb/Bark) (open-source iOS push service) — this plugin only sends HTTP requests to the Bark URL you configured; it does not include or distribute Bark code.

## License

[MIT](LICENSE). Provided as-is, without any express or implied warranty; any loss arising from use of this plugin is borne by the user. Contributors agree to license their contributions under MIT.

---

[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
