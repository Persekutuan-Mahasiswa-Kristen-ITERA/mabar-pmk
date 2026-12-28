/** Karakternya cuma enam, jadi warna lingkaran ikut membedakan pemain. Sama di laptop dan di HP. */
const WARNA = ['#f0cf63', '#5cc48a', '#f0806c', '#7cc4e8', '#d79be0', '#fbf5e4', '#f2a553', '#9fb4ff'] as const;
export const warnaPeserta = (urutan: number) => WARNA[Math.max(0, urutan) % WARNA.length]!;

/** Di sumo yang ramai bolanya berdempetan, jadi nama diganti nomor yang juga tertulis di HP. */
export const pakaiNomor = (peserta: number) => peserta > 14;
