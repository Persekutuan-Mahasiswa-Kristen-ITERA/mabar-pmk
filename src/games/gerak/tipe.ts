import { z } from 'zod';

export const OpsiArena = z.object({ jumlah: z.union([z.literal(1), z.literal(3), z.literal(5)]), waktu: z.number().int() });
export type OpsiArena = z.infer<typeof OpsiArena>;

export const JUMLAH_RONDE = [1, 3, 5] as const;
export const WAKTU_ARENA = [30, 45, 60] as const;
export const TIM_LABIRIN = [2, 3, 4] as const;

export const ArenaPublik = z.object({
  nomor: z.number(),
  total: z.number(),
  sisa: z.number(),
  /** Bisa memendek di tengah ronde. */
  durasi: z.number(),
  langkah: z.enum(['siap', 'main']),
  peserta: z.array(z.string()),
  /** Yang sudah keluar dari ronde ini. */
  gugur: z.array(z.string()),
  /** Hanya untuk game per tim. */
  tim: z.array(z.array(z.string())).nullable(),
  skorTim: z.array(z.number()).nullable(),
  /** Poin ronde per pemain, baru ada setelah ronde selesai. */
  hasil: z.record(z.string(), z.number()).nullable(),
});
export type ArenaPublik = z.infer<typeof ArenaPublik>;
