export const ITEM = ['angin', 'ombak', 'pelindung'] as const;
export type Item = (typeof ITEM)[number];
export const NAMA_ITEM: Record<Item, string> = { angin: 'Angin dorong', ombak: 'Ombak', pelindung: 'Pelindung' };
