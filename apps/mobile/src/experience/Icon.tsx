import Svg, { Path } from 'react-native-svg';
const paths = {
  person: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-3a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v3Z',
  lock: 'M5 10h14v11H5Z M8 10V6a4 4 0 0 1 8 0v4 M12 14v3',
  wave: 'M3 10v4 M7 6v12 M12 2v20 M17 6v12 M21 10v4',
  trash: 'M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7',
  pause: 'M7 4h3v16H7Z M14 4h3v16h-3Z',
  play: 'm7 3 14 9-14 9Z',
  stop: 'M5 5h14v14H5Z',
  home: 'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  library: 'M5 4h14v16H5z M8 1h14v16 M8 9h8 M8 13h6',
  mic: 'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0Z M5 10v2a7 7 0 0 0 14 0v-2 M12 19v3 M8 22h8',
  sparkle: 'm12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z M20 2v4 M18 4h4',
  tasks: 'M9 5h12 M9 12h12 M9 19h12 M2 5l1 1 3-3 M2 12l1 1 3-3 M2 19l1 1 3-3',
  search: 'M16 16l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  arrow: 'M4 12h16 M14 6l6 6-6 6',
  back: 'M20 12H4 M10 6l-6 6 6 6',
  chevron: 'm9 5 7 7-7 7',
  close: 'm6 6 12 12 M6 18 18 6',
  check: 'm5 12 4 4L19 6',
  bookmark: 'M6 3h12v18l-6-4-6 4Z',
  shield: 'm12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6Z M8 12l3 3 5-6',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M12 1v2 M12 21v2 M1 12h2 M21 12h2 M4 4l2 2 M18 18l2 2 M4 20l2-2 M18 6l2-2',
  settings: 'M4 7h16 M4 17h16 M9 4v6 M16 14v6',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 7v5l3 2',
  send: 'm3 10 18-7-7 18-3-8Z M11 13l10-10',
  note: 'M5 3h10l4 4v14H5Z M14 3v5h5 M8 12h8 M8 16h6',
} as const;
export type IconName = keyof typeof paths;
export function Icon({ name, color, size = 22 }: { name: IconName; color: string; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessible={false}><Path d={paths[name]} stroke={color} strokeWidth={1.65} strokeLinecap="round" strokeLinejoin="round" /></Svg>;
}
