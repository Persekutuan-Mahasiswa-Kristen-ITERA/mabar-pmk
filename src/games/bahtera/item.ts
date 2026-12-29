export const ITEM = ['angin', 'ombak', 'pelindung', 'jala', 'kabut', 'kail', 'ikan'] as const;
export type Item = (typeof ITEM)[number];
export const NAMA_ITEM: Record<Item, string> = {
  angin: 'Angin dorong', ombak: 'Ombak', pelindung: 'Pelindung', jala: 'Jala', kabut: 'Kabut', kail: 'Kail', ikan: 'Ikan besar',
};

/** Peluang tiap item untuk yang memimpin dan yang paling belakang; di antaranya dicampur. */
export const PELUANG: Record<Item, readonly [depan: number, belakang: number]> = {
  angin: [16, 24], ombak: [8, 18], pelindung: [30, 6], jala: [30, 4], kabut: [16, 10], kail: [0, 22], ikan: [0, 16],
};
