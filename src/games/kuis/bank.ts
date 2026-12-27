import { kunciKategori } from './kategori';
import { Soal } from './soal';

const berkas = import.meta.glob<unknown[]>('../../content/*/*.json', { eager: true, import: 'default' });

/** Soal yang rusak dilewati supaya satu salah ketik tidak menghentikan acara. Test memastikan semuanya sah. */
export const BANK: Soal[] = Object.values(berkas)
  .flat()
  .flatMap((mentah) => {
    const hasil = Soal.safeParse(mentah);
    return hasil.success ? [hasil.data] : [];
  });

export const BERKAS_SOAL = berkas;

export function hitungTersedia(bank: readonly Soal[]): Record<string, number> {
  const jumlah: Record<string, number> = {};
  for (const s of bank) jumlah[kunciKategori(s)] = (jumlah[kunciKategori(s)] ?? 0) + 1;
  return jumlah;
}
