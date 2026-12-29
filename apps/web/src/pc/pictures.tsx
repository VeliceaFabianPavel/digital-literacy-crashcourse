import { readSnip, type Snip } from '@lumen/sim';
import type { ReactNode } from 'react';

const wheat = (x: number, y: number, s = 1) => (
  <g key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 0v90" stroke="#a8842c" strokeWidth="4" />
    {[8, 24, 40, 56].map((d) => (
      <g key={d}>
        <ellipse cx="-9" cy={d} rx="6" ry="12" fill="#d8ab3f" transform={`rotate(-30 -9 ${d})`} />
        <ellipse cx="9" cy={d} rx="6" ry="12" fill="#c99a32" transform={`rotate(30 9 ${d})`} />
      </g>
    ))}
    <ellipse cx="0" cy="-6" rx="6" ry="13" fill="#d8ab3f" />
  </g>
);
const loaf = (x: number, y: number, s = 1) => (
  <g key={`l${x}`} transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx="60" cy="42" rx="62" ry="36" fill="#a5662a" />
    <ellipse cx="60" cy="36" rx="60" ry="32" fill="#c9893e" />
    <path d="M24 26l18 22M50 16l20 30M78 14l16 28" stroke="#f0d6a4" strokeWidth="7" strokeLinecap="round" />
  </g>
);

/** Every drawing in the practice PC. All of them were made for this course, see CREDITS.md. */
const ART: Record<string, { bg: string; art: ReactNode }> = {
  bread: { bg: '#e9dcc3', art: <><path d="M0 170h400v70H0z" fill="#8f6d48" />{loaf(40, 100, 1.3)}{loaf(210, 92, 1.4)}</> },
  wheat: { bg: '#bcd3d8', art: <><path d="M0 190h400v50H0z" fill="#b9973f" />{[40, 95, 150, 205, 260, 315, 365].map((x, i) => wheat(x, 90 + (i % 2) * 18, 1.3))}</> },
  rolls: { bg: '#cfd8c8', art: <><path d="M0 176h400v64H0z" fill="#6f4d2c" /><path d="M90 120h220l-24 70H114z" fill="#b98a4a" /><path d="M96 138h208M104 158h192" stroke="#8f6636" strokeWidth="5" />{[130, 175, 222, 268].map((x) => <circle key={x} cx={x} cy={x % 2 ? 104 : 96} r="27" fill="#c9893e" />)}</> },
  breakfast: { bg: '#e6ddd0', art: <><circle cx="150" cy="130" r="78" fill="#fff" /><circle cx="150" cy="130" r="58" fill="#eef0ee" />{loaf(98, 100, 0.86)}<path d="M268 84h70v70a30 30 0 0 1-30 30h-10a30 30 0 0 1-30-30z" fill="#2f62b0" /><path d="M338 100h14a14 14 0 0 1 0 34h-14" fill="none" stroke="#2f62b0" strokeWidth="9" /></> },
  sheaf: { bg: '#e3cfa2', art: <><path d="M0 200h400v40H0z" fill="#8a6b2f" />{[150, 172, 194, 216, 238].map((x, i) => wheat(x, 72 + Math.abs(i - 2) * 9, 1.35))}<path d="M138 158h112v20H138z" fill="#a4442a" /></> },
  sunset: { bg: '#e08b52', art: <><circle cx="292" cy="112" r="38" fill="#f7d774" /><path d="M0 170h400v70H0z" fill="#8a5a24" />{[30, 80, 130, 180, 230, 280, 330, 375].map((x, i) => wheat(x, 104 + (i % 3) * 12, 1.1))}</> },
  flour: {
    bg: '#dfe4e2',
    art: (
      <>
        <path d="M0 185h400v55H0z" fill="#8f8a7c" />
        <path d="M60 70q30-16 100 0l8 120H52z" fill="#e8dfc9" stroke="#a99a78" strokeWidth="3" />
        <path d="M76 105h70v48H76z" fill="#2f62b0" /><path d="M84 118h54M84 130h54M84 142h36" stroke="#fff" strokeWidth="4" />
        <path d="M220 90q30-16 90 0l8 100H212z" fill="#d8cba9" stroke="#a99a78" strokeWidth="3" />
        <path d="M236 120h60v40h-60z" fill="#7a4a21" />
      </>
    ),
  },
  van: {
    bg: '#c8d6d2',
    art: (
      <>
        <path d="M0 180h400v60H0z" fill="#6d7274" />
        <path d="M60 80h190v100H60z" fill="#fff" stroke="#1d2745" strokeWidth="4" />
        <path d="M250 110h50l34 40v30h-84z" fill="#fff" stroke="#1d2745" strokeWidth="4" />
        <path d="M262 120h34l22 28h-56z" fill="#9fc3d0" />
        <circle cx="110" cy="184" r="20" fill="#1d2745" /><circle cx="290" cy="184" r="20" fill="#1d2745" />
        <path d="M84 104h140v30H84z" fill="#c65a11" />
      </>
    ),
  },
  shop: {
    bg: '#cfdde0',
    art: (
      <>
        <path d="M60 50h280v150H60z" fill="#8a5a3c" /><path d="M0 200h400v40H0z" fill="#a9a08c" />
        <path d="M80 110h110v70H80zM280 110h40v90h-40z" fill="#f4e7c4" /><path d="M205 110h60v90h-60z" fill="#3c2a1f" />
        <path d="M60 84h280v22H60z" fill="#1f6b45" />
      </>
    ),
  },
  desk: {
    bg: '#dfe4e2',
    art: (
      <>
        <path d="M0 180h400v60H0z" fill="#b48a5a" /><path d="M120 60h170v100H120z" fill="#1d2745" /><path d="M130 70h150v80H130z" fill="#9fc3d0" />
        <path d="M190 160h30v20h-30zM160 178h90v8h-90z" fill="#515a75" /><path d="M310 150h30v30h-30z" fill="#a92a1f" />
      </>
    ),
  },
  trays: {
    bg: '#dcd8cf',
    art: (
      <>
        <path d="M0 185h400v55H0z" fill="#8f6d48" />
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M${70 + i * 6} ${160 - i * 26}h${250 - i * 12}l-14 20H${84 + i * 6}z`} fill={i % 2 ? '#9aa3a6' : '#7f898d'} stroke="#515a75" strokeWidth="3" />)}
      </>
    ),
  },
  logo: { bg: '#ffffff', art: <><path d="M120 60h160v120H120z" fill="none" stroke="#1d2745" strokeWidth="8" />{wheat(200, 78, 0.9)}</> },
  chair: {
    bg: '#eceae4',
    art: (
      <>
        <path d="M170 50h16v80h-16z" fill="#1d2745" /><path d="M120 125h90v16h-90z" fill="#1d2745" /><path d="M160 141h12v50h-12zM125 190h85v8h-85z" fill="#515a75" />
        <path d="M250 100h110v10H250zM340 110h10v90h-10z" fill="#8f6d48" /><path d="M280 50h50v40h-50z" fill="#1d2745" />
      </>
    ),
  },
  error: { bg: '#f3f3f3', art: <><circle cx="200" cy="100" r="46" fill="#c42b1c" /><path d="M182 82l36 36M218 82l-36 36" stroke="#fff" strokeWidth="9" /></> },
};

/** A screenshot, drawn again from the words that were on the screen. */
export const SnipPicture = ({ snip, className }: { snip: Snip; className?: string | undefined }) => (
  <svg className={className} viewBox={`0 0 ${snip.w} ${snip.h}`} role="img" aria-label={`Screenshot of ${snip.title}`}>
    <path d={`M0 0h${snip.w}v${snip.h}H0z`} fill="#fbfbfb" stroke="#8b8f96" />
    {snip.items.map((i, n) => <text key={n} x={i.x} y={i.y} fontSize={i.size} fill="#1b1b1b">{i.text}</text>)}
  </svg>
);

export function Picture({ image, alt, className }: { image: string; alt: string; className?: string | undefined }) {
  const snip = readSnip(image);
  if (snip) return <SnipPicture snip={snip} className={className} />;
  const { bg, art } = ART[image] ?? (ART.error as { bg: string; art: ReactNode });
  return (
    <svg className={className} viewBox="0 0 400 240" role="img" aria-label={alt} preserveAspectRatio="xMidYMid slice">
      <path d="M0 0h400v240H0z" fill={bg} />
      {art}
    </svg>
  );
}
