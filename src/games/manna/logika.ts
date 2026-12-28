import { z } from 'zod';
import { buatLogikaArena } from '../gerak/logika';
import { WAKTU_ARENA } from '../gerak/tipe';

export const LaporanManna = z.object({ poin: z.record(z.string(), z.number()) });
export type LaporanManna = z.infer<typeof LaporanManna>;

export const buatLogikaManna = (acak?: () => number) =>
  buatLogikaArena<LaporanManna>({
    id: 'manna',
    minPemain: 2,
    waktu: WAKTU_ARENA,
    laporanSchema: LaporanManna,
    laporanAwal: () => ({ poin: {} }),
    usai: () => false,
    nilai: (l, { peserta }) => Object.fromEntries(peserta.map((id) => [id, l.poin[id] ?? 0])),
    ikutDiTengah: true,
  }, acak);

export const logikaManna = buatLogikaManna();
