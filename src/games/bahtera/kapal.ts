/** Kapal yang dipilih nakhoda sebelum balapan. Angkanya pengali terhadap kapal seimbang. */
export const KAPAL = ['bahtera', 'layar', 'rakit'] as const;
export type Kapal = (typeof KAPAL)[number];

interface Sifat {
  nama: string;
  ringkas: string;
  laju: number;
  belok: number;
  /** Bagian laju yang tersisa setelah menabrak. */
  tahan: number;
  /** Untuk bilah di HP, 1 sampai 5. */
  nilai: { laju: number; belok: number; tahan: number };
}

export const SIFAT: Record<Kapal, Sifat> = {
  bahtera: { nama: 'Bahtera', ringkas: 'Kokoh. Menabrak pun tetap melaju.', laju: 1, belok: 1, tahan: 0.8, nilai: { laju: 3, belok: 3, tahan: 5 } },
  layar: { nama: 'Perahu Layar', ringkas: 'Paling kencang, tetapi beloknya lebar.', laju: 1.07, belok: 0.86, tahan: 0.5, nilai: { laju: 5, belok: 2, tahan: 2 } },
  rakit: { nama: 'Rakit', ringkas: 'Paling lincah menghindari batu.', laju: 0.96, belok: 1.28, tahan: 0.6, nilai: { laju: 2, belok: 5, tahan: 3 } },
};
