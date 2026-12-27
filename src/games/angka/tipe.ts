import { z } from 'zod';

export const JUMLAH_RONDE = [5, 10] as const;
export const WAKTU_TEBAK = [15, 30, 45] as const;
export const MAKS_ANGKA = 9_999_999;

export const OpsiAngka = z.object({
  jumlah: z.union(JUMLAH_RONDE.map((n) => z.literal(n))),
  waktu: z.union(WAKTU_TEBAK.map((n) => z.literal(n))),
});
export type OpsiAngka = z.infer<typeof OpsiAngka>;

export const InputAngka = z.object({ nilai: z.number().int().min(0).max(MAKS_ANGKA) });
export type InputAngka = z.infer<typeof InputAngka>;

export const SoalAngka = z.object({
  id: z.string().min(1),
  pertanyaan: z.string().min(1).max(110),
  jawaban: z.number().int().min(0).max(MAKS_ANGKA),
  satuan: z.string().max(12).optional(),
  /** Tahun ditulis tanpa titik ribuan. */
  tahun: z.literal(true).optional(),
  sumber: z.string().optional(),
});
export type SoalAngka = z.infer<typeof SoalAngka>;

export const HasilAngka = z.object({
  jawaban: z.number(),
  tebakan: z.record(z.string(), z.object({ nilai: z.number(), poin: z.number(), urutan: z.number() })),
});

export const AngkaPublik = z.object({
  nomor: z.number(),
  total: z.number(),
  sisa: z.number(),
  pertanyaan: z.string(),
  satuan: z.string().optional(),
  tahun: z.literal(true).optional(),
  sudah: z.array(z.string()),
  /** Baru ada setelah ronde selesai. */
  hasil: HasilAngka.nullable(),
});
export type AngkaPublik = z.infer<typeof AngkaPublik>;

export const tulisAngka = (n: number, { satuan, tahun }: { satuan?: string | undefined; tahun?: true | undefined }) =>
  `${tahun ? n : n.toLocaleString('id-ID')}${satuan ? ` ${satuan}` : ''}`;
