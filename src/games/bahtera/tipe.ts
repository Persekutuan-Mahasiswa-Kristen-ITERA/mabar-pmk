import { z } from 'zod';
import { ITEM } from './item';

export const JUMLAH_TIM = [2, 3, 4] as const;
export const JUMLAH_BALAPAN = [1, 3, 5] as const;

export const OpsiBahtera = z.object({
  jumlah: z.union(JUMLAH_BALAPAN.map((n) => z.literal(n))),
  /** Pengaturan kedua di HP master: jumlah tim. */
  waktu: z.number().int().min(2).max(4),
});
export type OpsiBahtera = z.infer<typeof OpsiBahtera>;

export const TIM = [
  { nama: 'Tim Emas', gambar: 'emas' },
  { nama: 'Tim Hijau', gambar: 'hijau' },
  { nama: 'Tim Merah', gambar: 'merah' },
  { nama: 'Tim Krem', gambar: 'krem' },
] as const;

export const BahteraPublik = z.object({
  nomor: z.number(),
  total: z.number(),
  sisa: z.number(),
  langkah: z.enum(['siap', 'balap', 'akhir']),
  /** id pemain per tim */
  tim: z.array(z.array(z.string())),
  /** id nakhoda per tim */
  nakhoda: z.array(z.string()),
  /** Item yang sedang dipegang tiap tim. */
  item: z.array(z.enum(ITEM).nullable()),
  skorTim: z.array(z.number()),
  /** Per tim, baru ada setelah balapan selesai. */
  hasil: z.array(z.object({ urutan: z.number(), poin: z.number() })).nullable(),
});
export type BahteraPublik = z.infer<typeof BahteraPublik>;
