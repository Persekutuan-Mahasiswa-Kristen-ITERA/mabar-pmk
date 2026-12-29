import { z } from 'zod';
import { ITEM } from './item';
import { KAPAL } from './kapal';

export const JUMLAH_TIM = [2, 3, 4] as const;
export const JUMLAH_BALAPAN = [1, 2, 3] as const;

export const OpsiBahtera = z.object({
  jumlah: z.union(JUMLAH_BALAPAN.map((n) => z.literal(n))),
  /** Pengaturan kedua di HP master: jumlah tim. */
  waktu: z.number().int().min(2).max(4),
});
export type OpsiBahtera = z.infer<typeof OpsiBahtera>;

/** Hanya dari nakhoda, saat memilih kapal. */
export const InputBahtera = z.object({ kapal: z.enum(KAPAL) });
export type InputBahtera = z.infer<typeof InputBahtera>;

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
  langkah: z.enum(['pilih', 'siap', 'balap', 'akhir']),
  /** id pemain per tim */
  tim: z.array(z.array(z.string())),
  /** id nakhoda per tim */
  nakhoda: z.array(z.string()),
  kapal: z.array(z.enum(KAPAL).nullable()),
  /** Item yang sedang dipegang tiap tim. */
  item: z.array(z.enum(ITEM).nullable()),
  /** Urutan tiap tim yang sudah sampai garis finis. */
  finis: z.array(z.number().nullable()),
  skorTim: z.array(z.number()),
  /** Per tim, baru ada setelah balapan selesai. */
  hasil: z.array(z.object({ urutan: z.number(), poin: z.number() })).nullable(),
});
export type BahteraPublik = z.infer<typeof BahteraPublik>;
