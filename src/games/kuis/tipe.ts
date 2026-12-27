import { z } from 'zod';
import { Jenjang, KATEGORI, Kelompok } from './kategori';

export const JUMLAH_SOAL = [5, 10, 20] as const;
export const WAKTU_SOAL = [10, 20, 30] as const;

export const OpsiKuis = z
  .object({
    kelompok: Kelompok,
    jenjang: Jenjang.optional(),
    kategori: z.string(),
    jumlah: z.union(JUMLAH_SOAL.map((n) => z.literal(n))),
    waktu: z.union(WAKTU_SOAL.map((n) => z.literal(n))),
  })
  .refine((o) => o.kategori in KATEGORI[o.kelompok].sub && (o.kelompok === 'sekolah') === (o.jenjang !== undefined));
export type OpsiKuis = z.infer<typeof OpsiKuis>;

/** Nomor di dalam jawaban adalah posisi opsi seperti yang tampil di layar. */
export const Jawaban = z.discriminatedUnion('tipe', [
  z.object({ tipe: z.literal('benar_salah'), nilai: z.boolean() }),
  z.object({ tipe: z.literal('pilihan_ganda'), nilai: z.number().int().min(0).max(9) }),
  z.object({ tipe: z.literal('pilih_banyak'), nilai: z.array(z.number().int().min(0).max(9)).min(1).max(10) }),
  z.object({ tipe: z.literal('urutkan'), nilai: z.array(z.number().int().min(0).max(9)).min(1).max(10) }),
  z.object({ tipe: z.literal('isian'), nilai: z.string().trim().min(1).max(60) }),
]);
export type Jawaban = z.infer<typeof Jawaban>;

/** Soal yang aman dikirim ke HP: tanpa kunci. */
export const SoalPublik = z.object({
  tipe: z.enum(['benar_salah', 'pilihan_ganda', 'pilih_banyak', 'urutkan', 'isian']),
  pertanyaan: z.string(),
  opsi: z.array(z.string()),
  /** Hanya untuk pilih_banyak. */
  jumlahKunci: z.number().optional(),
});
export type SoalPublik = z.infer<typeof SoalPublik>;

export const KuisPublik = z.object({
  nomor: z.number(),
  total: z.number(),
  durasi: z.number(),
  sisa: z.number(),
  soal: SoalPublik,
  sudah: z.array(z.string()),
  /** Baru ada setelah ronde selesai. */
  kunci: z.string().nullable(),
  hasil: z.record(z.string(), z.object({ ketepatan: z.number(), poin: z.number() })),
});
export type KuisPublik = z.infer<typeof KuisPublik>;

export const InfoKuis = z.object({ tersedia: z.record(z.string(), z.number()) });
