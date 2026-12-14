/**
 * dsh-notify-bark settings section component (React).
 *
 * Bundled into `lib/client.js` via `scripts/sync-client.mjs`. Renders:
 *   1. master switch;
 *   2. write-only endpoint field with masked status, clear action, test-push
 *      button, and last-delivery health line;
 *   3. the nine event checkboxes;
 *   4. filtering & quiet-hours controls (subagents, min duration, DND window);
 *   5. content & action options (assistant text, max length, group, sound, DSH URL).
 * @module dsh-notify-bark/client/BarkSettings
 */

import { useEffect, useRef, useState, type ReactElement } from 'react'
import type { SnapshotSelectorHook } from '@deepseek-ai/dsh-client-store'
import {
  MAX_BODY_CHARS,
  MAX_DURATION_SEC,
  MIN_BODY_CHARS,
  MIN_DURATION_SEC,
  type QuietHoursMode,
} from '../constants.ts'
import { EVENT_KEYS, type BarkSectionController, type BarkSectionSnapshot } from './index.ts'
import * as styles from './BarkSettings.module.css'

const FULLWIDTH_DIGITS = /[\uFF10-\uFF19]/g

function parseClampedIntDraft(raw: string, min: number, max: number): number | null {
  const normalized = raw.replace(FULLWIDTH_DIGITS, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)).trim()
  if (normalized.length === 0) return null
  const parsed = Number(normalized)
  if (!Number.isFinite(parsed)) return null
  return Math.min(max, Math.max(min, Math.round(parsed)))
}

/**
 * Parse a user-entered draft string for `maxBodyChars`.
 *
 * Returns `null` when the draft is empty or not a finite number (so the input
 * reverts to the currently saved value instead of overwriting it), and
 * otherwise returns an integer clamped to `[MIN_BODY_CHARS, MAX_BODY_CHARS]`.
 */
export function parseBodyCharsDraft(raw: string): number | null {
  return parseClampedIntDraft(raw, MIN_BODY_CHARS, MAX_BODY_CHARS)
}

/**
 * Parse a user-entered draft string for `minDurationSec`.
 * Clamps to `[MIN_DURATION_SEC, MAX_DURATION_SEC]`.
 */
export function parseDurationDraft(raw: string): number | null {
  return parseClampedIntDraft(raw, MIN_DURATION_SEC, MAX_DURATION_SEC)
}

function formatDeliveryTime(timestamp: number): string {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return ''
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  const ss = String(date.getSeconds()).padStart(2, '0')
  return `${hh}:${mm}:${ss}`
}

/** Props composed by the settings.section slot registration. */
export interface BarkSettingsSectionProps {
  /** Locale function bound to this section's namespace. */
  t(key: string, params?: Record<string, string>): string
  /** Host RPC controller for the bark namespace. */
  controller: BarkSectionController
  /** Selector hook over the controller's snapshot store. */
  useSnapshot: SnapshotSelectorHook<BarkSectionSnapshot>
}

type SaveArea = 'url' | 'filter' | 'content'

/** Render the Bark notifications settings section. */
export function BarkSettingsSection(props: BarkSettingsSectionProps): ReactElement | null {
  const { t, controller, useSnapshot } = props
  const snap = useSnapshot((snapshot) => snapshot)
  const [urlDraft, setUrlDraft] = useState('')
  const [groupDraft, setGroupDraft] = useState<string | null>(null)
  const [bodyCharsDraft, setBodyCharsDraft] = useState<string | null>(null)
  const [minDurationDraft, setMinDurationDraft] = useState<string | null>(null)
  const [soundDraft, setSoundDraft] = useState<string | null>(null)
  const [dshBaseUrlDraft, setDshBaseUrlDraft] = useState<string | null>(null)
  const [lastSaveArea, setLastSaveArea] = useState<SaveArea>('url')
  const skipBodyBlurRef = useRef(false)
  const skipGroupBlurRef = useRef(false)
  const skipDurationBlurRef = useRef(false)
  const skipSoundBlurRef = useRef(false)
  const skipBaseUrlBlurRef = useRef(false)

  useEffect(() => {
    void controller.load()
  }, [controller])

  if (snap.status === 'loading') {
    return <p className={styles.hint}>{t('loading')}</p>
  }
  if (snap.status === 'error') {
    return (
      <p className={styles.statusError} role="alert">
        {t('loadError', { error: snap.saveError ?? '?' })}
      </p>
    )
  }

  const settings = snap.settings!
  const urlPlaceholder = snap.urlConfigured ? t('urlConfigured', { masked: snap.urlMasked }) : t('urlUnconfigured')

  const toggleEvent = (key: keyof typeof settings.events): void => {
    const next = { ...settings.events, [key]: !settings.events[key] }
    setLastSaveArea('url')
    void controller.save({ events: next })
  }

  const saveUrl = (): void => {
    const value = urlDraft.trim()
    if (value.length === 0) return
    setUrlDraft('')
    setLastSaveArea('url')
    void controller.save({ barkUrl: value })
  }

  const clearUrl = (): void => {
    setUrlDraft('')
    setLastSaveArea('url')
    void controller.save({ clearBarkUrl: true })
  }

  const commitGroup = (draft: string | null): void => {
    if (draft === null) return
    const value = draft.trim()
    setGroupDraft(null)
    const current = controller.store.getSnapshot().settings?.group ?? settings.group
    if (value === current) return
    setLastSaveArea('content')
    void controller.save({ group: value })
  }

  const saveGroup = (): void => {
    if (skipGroupBlurRef.current) {
      skipGroupBlurRef.current = false
      return
    }
    commitGroup(groupDraft)
  }

  const commitBodyChars = (draft: string | null): void => {
    if (draft === null) return
    const parsed = parseBodyCharsDraft(draft)
    setBodyCharsDraft(null)
    const current = controller.store.getSnapshot().settings?.maxBodyChars ?? settings.maxBodyChars
    if (parsed === null || parsed === current) return
    setLastSaveArea('content')
    void controller.save({ maxBodyChars: parsed })
  }

  const saveBodyChars = (): void => {
    if (skipBodyBlurRef.current) {
      skipBodyBlurRef.current = false
      return
    }
    commitBodyChars(bodyCharsDraft)
  }

  const commitMinDuration = (draft: string | null): void => {
    if (draft === null) return
    const parsed = parseDurationDraft(draft)
    setMinDurationDraft(null)
    const current = controller.store.getSnapshot().settings?.minDurationSec ?? settings.minDurationSec
    if (parsed === null || parsed === current) return
    setLastSaveArea('filter')
    void controller.save({ minDurationSec: parsed })
  }

  const saveMinDuration = (): void => {
    if (skipDurationBlurRef.current) {
      skipDurationBlurRef.current = false
      return
    }
    commitMinDuration(minDurationDraft)
  }

  const commitSound = (draft: string | null): void => {
    if (draft === null) return
    const value = draft.trim()
    setSoundDraft(null)
    const current = controller.store.getSnapshot().settings?.sound ?? settings.sound
    if (value === current) return
    setLastSaveArea('content')
    void controller.save({ sound: value })
  }

  const saveSound = (): void => {
    if (skipSoundBlurRef.current) {
      skipSoundBlurRef.current = false
      return
    }
    commitSound(soundDraft)
  }

  const commitDshBaseUrl = (draft: string | null): void => {
    if (draft === null) return
    const value = draft.trim()
    setDshBaseUrlDraft(null)
    const current = controller.store.getSnapshot().settings?.dshBaseUrl ?? settings.dshBaseUrl
    if (value === current) return
    setLastSaveArea('content')
    void controller.save({ dshBaseUrl: value })
  }

  const saveDshBaseUrl = (): void => {
    if (skipBaseUrlBlurRef.current) {
      skipBaseUrlBlurRef.current = false
      return
    }
    commitDshBaseUrl(dshBaseUrlDraft)
  }

  const onTest = (): void => {
    const group = groupDraft !== null && groupDraft.trim().length > 0 ? groupDraft.trim() : settings.group
    void controller.test(group)
  }

  const delivery = snap.lastDelivery

  return (
    <div className={styles.section}>
      <p className={styles.intro}>{t('intro')}</p>

      <div className={styles.group}>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={settings.enabled}
            onChange={(event) => {
              const next = event.target.checked
              setLastSaveArea('url')
              void controller.save({ enabled: next })
            }}
          />
          <span className={styles.checkLabel}>{t('master')}</span>
        </label>
        <p className={styles.hint}>{t('masterHint')}</p>
      </div>

      <div className={styles.group}>
        <p className={styles.groupTitle}>{t('urlLabel')}</p>
        <div className={styles.rowWide}>
          <input
            className={styles.input}
            type="text"
            aria-label={t('urlLabel')}
            placeholder={urlPlaceholder}
            value={urlDraft}
            onChange={(event) => setUrlDraft(event.target.value)}
            onBlur={saveUrl}
            onKeyDown={(event) => {
              if (event.key === 'Enter') saveUrl()
            }}
          />
          <button type="button" className={styles.button} disabled={urlDraft.trim().length === 0 || snap.saving} onClick={saveUrl}>
            {t('urlSave')}
          </button>
          {snap.urlConfigured ? (
            <button
              type="button"
              className={`${styles.button} ${styles.buttonDanger}`}
              disabled={snap.saving}
              onClick={clearUrl}
            >
              {t('urlClear')}
            </button>
          ) : null}
          <button type="button" className={styles.button} disabled={snap.testing || snap.saving} onClick={onTest}>
            {snap.testing ? t('testing') : t('test')}
          </button>
        </div>
        <p className={styles.hint}>{t('urlHint')}</p>
        {snap.testResult !== null ? (
          <p className={snap.testResult.ok ? styles.statusOk : styles.statusError} role="status">
            {snap.testResult.ok ? t('testSent') : snap.testResult.message}
          </p>
        ) : null}
        {delivery !== null ? (
          <p className={delivery.ok ? styles.hint : styles.statusError}>
            {delivery.ok
              ? t('lastDeliveryOk', { event: t(`event.${delivery.event}`), time: formatDeliveryTime(delivery.at) })
              : t('lastDeliveryFail', {
                  event: t(`event.${delivery.event}`),
                  time: formatDeliveryTime(delivery.at),
                  error: delivery.error ?? '?',
                })}
          </p>
        ) : null}
        {snap.saveError !== null && lastSaveArea === 'url' ? (
          <p className={styles.statusError} role="alert">
            {t('saveFailed', { error: snap.saveError })}
          </p>
        ) : null}
      </div>

      <div className={styles.group}>
        <p className={styles.groupTitle}>{t('eventsTitle')}</p>
        {EVENT_KEYS.map((key) => (
          <label key={key} className={styles.check}>
            <input type="checkbox" checked={settings.events[key as keyof typeof settings.events]} onChange={() => toggleEvent(key as keyof typeof settings.events)} />
            <span className={styles.checkLabel}>{t(`event.${key}`)}</span>
          </label>
        ))}
      </div>

      <div className={styles.group}>
        <p className={styles.groupTitle}>{t('filterTitle')}</p>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={settings.includeSubagents}
            onChange={(event) => {
              const next = event.target.checked
              setLastSaveArea('filter')
              void controller.save({ includeSubagents: next })
            }}
          />
          <span className={styles.checkLabel}>{t('includeSubagents')}</span>
        </label>
        <p className={styles.hint}>{t('includeSubagentsHint')}</p>
        <div className={styles.row}>
          <span className={styles.label}>{t('minDurationSec')}</span>
          <input
            className={`${styles.input} ${styles.num}`}
            type="text"
            inputMode="numeric"
            aria-label={t('minDurationSec')}
            placeholder={String(settings.minDurationSec)}
            value={minDurationDraft ?? String(settings.minDurationSec)}
            onChange={(event) => {
              skipDurationBlurRef.current = false
              setMinDurationDraft(event.target.value)
            }}
            onBlur={saveMinDuration}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                commitMinDuration(minDurationDraft)
              } else if (event.key === 'Escape') {
                skipDurationBlurRef.current = true
                setMinDurationDraft(null)
                event.currentTarget.blur()
              }
            }}
          />
        </div>
        <p className={styles.hint}>{t('minDurationHint')}</p>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={settings.quietHoursEnabled}
            onChange={(event) => {
              const next = event.target.checked
              setLastSaveArea('filter')
              void controller.save({ quietHoursEnabled: next })
            }}
          />
          <span className={styles.checkLabel}>{t('quietHours')}</span>
        </label>
        {settings.quietHoursEnabled ? (
          <div className={styles.rowWide}>
            <span className={styles.label}>{t('quietHoursStart')}</span>
            <input
              className={`${styles.input} ${styles.timeInput}`}
              type="time"
              aria-label={t('quietHoursStart')}
              value={settings.quietHoursStart}
              onChange={(event) => {
                const value = event.target.value
                if (value.length === 0) return
                setLastSaveArea('filter')
                void controller.save({ quietHoursStart: value })
              }}
            />
            <span className={styles.label}>{t('quietHoursEnd')}</span>
            <input
              className={`${styles.input} ${styles.timeInput}`}
              type="time"
              aria-label={t('quietHoursEnd')}
              value={settings.quietHoursEnd}
              onChange={(event) => {
                const value = event.target.value
                if (value.length === 0) return
                setLastSaveArea('filter')
                void controller.save({ quietHoursEnd: value })
              }}
            />
            <span className={styles.label}>{t('quietHoursMode')}</span>
            <select
              className={styles.select}
              aria-label={t('quietHoursMode')}
              value={settings.quietHoursMode}
              onChange={(event) => {
                const value = event.target.value as QuietHoursMode
                setLastSaveArea('filter')
                void controller.save({ quietHoursMode: value })
              }}
            >
              <option value="passive">{t('quietHoursModePassive')}</option>
              <option value="mute">{t('quietHoursModeMute')}</option>
            </select>
          </div>
        ) : null}
        <p className={styles.hint}>{t('quietHoursHint')}</p>
        {snap.saveError !== null && lastSaveArea === 'filter' ? (
          <p className={styles.statusError} role="alert">
            {t('saveFailed', { error: snap.saveError })}
          </p>
        ) : null}
      </div>

      <div className={styles.group}>
        <p className={styles.groupTitle}>{t('contentTitle')}</p>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={settings.includeAssistantText}
            onChange={(event) => {
              const next = event.target.checked
              setLastSaveArea('content')
              void controller.save({ includeAssistantText: next })
            }}
          />
          <span className={styles.checkLabel}>{t('includeAssistant')}</span>
        </label>
        <p className={styles.hint}>{t('includeAssistantHint')}</p>
        <div className={styles.row}>
          <span className={styles.label}>{t('maxBodyChars')}</span>
          <input
            className={`${styles.input} ${styles.num}`}
            type="text"
            inputMode="numeric"
            aria-label={t('maxBodyChars')}
            placeholder={String(settings.maxBodyChars)}
            value={bodyCharsDraft ?? String(settings.maxBodyChars)}
            onChange={(event) => {
              skipBodyBlurRef.current = false
              setBodyCharsDraft(event.target.value)
            }}
            onBlur={saveBodyChars}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                commitBodyChars(bodyCharsDraft)
              } else if (event.key === 'Escape') {
                skipBodyBlurRef.current = true
                setBodyCharsDraft(null)
                event.currentTarget.blur()
              }
            }}
          />
        </div>
        <div className={styles.row}>
          <span className={styles.label}>{t('groupLabel')}</span>
          <input
            className={styles.input}
            type="text"
            aria-label={t('groupLabel')}
            placeholder={settings.group}
            value={groupDraft ?? settings.group}
            onChange={(event) => {
              skipGroupBlurRef.current = false
              setGroupDraft(event.target.value)
            }}
            onBlur={saveGroup}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                commitGroup(groupDraft)
              } else if (event.key === 'Escape') {
                skipGroupBlurRef.current = true
                setGroupDraft(null)
                event.currentTarget.blur()
              }
            }}
          />
        </div>
        <p className={styles.hint}>{t('groupHint')}</p>
        <div className={styles.row}>
          <span className={styles.label}>{t('soundLabel')}</span>
          <input
            className={styles.input}
            type="text"
            aria-label={t('soundLabel')}
            placeholder={t('soundPlaceholder')}
            value={soundDraft ?? settings.sound}
            onChange={(event) => {
              skipSoundBlurRef.current = false
              setSoundDraft(event.target.value)
            }}
            onBlur={saveSound}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                commitSound(soundDraft)
              } else if (event.key === 'Escape') {
                skipSoundBlurRef.current = true
                setSoundDraft(null)
                event.currentTarget.blur()
              }
            }}
          />
        </div>
        <div className={styles.row}>
          <span className={styles.label}>{t('dshBaseUrlLabel')}</span>
          <input
            className={styles.input}
            type="text"
            aria-label={t('dshBaseUrlLabel')}
            placeholder={t('dshBaseUrlPlaceholder')}
            value={dshBaseUrlDraft ?? settings.dshBaseUrl}
            onChange={(event) => {
              skipBaseUrlBlurRef.current = false
              setDshBaseUrlDraft(event.target.value)
            }}
            onBlur={saveDshBaseUrl}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                commitDshBaseUrl(dshBaseUrlDraft)
              } else if (event.key === 'Escape') {
                skipBaseUrlBlurRef.current = true
                setDshBaseUrlDraft(null)
                event.currentTarget.blur()
              }
            }}
          />
        </div>
        <p className={styles.hint}>{t('dshBaseUrlHint')}</p>
        {snap.saveError !== null && lastSaveArea === 'content' ? (
          <p className={styles.statusError} role="alert">
            {t('saveFailed', { error: snap.saveError })}
          </p>
        ) : null}
      </div>

      <a className={styles.repositoryLink} href="https://github.com/Finb/Bark" target="_blank" rel="noopener noreferrer">
        {t('repository')}
      </a>
    </div>
  )
}
