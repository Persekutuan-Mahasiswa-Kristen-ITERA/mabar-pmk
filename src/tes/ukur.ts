import { z } from 'zod';

/** Meniru joystick: 10 pesan per detik selama 8 detik. */
export const JEDA_PING = 100;
export const JUMLAH_PING = 80;

export const HasilUkur = z.object({
  /** Bolak-balik HP ke laptop, dalam ms. */
  tengah: z.number(),
  terburuk: z.number(),
  hilang: z.number(),
});
export type HasilUkur = z.infer<typeof HasilUkur>;

/** `bolakBalik` berisi waktu tiap pesan yang kembali. null kalau tidak ada yang kembali. */
export function ringkas(bolakBalik: readonly number[], dikirim: number): HasilUkur | null {
  if (bolakBalik.length === 0) return null;
  const urut = [...bolakBalik].sort((a, b) => a - b);
  const di = (bagian: number) => Math.round(urut[Math.min(urut.length - 1, Math.floor(urut.length * bagian))]!);
  return { tengah: di(0.5), terburuk: di(0.95), hilang: Math.round(((dikirim - urut.length) / dikirim) * 100) };
}

export type Nilai = 'lancar' | 'lumayan' | 'tersendat';
export const nilai = ({ tengah, terburuk, hilang }: HasilUkur): Nilai =>
  tengah <= 60 && terburuk <= 150 && hilang <= 5 ? 'lancar' : tengah <= 120 && terburuk <= 300 && hilang <= 15 ? 'lumayan' : 'tersendat';

export const KATA_NILAI: Record<Nilai, string> = {
  lancar: 'Lancar untuk joystick',
  lumayan: 'Bisa dipakai, kadang terasa lambat',
  tersendat: 'Tersambung, tapi tersendat',
};
export const rincian = (h: HasilUkur) => `Jeda ${h.tengah} ms, terburuk ${h.terburuk} ms, hilang ${h.hilang}%`;
