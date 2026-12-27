import { z } from 'zod';
import { buatId } from '../../core/kode';
import type { LogikaGame } from '../tipe';
import { BANK, hitungTersedia } from './bank';
import { kunciKategori, namaKategori } from './kategori';
import { acakDaftar, hitungPoin, nilai, publikkan, siapkan, SoalTampil, teksKunci, type Soal } from './soal';
import { Jawaban, OpsiKuis, type KuisPublik } from './tipe';

/** Jawaban yang dikirim di detik terakhir masih punya waktu menempuh jaringan. */
export const TENGGANG_JARINGAN = 800;

const StateKuis = z.object({
  sesi: z.string(),
  kategori: z.string(),
  durasi: z.number(),
  soal: z.array(SoalTampil).min(1),
  indeks: z.number(),
  tahap: z.enum(['ronde', 'hasil', 'juara']),
  mulaiPada: z.number(),
  jawaban: z.record(z.string(), z.object({ ketepatan: z.number(), poin: z.number() })),
  skor: z.record(z.string(), z.number()),
});
export type StateKuis = z.infer<typeof StateKuis>;

export function buatLogikaKuis(bank: readonly Soal[], acak: () => number = Math.random): LogikaGame<StateKuis, Jawaban, OpsiKuis> {
  /** `mulaiPada` 0 berarti belum mulai; detak pertama yang mengisinya. */
  const bukaRonde = (s: StateKuis, indeks: number, kini: number): StateKuis =>
    indeks < s.soal.length
      ? { ...s, indeks, tahap: 'ronde', mulaiPada: kini, jawaban: {} }
      : { ...s, tahap: 'juara' };

  const tutupRonde = (s: StateKuis): StateKuis => {
    const skor = { ...s.skor };
    for (const [id, j] of Object.entries(s.jawaban)) skor[id] = (skor[id] ?? 0) + j.poin;
    return { ...s, tahap: 'hasil', skor };
  };

  return {
    id: 'kuis',
    minPemain: 1,
    opsiSchema: OpsiKuis,
    inputSchema: Jawaban,
    stateSchema: StateKuis,
    infoPengaturan: () => ({ tersedia: hitungTersedia(bank) }),

    init(opsi) {
      const kunci = kunciKategori(opsi);
      const dipakai = acakDaftar(bank.filter((s) => kunciKategori(s) === kunci), acak).slice(0, opsi.jumlah);
      if (dipakai.length === 0) return null;
      return {
        sesi: buatId(),
        kategori: namaKategori(opsi),
        durasi: opsi.waktu * 1000,
        soal: dipakai.map((s) => siapkan(s, acak)),
        indeks: 0,
        tahap: 'ronde',
        mulaiPada: 0,
        jawaban: {},
        skor: {},
      };
    },

    reduce(s, ev, { kini, hadir }) {
      if (s.tahap === 'juara') return s;
      if (ev.jenis === 'akhiri') return { ...(s.tahap === 'ronde' ? tutupRonde(s) : s), tahap: 'juara' };
      if (s.tahap === 'hasil') return ev.jenis === 'lanjut' ? bukaRonde(s, s.indeks + 1, kini) : s;

      switch (ev.jenis) {
        case 'lewati':
          return bukaRonde(s, s.indeks + 1, kini);
        case 'geser':
          return s.mulaiPada ? { ...s, mulaiPada: s.mulaiPada + ev.ms } : s;
        case 'input': {
          if (Object.hasOwn(s.jawaban, ev.playerId) || !s.mulaiPada) return s;
          const lewat = kini - s.mulaiPada;
          if (lewat > s.durasi + TENGGANG_JARINGAN) return s;
          const ketepatan = nilai(s.soal[s.indeks]!, ev.input);
          if (ketepatan === null) return s;
          const poin = hitungPoin(ketepatan, s.durasi - lewat, s.durasi);
          const baru = { ...s, jawaban: { ...s.jawaban, [ev.playerId]: { ketepatan, poin } } };
          return hadir.every((id) => Object.hasOwn(baru.jawaban, id)) ? tutupRonde(baru) : baru;
        }
        case 'detak': {
          if (!s.mulaiPada) return { ...s, mulaiPada: kini };
          const semua = hadir.length > 0 && hadir.every((id) => Object.hasOwn(s.jawaban, id));
          return semua || kini - s.mulaiPada > s.durasi + TENGGANG_JARINGAN ? tutupRonde(s) : s;
        }
        default:
          return s;
      }
    },

    tahap: (s) => s.tahap,
    roundId: (s) => `${s.sesi}:${s.indeks}`,
    skor: (s) => s.skor,

    publicState(s, { kini }): KuisPublik {
      const tampil = s.soal[s.indeks]!;
      const selesai = s.tahap !== 'ronde';
      return {
        nomor: s.indeks + 1,
        total: s.soal.length,
        durasi: s.durasi,
        sisa: Math.max(0, s.mulaiPada ? s.mulaiPada + s.durasi - kini : s.durasi),
        soal: publikkan(tampil),
        sudah: Object.keys(s.jawaban),
        kunci: selesai ? teksKunci(tampil.soal) : null,
        hasil: selesai ? s.jawaban : {},
      };
    },
  };
}

export const logikaKuis = buatLogikaKuis(BANK);
