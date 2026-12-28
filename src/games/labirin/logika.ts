import { z } from 'zod';
import { acakDaftar } from '../alat';
import { POIN_URUTAN } from '../bahtera/logika';
import { buatLogikaArena } from '../gerak/logika';
import { TIM_LABIRIN } from '../gerak/tipe';
import { buatLabirin } from './simulasi';

/** Poin per tim menurut jarak yang ditempuh. Yang belum bergerak tidak mendapat poin. */
export function nilaiJarak(jarak: readonly number[]) {
  // Penjumlahan pecahan bisa meleset sangat kecil, padahal jaraknya seri.
  const bulat = jarak.map((j) => Math.round(j * 1000));
  return bulat.map((j) => (j > 0 ? POIN_URUTAN[bulat.filter((lain) => lain > j).length]! : 0));
}

export const DURASI_LABIRIN = 90;
/** Setelah tim pertama sampai, yang lain masih punya waktu sebanyak ini. */
export const SISA_SETELAH_FINIS = 15_000;

export const LaporanLabirin = z.object({
  benih: z.number(),
  bola: z.array(z.tuple([z.number(), z.number()])),
  /** Jumlah petak tersisa ke tujuan per tim. */
  jauh: z.array(z.number()),
  /** Waktu sampai dalam ms, null kalau belum. */
  finis: z.array(z.number().nullable()),
});
export type LaporanLabirin = z.infer<typeof LaporanLabirin>;

export const buatLogikaLabirin = (acak?: () => number) =>
  buatLogikaArena<LaporanLabirin>({
    id: 'labirin',
    minPemain: 4,
    waktu: TIM_LABIRIN,
    laporanSchema: LaporanLabirin,
    laporanAwal(_, tim, acakan) {
      const benih = Math.floor(acakan() * 2 ** 31);
      const jauh = buatLabirin(benih).jauh[0]!;
      const semua = tim ?? [];
      return { benih, bola: semua.map(() => [0.5, 0.5]), jauh: semua.map(() => jauh), finis: semua.map(() => null) };
    },
    durasi: () => DURASI_LABIRIN,
    /** Tiap tim paling sedikit dua orang, kecuali saat mencoba sendirian. */
    bagiTim(hadir, { waktu }, acakan) {
      const tim: string[][] = Array.from({ length: Math.max(1, Math.min(waktu, Math.floor(hadir.length / 2))) }, () => []);
      acakDaftar(hadir, acakan).forEach((id, i) => tim[i % tim.length]!.push(id));
      return tim;
    },
    usai: ({ finis }) => finis.every((f) => f !== null),
    durasiBaru({ finis }, durasi) {
      const sampai = finis.filter((f) => f !== null);
      return sampai.length ? Math.min(durasi, Math.min(...sampai) + SISA_SETELAH_FINIS) : durasi;
    },
    nilai({ benih, jauh, finis }) {
      const awal = buatLabirin(benih).jauh[0]!;
      return nilaiJarak(jauh.map((j, t) => (finis[t] != null ? 1_000_000 - finis[t]! : awal - j)));
    },
    ikutDiTengah: true,
  }, acak);

export const logikaLabirin = buatLogikaLabirin();
