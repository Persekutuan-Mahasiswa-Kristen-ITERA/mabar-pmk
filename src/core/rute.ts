export type Rute =
  | { halaman: 'beranda' }
  | { halaman: 'host' }
  | { halaman: 'play'; kode: string }
  | { halaman: 'tidak-ada' };

/** Tanpa 0, O, 1, I, dan L supaya tidak tertukar saat diketik. */
const POLA_KODE = /^[A-HJKMNP-Z2-9]{4}$/i;

/** Rutenya cuma tiga (PRD bagian 6), jadi tidak perlu library router. */
export function bacaRute(pathname: string): Rute {
  const bagian = pathname.split('/').filter(Boolean);
  if (bagian.length === 0) return { halaman: 'beranda' };
  if (bagian.length === 1 && bagian[0] === 'host') return { halaman: 'host' };
  const kode = bagian[1];
  if (bagian.length === 2 && bagian[0] === 'play' && kode && POLA_KODE.test(kode)) {
    return { halaman: 'play', kode: kode.toUpperCase() };
  }
  return { halaman: 'tidak-ada' };
}
