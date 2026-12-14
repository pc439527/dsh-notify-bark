/**
 * Settings navigation icon for DSH 0.3's `settings.section.icon` slot.
 * Renders a crisp bell-with-signal-dot glyph matching `icon.svg`.
 * @module dsh-notify-bark/client/BarkIcon
 */

import type { ReactElement } from 'react'
import type { SettingsSectionIconOwnerProps } from '@deepseek-ai/dsh-client-ui-settings/client'

/** Render the Bark notifications navigation icon inside the settings sidebar. */
export function BarkSectionIcon(props: SettingsSectionIconOwnerProps): ReactElement {
  const { size, active } = props
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2 : 1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3a6 6 0 0 0-6 6v3.5L4 15v1h16v-1l-2-2.5V9a6 6 0 0 0-6-6Z" />
      <path d="M9.5 18a2.5 2.5 0 0 0 5 0" />
      <circle cx="18" cy="6" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  )
}
