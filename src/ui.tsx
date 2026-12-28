import type { ReactNode } from 'react';
import { gambarAvatar, type AvatarId, type Rasa } from './core/avatar';

/** Logo resmi. Di latar gelap selalu duduk di atas lingkaran krem (aturan brand kit). */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <picture className={`logo ${className}`}>
      <source srcSet="/brand/pmk-logo.avif" type="image/avif" />
      <img src="/brand/pmk-logo-512.png" alt="Logo PMK ITERA" width={512} height={512} />
    </picture>
  );
}

/** Ukurannya mengikuti `font-size`, seperti huruf. */
export const Avatar = ({ id, rasa }: { id: AvatarId; rasa?: Rasa }) => (
  <span className="avatar" aria-hidden><img src={gambarAvatar(id, rasa)} alt="" width={128} height={128} draggable={false} /></span>
);

const ikon = (isi: ReactNode) => (
  <svg className="ikon" viewBox="0 0 24 24" aria-hidden>{isi}</svg>
);

export const IkonMahkota = () =>
  ikon(<path fill="currentColor" d="M3 7.5 7.6 11 12 4l4.4 7L21 7.5 19.3 18H4.7ZM4.8 19.5h14.4V21H4.8Z" />);

export const IkonPutus = () =>
  ikon(
    <path
      fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"
      d="M5 12.5a10 10 0 0 1 4-2.4M15 10a10 10 0 0 1 4 2.5M8.7 16.2a5 5 0 0 1 6.6 0M12 20h.01M4 4l16 16"
    />,
  );

export const IkonSalah = () =>
  ikon(<path fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />);

export const IkonBenar = () =>
  ikon(<path fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.5 5 5 10-11" />);

export const IkonLayarPenuh = () =>
  ikon(<path fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />);

const PENGERAS = 'M4 9.5v5h3.5L12 19V5L7.5 9.5Z';
export const IkonSuara = () =>
  ikon(<path fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" d={`${PENGERAS}M15.5 9a4.5 4.5 0 0 1 0 6M18 6a8.5 8.5 0 0 1 0 12`} />);
export const IkonBisu = () =>
  ikon(<path fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" d={`${PENGERAS}M16 9.5l5 5M21 9.5l-5 5`} />);

export const Pita = ({ children }: { children: ReactNode }) => (
  <p className="pita" role="alert"><IkonPutus /> <span>{children}</span></p>
);

export const Galat = ({ id, children }: { id?: string; children: ReactNode }) => (
  <p id={id} className="galat" role="alert"><IkonSalah /> <span>{children}</span></p>
);

/** Halaman satu pesan: judul, penjelasan, tindakan. */
export function HalamanPesan({ judul, children }: { judul: string; children?: ReactNode }) {
  return (
    <main className="pesan">
      <Logo />
      <h1>{judul}</h1>
      {children}
    </main>
  );
}
