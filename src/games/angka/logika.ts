import { z } from 'zod';
import { buatId } from '../../core/kode';
import { acakDaftar, tambahSkor, TENGGANG_JARINGAN } from '../alat';
import type { LogikaGame } from '../tipe';
import mentah from './soal.json';
import { HasilAngka, InputAngka, OpsiAngka, SoalAngka, type AngkaPublik } from './tipe';

/** Poin untuk jarak terdekat, kedua, dan ketiga. Jarak yang sama mendapat poin yang sama. */
export const POIN_JARAK = [1000, 600, 300] as const;

export const BANK_ANGKA = z.array(SoalAngka).parse(mentah);

const StateAngka = z.object({
  sesi: z.string(),
  durasi: z.number(),
  soal: z.array(SoalAngka).min(1),
  indeks: z.number(),
  tahap: z.enum(['ronde', 'hasil', 'juara']),
  mulaiPada: z.number(),
  tebakan: z.record(z.string(), z.number()),
  hasil: HasilAngka.shape.tebakan,
  skor: z.record(z.string(), z.number()),
});
export type StateAngka = z.infer<typeof StateAngka>;

export function nilaiTebakan(jawaban: number, tebakan: Readonly<Record<string, number>>): StateAngka['hasil'] {
  const jarak = [...new Set(Object.values(tebakan).map((n) => Math.abs(n - jawaban)))].sort((a, b) => a - b);
  return Object.fromEntries(
    Object.entries(tebakan).map(([id, nilai]) => {
      const urutan = jarak.indexOf(Math.abs(nilai - jawaban));
      return [id, { nilai, urutan: urutan + 1, poin: POIN_JARAK[urutan] ?? 0 }];
    }),
  );
}

export function buatLogikaAngka(bank: readonly SoalAngka[], acak: () => number = Math.random): LogikaGame<StateAngka, InputAngka, OpsiAngka> {
  const bukaRonde = (s: StateAngka, indeks: number, kini: number): StateAngka =>
    indeks < s.soal.length ? { ...s, indeks, tahap: 'ronde', mulaiPada: kini, tebakan: {}, hasil: {} } : { ...s, tahap: 'juara' };

  const tutupRonde = (s: StateAngka): StateAngka => {
    const hasil = nilaiTebakan(s.soal[s.indeks]!.jawaban, s.tebakan);
    const poin = Object.fromEntries(Object.entries(hasil).map(([id, h]) => [id, h.poin]));
    return { ...s, tahap: 'hasil', hasil, skor: tambahSkor(s.skor, poin) };
  };

  return {
    id: 'angka',
    minPemain: 2,
    opsiSchema: OpsiAngka,
    inputSchema: InputAngka,
    stateSchema: StateAngka,
    infoPengaturan: () => null,

    init(opsi, { kini }) {
      const soal = acakDaftar(bank, acak).slice(0, opsi.jumlah);
      if (soal.length === 0) return null;
      return { sesi: buatId(), durasi: opsi.waktu * 1000, soal, indeks: 0, tahap: 'ronde', mulaiPada: kini, tebakan: {}, hasil: {}, skor: {} };
    },

    reduce(s, ev, { kini, hadir }) {
      if (s.tahap === 'juara') return s;
      if (ev.jenis === 'akhiri') return { ...(s.tahap === 'ronde' ? tutupRonde(s) : s), tahap: 'juara' };
      if (s.tahap === 'hasil') return ev.jenis === 'lanjut' ? bukaRonde(s, s.indeks + 1, kini) : s;

      const habis = kini - s.mulaiPada > s.durasi + TENGGANG_JARINGAN;
      const lengkap = (t: StateAngka) => hadir.length > 0 && hadir.every((id) => Object.hasOwn(t.tebakan, id));
      switch (ev.jenis) {
        case 'lewati':
          return bukaRonde(s, s.indeks + 1, kini);
        case 'geser':
          return { ...s, mulaiPada: s.mulaiPada + ev.ms };
        case 'input': {
          if (habis || Object.hasOwn(s.tebakan, ev.playerId)) return s;
          const baru = { ...s, tebakan: { ...s.tebakan, [ev.playerId]: ev.input.nilai } };
          return lengkap(baru) ? tutupRonde(baru) : baru;
        }
        case 'detak':
          return habis || lengkap(s) ? tutupRonde(s) : s;
        default:
          return s;
      }
    },

    tahap: (s) => s.tahap,
    roundId: (s) => `${s.sesi}:${s.indeks}`,
    skor: (s) => s.skor,

    publicState(s, { kini }): AngkaPublik {
      const soal = s.soal[s.indeks]!;
      return {
        nomor: s.indeks + 1,
        total: s.soal.length,
        sisa: Math.max(0, s.mulaiPada + s.durasi - kini),
        pertanyaan: soal.pertanyaan,
        ...(soal.satuan && { satuan: soal.satuan }),
        ...(soal.tahun && { tahun: soal.tahun }),
        sudah: Object.keys(s.tebakan),
        hasil: s.tahap === 'ronde' ? null : { jawaban: soal.jawaban, tebakan: s.hasil },
      };
    },
  };
}

export const logikaAngka = buatLogikaAngka(BANK_ANGKA);
