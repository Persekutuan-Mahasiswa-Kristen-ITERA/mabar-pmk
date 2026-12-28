import type { Item } from './item';

const GAMBAR: Record<Item, string> = {
  angin: 'M4 17h20a6 6 0 1 0-6-6M4 25h32a6 6 0 1 1-6 6M4 33h15a5 5 0 1 1-5 5',
  ombak: 'M3 38c8 0 6-6 9-14C15 15 22 9 32 10c8 1 11 8 7 13-3 4-9 2-8-3-6 1-8 8-4 12 5 5 11 6 18 6Z',
  pelindung: 'M24 4 41 10V23C41 33 34 40 24 44 14 40 7 33 7 23V10ZM24 14v18M15 23h18',
};

export const IkonItem = ({ item }: { item: Item }) => (
  <svg className={`ikon-item ${item}`} viewBox="0 0 48 48" aria-hidden><path d={GAMBAR[item]} fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
