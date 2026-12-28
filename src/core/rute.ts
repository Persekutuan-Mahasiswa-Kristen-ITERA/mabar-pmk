import { POLA_KODE } from './kode';

export type Rute =
  | { halaman: 'beranda' }
  | { halaman: 'host' }
  | { halaman: 'play'; kode: string }
  | { halaman: 'tes'; kode: string | null }
  | { halaman: 'tidak-ada' };

/** Rutenya sedikit (PRD bagian 6), jadi tidak perlu library router. */
export function bacaRute(pathname: string): Rute {
  const bagian = pathname.split('/').filter(Boolean);
  if (bagian.length === 0) return { halaman: 'beranda' };
  if (bagian.length === 1 && bagian[0] === 'host') return { halaman: 'host' };
  if (bagian.length === 1 && bagian[0] === 'tes') return { halaman: 'tes', kode: null };
  const kode = bagian[1];
  if (bagian.length === 2 && (bagian[0] === 'play' || bagian[0] === 'tes') && kode && POLA_KODE.test(kode)) {
    return { halaman: bagian[0], kode: kode.toUpperCase() };
  }
  return { halaman: 'tidak-ada' };
}
