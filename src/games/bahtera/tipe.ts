import { z } from 'zod';

export const JUMLAH_TIM = [2, 3, 4] as const;
export const JUMLAH_BALAPAN = [1, 3, 5] as const;

export const OpsiBahtera = z.object({
  jumlah: z.union(JUMLAH_BALAPAN.map((n) => z.literal(n))),
  /** Pengaturan kedua di HP master: jumlah tim. */
  waktu: z.union(JUMLAH_TIM.map((n) => z.literal(n))),
});
export type OpsiBahtera = z.infer<typeof OpsiBahtera>;

/**
 * Jumlah ketukan sejak halaman HP dibuka, bukan selisihnya: pesan yang hilang atau dobel tidak merusak hitungan.
 * `sesi` berganti kalau HP di-refresh dan hitungannya mulai dari nol lagi.
 */
export const InputBahtera = z.object({ sesi: z.string().min(1).max(64), total: z.number().int().min(1).max(100_000) });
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
  langkah: z.enum(['siap', 'balap']),
  /** id pemain per tim */
  tim: z.array(z.array(z.string())),
  skorTim: z.array(z.number()),
  /** Per tim, baru ada setelah balapan selesai. */
  hasil: z.array(z.object({ urutan: z.number(), poin: z.number() })).nullable(),
});
export type BahteraPublik = z.infer<typeof BahteraPublik>;
