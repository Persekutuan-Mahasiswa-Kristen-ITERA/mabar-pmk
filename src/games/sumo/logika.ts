import { z } from 'zod';
import { buatLogikaArena } from '../gerak/logika';
import { WAKTU_ARENA } from '../gerak/tipe';

/** Urut dari yang paling dulu jatuh. Yang jatuh bersamaan ada di kelompok yang sama. */
export const LaporanSumo = z.object({ jatuh: z.array(z.array(z.string())) });
export type LaporanSumo = z.infer<typeof LaporanSumo>;

/** Yang bertahan paling lama dapat 1000, yang pertama jatuh 0, sisanya dibagi rata di antaranya. */
export function nilaiSumo({ jatuh }: LaporanSumo, peserta: readonly string[]): Record<string, number> {
  const bertahan = peserta.filter((id) => !jatuh.flat().includes(id));
  const kelompok = [bertahan, ...[...jatuh].reverse()].filter((k) => k.length > 0);
  const poin: Record<string, number> = {};
  let urutan = 1;
  for (const k of kelompok) {
    for (const id of k) if (peserta.includes(id)) poin[id] = peserta.length > 1 ? Math.round((1000 * (peserta.length - urutan)) / (peserta.length - 1)) : 1000;
    urutan += k.length;
  }
  return poin;
}

export const buatLogikaSumo = (acak?: () => number) =>
  buatLogikaArena<LaporanSumo>({
    id: 'sumo',
    minPemain: 2,
    waktu: WAKTU_ARENA,
    laporanSchema: LaporanSumo,
    laporanAwal: () => ({ jatuh: [] }),
    usai: ({ jatuh }, { peserta }) => peserta.length - jatuh.flat().length <= (peserta.length > 1 ? 1 : 0),
    nilai: (l, { peserta }) => nilaiSumo(l, peserta),
    gugur: ({ jatuh }) => jatuh.flat(),
    ikutDiTengah: false,
  }, acak);

export const logikaSumo = buatLogikaSumo();
