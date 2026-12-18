const paths = {
  dashboard: 'M3 3h7v10H3z M14 3h7v6h-7z M3 17h7v4H3z M14 13h7v8h-7z',
  assignments: 'M8 5H6a2 2 0 0 0-2 2v13a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V7a2 2 0 0 0-2-2h-2 M8 3h8v4H8z M8 14l3 3 5-6',
  bell: 'M5.5 10a6.5 6.5 0 0 1 13 0c0 3.5 1 5 2 6.5H3.5c1-1.5 2-3 2-6.5Z M10 20a2.5 2.5 0 0 0 4 0 M12 2v1.5',
  ticket: 'M3 5h18v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6z M14 5v2m0 4v2m0 4v2',
  projects: 'M3 18V6a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z M3 10h18',
  reports: 'M3 3v17h18 M8 15v-5m5 5V4m5 11V8',
  team: 'M12 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z M2 20a6.5 5 0 0 1 13 0 M16 5a3.5 3.5 0 0 1 0 6.5 M17 15c3 .5 5 2 5 5',
  audit: 'M12 2 4 5v6c0 5 3 8 8 11 5-3 8-6 8-11V5z M8.5 11.5l2.5 2.5 4.5-5',
  menu: 'M3 6h18M3 12h18M3 18h18',
  globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M15.5 12a3.5 9 0 1 1-7 0 3.5 9 0 1 1 7 0 M3 12h18',
  system: 'M3 4h18v13H3z M12 17v3 M8 20h8',
  dark: 'M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z',
  light: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  refresh: 'M20 4v6h-6 M20 10a8.2 8.2 0 1 0-.8 6',
  plus: 'M12 4v16 M4 12h16',
}

export type IconName = keyof typeof paths

/** Decorative only. The surrounding control supplies the accessible name. */
export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}
