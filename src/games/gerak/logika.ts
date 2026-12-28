import { z, type ZodType } from 'zod';
import { buatId } from '../../core/kode';
import { tambahSkor } from '../alat';
import type { Konteks, LogikaGame } from '../tipe';
import { OpsiArena, type ArenaPublik } from './tipe';

export const HITUNG_MUNDUR = 5_000;
/** Laporan terakhir dari arena masih ditunggu sebentar setelah waktu habis. */
export const TUNGGU_LAPORAN = 400;

export interface StateArena<L> {
  sesi: string;
  jumlah: number;
  indeks: number;
  tahap: 'ronde' | 'hasil' | 'juara';
  langkah: 'siap' | 'main';
  mulaiPada: number;
  durasi: number;
  durasiPenuh: number;
  peserta: string[];
  tim: string[][] | null;
  skorTim: number[] | null;
  /** Keadaan arena yang perlu selamat dari refresh laptop. */
  laporan: L;
  poin: Record<string, number>;
  skor: Record<string, number>;
}

/**
 * Yang berbeda di tiap game joystick. Gerakannya dihitung arena di laptop 60 kali per detik;
 * logika ini hanya mengurus ronde, waktu, dan poin dari laporan arena.
 */
export interface AturanArena<L> {
  id: string;
  minPemain: number;
  waktu: readonly number[];
  laporanSchema: ZodType<L>;
  laporanAwal(peserta: readonly string[], tim: readonly string[][] | null, acak: () => number): L;
  /** Lama ronde dalam detik. Bawaan: `opsi.waktu`. */
  durasi?(opsi: OpsiArena): number;
  bagiTim?(hadir: readonly string[], opsi: OpsiArena, acak: () => number): string[][];
  /** Ronde selesai sebelum waktunya. */
  usai(laporan: L, s: Pick<StateArena<L>, 'peserta' | 'tim'>): boolean;
  /** Waktu ronde bisa dipendekkan di tengah jalan, dalam ms. */
  durasiBaru?(laporan: L, durasi: number): number;
  /** Poin per pemain, atau per tim kalau gamenya per tim. */
  nilai(laporan: L, s: Pick<StateArena<L>, 'peserta' | 'tim'>): Record<string, number> | number[];
  gugur?(laporan: L): string[];
  /** Pemain yang datang di tengah ronde langsung ikut. */
  ikutDiTengah: boolean;
}

export function buatLogikaArena<L>(aturan: AturanArena<L>, acak: () => number = Math.random): LogikaGame<StateArena<L>, never, OpsiArena> {
  type S = StateArena<L>;
  const stateSchema = z.object({
    sesi: z.string(), jumlah: z.number(), indeks: z.number(), tahap: z.enum(['ronde', 'hasil', 'juara']), langkah: z.enum(['siap', 'main']),
    mulaiPada: z.number(), durasi: z.number(), durasiPenuh: z.number(), peserta: z.array(z.string()), tim: z.array(z.array(z.string())).nullable(),
    skorTim: z.array(z.number()).nullable(), laporan: aturan.laporanSchema, poin: z.record(z.string(), z.number()), skor: z.record(z.string(), z.number()),
  }) as unknown as ZodType<S>;

  const bukaRonde = (s: S, indeks: number, { kini, hadir }: Konteks): S => {
    if (indeks >= s.jumlah) return { ...s, tahap: 'juara' };
    const peserta = hadir.length ? [...hadir] : s.peserta;
    return {
      ...s, indeks, peserta, tahap: 'ronde', langkah: 'siap', mulaiPada: kini + HITUNG_MUNDUR, durasi: s.durasiPenuh, poin: {},
      laporan: aturan.laporanAwal(peserta, s.tim, acak),
    };
  };

  const tutupRonde = (s: S): S => {
    const nilai = aturan.nilai(s.laporan, s);
    if (!Array.isArray(nilai)) return { ...s, tahap: 'hasil', poin: nilai, skor: tambahSkor(s.skor, nilai) };
    const poin = Object.fromEntries((s.tim ?? []).flatMap((anggota, t) => anggota.map((id) => [id, nilai[t] ?? 0])));
    return { ...s, tahap: 'hasil', poin, skor: tambahSkor(s.skor, poin), skorTim: (s.skorTim ?? []).map((n, t) => n + (nilai[t] ?? 0)) };
  };

  const tampungBaru = (s: S, hadir: readonly string[]): S => {
    const baru = aturan.ikutDiTengah ? hadir.filter((id) => !s.peserta.includes(id)) : [];
    if (baru.length === 0) return s;
    return { ...s, peserta: [...s.peserta, ...baru] };
  };

  /** Setiap yang hadir punya tim, termasuk yang baru datang. */
  const lengkapiTim = (s: S, hadir: readonly string[]): S => {
    if (!s.tim) return s;
    const baru = hadir.filter((id) => !s.tim!.some((t) => t.includes(id)));
    if (baru.length === 0) return s;
    const tim = s.tim.map((t) => [...t]);
    const isi = (t: readonly string[]) => t.filter((id) => hadir.includes(id)).length;
    for (const id of baru) tim.reduce((a, b) => (isi(b) < isi(a) ? b : a)).push(id);
    return { ...s, tim };
  };

  return {
    id: aturan.id,
    minPemain: aturan.minPemain,
    opsiSchema: OpsiArena.refine((o) => aturan.waktu.includes(o.waktu)),
    // Joystick tidak lewat sini, lihat `core/gerak.ts`.
    inputSchema: z.never(),
    stateSchema,
    infoPengaturan: () => null,

    init(opsi, konteks) {
      if (konteks.hadir.length === 0) return null;
      const tim = aturan.bagiTim?.(konteks.hadir, opsi, acak) ?? null;
      return bukaRonde(
        {
          sesi: buatId(), jumlah: opsi.jumlah, indeks: 0, tahap: 'ronde', langkah: 'siap', mulaiPada: 0,
          durasi: 0, durasiPenuh: (aturan.durasi?.(opsi) ?? opsi.waktu) * 1000, peserta: [], tim, skorTim: tim?.map(() => 0) ?? null,
          laporan: aturan.laporanAwal(konteks.hadir, tim, acak), poin: {}, skor: {},
        },
        0, konteks,
      );
    },

    reduce(s, ev, konteks) {
      const { kini, hadir } = konteks;
      if (s.tahap === 'juara') return s;
      // Ronde yang belum selesai tidak dihitung.
      if (ev.jenis === 'akhiri') return { ...s, tahap: 'juara' };
      if (s.tahap === 'hasil') return ev.jenis === 'lanjut' ? bukaRonde(lengkapiTim(s, hadir), s.indeks + 1, konteks) : s;

      switch (ev.jenis) {
        case 'lewati':
          return bukaRonde(lengkapiTim(s, hadir), s.indeks + 1, konteks);
        case 'geser':
          return { ...s, mulaiPada: s.mulaiPada + ev.ms };
        case 'laporan': {
          const baca = aturan.laporanSchema.safeParse(ev.laporan);
          if (!baca.success || s.langkah === 'siap') return s;
          const baru = { ...s, laporan: baca.data, durasi: aturan.durasiBaru?.(baca.data, s.durasi) ?? s.durasi };
          return aturan.usai(baru.laporan, baru) ? tutupRonde(baru) : baru;
        }
        case 'detak': {
          const baru = lengkapiTim(tampungBaru(s, hadir), hadir);
          const lewat = kini - s.mulaiPada;
          if (lewat < 0) return baru;
          if (s.langkah === 'siap') return { ...baru, langkah: 'main' };
          return lewat >= s.durasi + TUNGGU_LAPORAN || aturan.usai(s.laporan, s) ? tutupRonde(baru) : baru;
        }
        default:
          return s;
      }
    },

    tahap: (s) => s.tahap,
    roundId: (s) => `${s.sesi}:${s.indeks}`,
    langkah: (s) => `${s.langkah}:${s.durasi}`,
    skor: (s) => s.skor,

    publicState: (s, { kini }): ArenaPublik => ({
      nomor: s.indeks + 1,
      total: s.jumlah,
      sisa: Math.max(0, s.mulaiPada + (s.langkah === 'siap' ? 0 : s.durasi) - kini),
      durasi: s.durasi,
      langkah: s.langkah,
      peserta: s.peserta,
      gugur: aturan.gugur?.(s.laporan) ?? [],
      tim: s.tim,
      skorTim: s.skorTim,
      hasil: s.tahap === 'ronde' ? null : s.poin,
    }),
  };
}
