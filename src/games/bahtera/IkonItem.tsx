import type { Item } from './item';

const GAMBAR: Record<Item, string> = {
  angin: 'M4 17h20a6 6 0 1 0-6-6M4 25h32a6 6 0 1 1-6 6M4 33h15a5 5 0 1 1-5 5',
  ombak: 'M3 38c8 0 6-6 9-14C15 15 22 9 32 10c8 1 11 8 7 13-3 4-9 2-8-3-6 1-8 8-4 12 5 5 11 6 18 6Z',
  pelindung: 'M24 4 41 10V23C41 33 34 40 24 44 14 40 7 33 7 23V10ZM24 14v18M15 23h18',
  jala: 'M24 5a19 19 0 1 0 .1 0M17 7v34M31 7v34M7 17h34M7 31h34',
  kabut: 'M13 25a8 8 0 0 1 2-15 11 11 0 0 1 20 3 7 7 0 0 1 1 12ZM6 33h30M12 41h30',
  kail: 'M28 4v24a10 10 0 1 1-20 0V22l7 7M28 4a4 4 0 1 0 .1 0',
  ikan: 'M4 24c8-13 22-15 32-3l8-7v20l-8-7C26 39 12 37 4 24ZM15 21v1',
};

export const IkonItem = ({ item }: { item: Item }) => (
  <svg className={`ikon-item ${item}`} viewBox="0 0 48 48" aria-hidden><path d={GAMBAR[item]} fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
