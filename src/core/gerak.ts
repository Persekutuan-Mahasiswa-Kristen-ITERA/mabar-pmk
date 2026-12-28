import { z } from 'zod';

/** Arah joystick: `[ke, x, y]`. `ke` selalu naik (jam HP), x dan y dari -100 sampai 100. */
export const PesanGerak = z.tuple([z.number().int().nonnegative(), z.number().int().min(-100).max(100), z.number().int().min(-100).max(100)]);
export type PesanGerak = z.infer<typeof PesanGerak>;

/** Panjangnya paling besar 1. */
export interface Arah {
  x: number;
  y: number;
}
