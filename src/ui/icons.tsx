// Shared line-icon set — ink-stroke icons replace emoji across the app.
// 24x24 grid, stroke-based, inherits currentColor.

import type { CSSProperties, ReactNode } from 'react'

interface IconProps {
  name: IconName
  size?: number
  strokeWidth?: number
  filled?: boolean
  style?: CSSProperties
}

export type IconName =
  | 'home'
  | 'back'
  | 'gallery'
  | 'camera'
  | 'dice'
  | 'gear'
  | 'heart'
  | 'star'
  | 'fill'
  | 'marker'
  | 'crayon'
  | 'sparkle'
  | 'eraser'
  | 'undo'
  | 'redo'
  | 'trash'
  | 'check'
  | 'close'
  | 'plus'
  | 'palette'
  | 'sticker'
  | 'lock'
  | 'download'
  | 'peek'

const PATHS: Record<IconName, ReactNode> = {
  home: <path d="M4 11.5 12 4.5l8 7M6 10.5V19a1 1 0 0 0 1 1h3.2v-4.6h3.6V20H17a1 1 0 0 0 1-1v-8.5" />,
  back: <path d="M14.5 5.5 8 12l6.5 6.5" />,
  gallery: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <circle cx="9" cy="10" r="1.8" />
      <path d="M4.5 17.5 10 12.8l3.4 2.9 3.4-3.4 2.7 2.7" />
    </>
  ),
  camera: (
    <>
      <path d="M4.5 7.5h3l1.6-2.3h5.8L16.5 7.5h3a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13" r="3.4" />
    </>
  ),
  dice: (
    <>
      <rect x="4.5" y="4.5" width="15" height="15" rx="3" />
      <circle cx="9" cy="9" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="9" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="9" cy="15" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="15" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.4M12 18.1v2.4M3.5 12h2.4M18.1 12h2.4M6 6l1.7 1.7M16.3 16.3 18 18M18 6l-1.7 1.7M7.7 16.3 6 18" />
    </>
  ),
  heart: <path d="M12 19.5s-7.3-4.6-7.3-9.6a3.9 3.9 0 0 1 7.3-2 3.9 3.9 0 0 1 7.3 2c0 5-7.3 9.6-7.3 9.6Z" />,
  star: <path d="m12 4 2.3 4.9 5.2.7-3.8 3.7.9 5.3L12 16l-4.6 2.6.9-5.3-3.8-3.7 5.2-.7Z" />,
  fill: (
    <>
      <path d="m7.5 4.5 9.2 9.2a1 1 0 0 1 0 1.4l-4.3 4.3a2 2 0 0 1-2.8 0l-4.3-4.3a2 2 0 0 1 0-2.8L11 6.6" />
      <path d="M4.6 12.8h11.8" />
      <path d="M19.5 14.5s1.6 2 1.6 3.2a1.6 1.6 0 0 1-3.2 0c0-1.2 1.6-3.2 1.6-3.2Z" />
    </>
  ),
  marker: (
    <>
      <path d="m14.5 4.5 5 5L9 20H4v-5Z" />
      <path d="m12 7 5 5" />
    </>
  ),
  crayon: (
    <>
      <path d="M8 4.5h8v4H8z" />
      <path d="M8 8.5h8V17a4 4 0 0 1-8 0Z" />
      <path d="M10.5 4.5c0-1.2 3-1.2 3 0" />
    </>
  ),
  sparkle: (
    <>
      <path d="M12 4c.6 3.6 1.9 4.9 5.5 5.5-3.6.6-4.9 1.9-5.5 5.5-.6-3.6-1.9-4.9-5.5-5.5C10.1 8.9 11.4 7.6 12 4Z" />
      <path d="M18 14.5c.3 1.8.9 2.4 2.7 2.7-1.8.3-2.4.9-2.7 2.7-.3-1.8-.9-2.4-2.7-2.7 1.8-.3 2.4-.9 2.7-2.7Z" />
    </>
  ),
  eraser: (
    <>
      <path d="m5 14.5 7-7a1.4 1.4 0 0 1 2 0l3.5 3.5a1.4 1.4 0 0 1 0 2l-5.5 5.5H8.5L5 16.5a1.4 1.4 0 0 1 0-2Z" />
      <path d="M9 10.5 14.5 16M12 18.5h7.5" />
    </>
  ),
  undo: (
    <>
      <path d="M7.5 5.5 4 9l3.5 3.5" />
      <path d="M4 9h10a5 5 0 0 1 0 10H9" />
    </>
  ),
  redo: (
    <>
      <path d="M16.5 5.5 20 9l-3.5 3.5" />
      <path d="M20 9H10a5 5 0 0 0 0 10h5" />
    </>
  ),
  trash: (
    <>
      <path d="M5 7h14M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M7 7l1 12a1 1 0 0 0 1 .9h6a1 1 0 0 0 1-.9l1-12" />
      <path d="M10.2 10.5v6M13.8 10.5v6" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  palette: (
    <>
      <path d="M12 4a8 8 0 1 0 0 16c1.5 0 2-.9 2-1.8 0-1.4-1.3-1.7-1.3-2.9 0-1 .8-1.8 2-1.8h2.1A3.2 3.2 0 0 0 20 10.3C19.2 6.6 15.9 4 12 4Z" />
      <circle cx="8.2" cy="10" r="1" fill="currentColor" stroke="none" />
      <circle cx="11.5" cy="7.8" r="1" fill="currentColor" stroke="none" />
      <circle cx="15.2" cy="8.8" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  sticker: (
    <>
      <path d="M5.5 4.5H15l4.5 4.5v10a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1Z" />
      <path d="M14.5 4.5V9H19" />
    </>
  ),
  lock: (
    <>
      <rect x="5.5" y="10.5" width="13" height="9" rx="2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  download: <path d="M12 4v10m0 0 4-4m-4 4-4-4M5 19h14" />,
  peek: (
    <>
      <path d="M3.5 12S6.5 6.5 12 6.5 20.5 12 20.5 12 17.5 17.5 12 17.5 3.5 12 3.5 12Z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
}

export function Icon({ name, size = 28, strokeWidth = 2.1, filled = false, style }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={style}
    >
      {PATHS[name]}
    </svg>
  )
}
