import type { FsNode } from '@lumen/sim';
import { splitName, type AppId } from '@lumen/sim';
import type { ReactNode } from 'react';

const Svg = ({ size, children }: { size: number; children: ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    {children}
  </svg>
);

const Page = ({ size, colour, children }: { size: number; colour: string; children?: ReactNode }) => (
  <Svg size={size}>
    <path d="M7 2.5h12.5L26 9v20.5H7z" fill="#fff" stroke="#8b8f96" />
    <path d="M19.5 2.5V9H26z" fill="#e6e8ec" stroke="#8b8f96" />
    <rect x="4" y="13" width="16" height="12" rx="1.5" fill={colour} />
    {children}
  </Svg>
);
const line = (d: string) => <path d={d} stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" />;

export const FolderIcon = ({ size }: { size: number }) => (
  <Svg size={size}>
    <path d="M2.5 7.5a2 2 0 0 1 2-2h7l3 3h13a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-23a2 2 0 0 1-2-2z" fill="#dc9b16" />
    <path d="M2.5 12.5a2 2 0 0 1 2-2h23a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-23a2 2 0 0 1-2-2z" fill="#ffd35c" />
  </Svg>
);

export const DriveIcon = ({ size, usb }: { size: number; usb: boolean }) => (
  <Svg size={size}>
    {usb ? (
      <>
        <rect x="9" y="10" width="14" height="19" rx="2" fill="#4a5668" />
        <rect x="11" y="3" width="10" height="7" fill="#c3cad4" stroke="#6b7686" />
        <path d="M13.5 5.5h1.8v2h-1.8zM16.7 5.5h1.8v2h-1.8z" fill="#4a5668" />
      </>
    ) : (
      <>
        <rect x="2.5" y="9" width="27" height="14" rx="2" fill="#b9c1cc" stroke="#6b7686" />
        <path d="M5 18.5h15" stroke="#6b7686" strokeWidth="2" />
        <circle cx="25.5" cy="18.5" r="1.5" fill="#2ea043" />
      </>
    )}
  </Svg>
);

export const BinIcon = ({ size, full }: { size: number; full: boolean }) => (
  <Svg size={size}>
    {full && <path d="M10 9l2-5 4 2 4-3 3 6z" fill="#fff" stroke="#8b8f96" />}
    <path d="M6 9h20l-2.2 19.5a1.5 1.5 0 0 1-1.5 1.3H9.7a1.5 1.5 0 0 1-1.5-1.3z" fill="#d6e4ee" stroke="#5d7f99" />
    <path d="M11.5 13l.8 13M16 13v13M20.5 13l-.8 13" stroke="#5d7f99" strokeWidth="1.3" />
  </Svg>
);

export function FileIcon({ node, size = 16 }: { node: Pick<FsNode, 'kind' | 'name'>; size?: number }) {
  if (node.kind === 'drive') return <DriveIcon size={size} usb={!node.name.startsWith('Local')} />;
  if (node.name === 'Recycle Bin') return <BinIcon size={size} full={false} />;
  if (node.kind === 'folder') return <FolderIcon size={size} />;
  switch (splitName(node.name).ext) {
    case 'docx':
      return <Page size={size} colour="#2456a4">{line('M7 17h10M7 20h10M7 23h6')}</Page>;
    case 'xlsx':
    case 'csv':
      return <Page size={size} colour="#1d7044">{line('M7 16h10v6H7zM7 19h10M12 16v6')}</Page>;
    case 'pdf':
      return <Page size={size} colour="#b3261e">{line('M7 17h4M7 20h10M7 23h10')}</Page>;
    case 'jpg':
    case 'png':
      return (
        <Svg size={size}>
          <rect x="3" y="6" width="26" height="20" rx="2" fill="#cfe6f7" stroke="#5a86a8" />
          <circle cx="10" cy="12" r="2.5" fill="#f2b632" />
          <path d="M4 25l8-8 5 5 4-4 7 7z" fill="#3f8f5c" />
        </Svg>
      );
    case 'zip':
      return (
        <Svg size={size}>
          <path d="M2.5 8a2 2 0 0 1 2-2h7l3 3h13a2 2 0 0 1 2 2v13.5a2 2 0 0 1-2 2h-23a2 2 0 0 1-2-2z" fill="#ffd35c" stroke="#dc9b16" />
          <path d="M19 9v3h3v3h-3v3h3v3h-3" stroke="#6b5312" strokeWidth="2" fill="none" />
        </Svg>
      );
    case 'exe':
      return (
        <Svg size={size}>
          <rect x="3" y="5" width="26" height="22" rx="2" fill="#fff" stroke="#6b7686" />
          <path d="M3 7a2 2 0 0 1 2-2h22a2 2 0 0 1 2 2v3H3z" fill="#7a8696" />
          <path d="M8 16h9M8 20h13" stroke="#7a8696" strokeWidth="2" />
        </Svg>
      );
    case 'txt':
      return (
        <Svg size={size}>
          <path d="M7 2.5h12.5L26 9v20.5H7z" fill="#fff" stroke="#8b8f96" />
          <path d="M10 13h13M10 17h13M10 21h13M10 25h8" stroke="#8b8f96" strokeWidth="1.4" />
        </Svg>
      );
    default:
      return (
        <Svg size={size}>
          <path d="M7 2.5h12.5L26 9v20.5H7z" fill="#fff" stroke="#8b8f96" />
        </Svg>
      );
  }
}

const tile = (colour: string, children: ReactNode) => (
  <>
    <rect x="3" y="3" width="26" height="26" rx="6" fill={colour} />
    {children}
  </>
);
const white = { stroke: '#fff', strokeWidth: 2.2, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const APP_ART: Record<AppId, ReactNode> = {
  explorer: null,
  notepad: (
    <>
      <rect x="6" y="4" width="20" height="25" rx="2" fill="#fff" stroke="#5a86a8" />
      <path d="M6 6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v3H6z" fill="#4c9ac9" />
      <path d="M10 14h12M10 18h12M10 22h8" stroke="#5a86a8" strokeWidth="1.6" />
    </>
  ),
  settings: (
    <>
      <circle cx="16" cy="16" r="8.5" fill="none" stroke="#66717f" strokeWidth="5" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <rect key={a} x="13.8" y="1.5" width="4.4" height="6" rx="1" fill="#66717f" transform={`rotate(${a} 16 16)`} />
      ))}
    </>
  ),
  browser: (
    <>
      <circle cx="16" cy="16" r="13" fill="#1c6fb5" />
      <path d="M3.5 16h25M16 3c5 4 5 22 0 26M16 3c-5 4-5 22 0 26M5 9.5h22M5 22.5h22" stroke="#d6ebfa" strokeWidth="1.5" fill="none" />
    </>
  ),
  mail: tile('#2b63b8', <path d="M7.5 10.5h17v12h-17zM7.5 11l8.5 6.5 8.5-6.5" {...white} />),
  word: tile('#2456a4', <path d="M9 10.5h14M9 15h14M9 19.5h14M9 24h8" {...white} />),
  sheet: tile('#1d7044', <path d="M8 9h16v14H8zM8 13.7h16M8 18.3h16M14 9v14" {...white} />),
  viewer: tile('#a5352b', <path d="M10 8h8l4 4v12H10zM18 8v4h4M13 17h6M13 20.5h6" {...white} />),
  meet: tile('#4b5aa8', <path d="M7.5 11.5h11v9h-11zM18.5 15l6-3v8l-6-3" {...white} />),
  chat: tile('#6a4c93', <path d="M8 9.5h16v10.5h-9l-4 4v-4H8z" {...white} />),
  assistant: tile('#33434f', <path d="M9 22l7-13 7 13M11.5 18h9M16 5.5v1" {...white} />),
  taskmgr: tile('#3a6f8f', <path d="M7 17h4l2.5-7 4 13 2.5-6h5" {...white} />),
  snip: tile('#c9d5e0', <path d="M10 8l9 14M22 8l-9 14M10.5 24a2 2 0 1 0 0-.1M21.5 24a2 2 0 1 0 0-.1" stroke="#3b4c5e" strokeWidth="2" fill="none" />),
  security: (
    <path d="M16 3l11 4v8c0 7-4.5 11.5-11 14C9.5 26.5 5 22 5 15V7z" fill="#1c6fb5" stroke="#114f85" />
  ),
  passwords: tile('#2f5d50', <path d="M12.5 19.5a4 4 0 1 1 0-.1M16 18.5h8.5v3.5M20.5 18.5v2.5" {...white} />),
};

export const AppIcon = ({ app, size = 24 }: { app: AppId; size?: number }) =>
  app === 'explorer' ? <FolderIcon size={size} /> : <Svg size={size}>{APP_ART[app]}</Svg>;
