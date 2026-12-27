import { z } from 'zod';

export const JUMLAH_GILIRAN = [3, 5, 10] as const;
export const WAKTU_GAMBAR = [45, 60, 90] as const;
/** Titik gambar memakai koordinat 0–UKURAN di bidang persegi. */
export const UKURAN = 1000;
/** Angka (x dan y) dalam satu pesan goresan. */
export const MAKS_ANGKA_PESAN = 600;

export const OpsiGambar = z.object({
  jumlah: z.union(JUMLAH_GILIRAN.map((n) => z.literal(n))),
  waktu: z.union(WAKTU_GAMBAR.map((n) => z.literal(n))),
});
export type OpsiGambar = z.infer<typeof OpsiGambar>;

/** Satu garis: x1, y1, x2, y2, ... */
const Garis = z.array(z.number().int().min(0).max(UKURAN)).min(2).max(MAKS_ANGKA_PESAN).refine((t) => t.length % 2 === 0);

export const InputGambar = z.discriminatedUnion('jenis', [
  /** `baru: false` menyambung garis terakhir. */
  z.object({ jenis: z.literal('gores'), potong: z.array(z.object({ baru: z.boolean(), titik: Garis })).min(1).max(40) }),
  z.object({ jenis: z.literal('hapus') }),
  z.object({ jenis: z.literal('tebak'), teks: z.string().trim().min(1).max(40) }),
]);
export type InputGambar = z.infer<typeof InputGambar>;

export const GambarPublik = z.object({
  nomor: z.number(),
  total: z.number(),
  sisa: z.number(),
  penggambar: z.string(),
  /** Panjang tiap kata, sebagai petunjuk. */
  panjang: z.array(z.number()),
  benar: z.array(z.string()),
  /** Jumlah tebakan yang sudah diterima dari tiap pemain. */
  jumlahTebak: z.record(z.string(), z.number()),
  /** Baru ada setelah giliran selesai. */
  hasil: z.object({ kata: z.string(), poin: z.record(z.string(), z.number()) }).nullable(),
});
export type GambarPublik = z.infer<typeof GambarPublik>;

/** Hanya untuk penggambar. `gambar` memulihkan kanvas setelah HP di-refresh. */
export const RahasiaGambar = z.object({ kata: z.string(), gambar: z.array(z.array(z.number())) });
