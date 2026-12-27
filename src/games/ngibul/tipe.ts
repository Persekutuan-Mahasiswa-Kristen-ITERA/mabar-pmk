import { z } from 'zod';

export const JUMLAH_RONDE = [1, 3, 5] as const;
export const WAKTU_PETUNJUK = [15, 20, 30] as const;

export const OpsiNgibul = z.object({
  jumlah: z.union(JUMLAH_RONDE.map((n) => z.literal(n))),
  waktu: z.union(WAKTU_PETUNJUK.map((n) => z.literal(n))),
});
export type OpsiNgibul = z.infer<typeof OpsiNgibul>;

export const InputNgibul = z.discriminatedUnion('jenis', [
  /** Dari pemain yang sedang memberi petunjuk. */
  z.object({ jenis: z.literal('selesai') }),
  z.object({ jenis: z.literal('suara'), target: z.string().max(64) }),
]);
export type InputNgibul = z.infer<typeof InputNgibul>;

export const HasilNgibul = z.object({
  ngibul: z.string(),
  kata: z.string(),
  kataNgibul: z.string(),
  tertangkap: z.boolean(),
  /** id pemilih → id yang dipilih */
  suara: z.record(z.string(), z.string()),
  poin: z.record(z.string(), z.number()),
});

export const NgibulPublik = z.object({
  nomor: z.number(),
  total: z.number(),
  sisa: z.number(),
  langkah: z.enum(['petunjuk', 'voting']),
  /** Urut giliran bicara. */
  peserta: z.array(z.string()),
  giliran: z.string().nullable(),
  sudah: z.array(z.string()),
  /** Baru ada setelah voting selesai. */
  hasil: HasilNgibul.nullable(),
});
export type NgibulPublik = z.infer<typeof NgibulPublik>;

/** Pengibul tidak diberi tahu bahwa katanya berbeda. */
export const RahasiaNgibul = z.object({ kata: z.string() });
