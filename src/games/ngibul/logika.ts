import { z } from 'zod';
import { buatId } from '../../core/kode';
import { acakDaftar, tambahSkor, TENGGANG_JARINGAN } from '../alat';
import type { Konteks, LogikaGame } from '../tipe';
import { PASANGAN_KATA } from './kata';
import { InputNgibul, OpsiNgibul, type NgibulPublik } from './tipe';

export const WAKTU_VOTING = 30_000;
export const POIN_TEBAK = 500;
export const POIN_LOLOS = 1000;

const StateNgibul = z.object({
  sesi: z.string(),
  waktu: z.number(),
  /** Kata bersama lalu kata pengibul, satu pasang per ronde. */
  pasangan: z.array(z.tuple([z.string(), z.string()])).min(1),
  indeks: z.number(),
  tahap: z.enum(['ronde', 'hasil', 'juara']),
  langkah: z.enum(['petunjuk', 'voting']),
  mulaiPada: z.number(),
  peserta: z.array(z.string()),
  giliran: z.number(),
  ngibul: z.string(),
  suara: z.record(z.string(), z.string()),
  tertangkap: z.boolean(),
  poin: z.record(z.string(), z.number()),
  skor: z.record(z.string(), z.number()),
});
export type StateNgibul = z.infer<typeof StateNgibul>;

export function buatLogikaNgibul(
  daftar: readonly (readonly [string, string])[],
  acak: () => number = Math.random,
): LogikaGame<StateNgibul, InputNgibul, OpsiNgibul> {
  const bukaRonde = (s: StateNgibul, indeks: number, { kini, hadir }: Konteks): StateNgibul => {
    if (indeks >= s.pasangan.length) return { ...s, tahap: 'juara' };
    const peserta = hadir.length ? acakDaftar(hadir, acak) : s.peserta;
    return {
      ...s, indeks, peserta, tahap: 'ronde', langkah: 'petunjuk', mulaiPada: kini, giliran: 0,
      ngibul: peserta[Math.floor(acak() * peserta.length)]!, suara: {}, tertangkap: false, poin: {},
    };
  };

  /** Pemain yang sedang terputus dilewati. */
  const majuGiliran = (s: StateNgibul, { kini, hadir }: Konteks): StateNgibul => {
    const berikut = s.peserta.findIndex((id, i) => i > s.giliran && hadir.includes(id));
    return berikut < 0 ? { ...s, langkah: 'voting', mulaiPada: kini } : { ...s, giliran: berikut, mulaiPada: kini };
  };

  const semuaMemilih = (s: StateNgibul, hadir: readonly string[]) => {
    const pemilih = s.peserta.filter((id) => hadir.includes(id));
    return pemilih.length > 0 && pemilih.every((id) => Object.hasOwn(s.suara, id));
  };

  /** Pengibul tertangkap kalau suaranya paling banyak sendirian. Seri berarti lolos. */
  const tutupRonde = (s: StateNgibul): StateNgibul => {
    const jumlah = new Map<string, number>();
    for (const target of Object.values(s.suara)) jumlah.set(target, (jumlah.get(target) ?? 0) + 1);
    const kena = jumlah.get(s.ngibul) ?? 0;
    const tertangkap = kena > 0 && [...jumlah].every(([id, n]) => id === s.ngibul || n < kena);
    const poin = Object.fromEntries(Object.entries(s.suara).filter(([, t]) => t === s.ngibul).map(([id]) => [id, POIN_TEBAK]));
    if (!tertangkap) poin[s.ngibul] = POIN_LOLOS;
    return { ...s, tahap: 'hasil', tertangkap, poin, skor: tambahSkor(s.skor, poin) };
  };

  const durasi = (s: StateNgibul) => (s.langkah === 'petunjuk' ? s.waktu : WAKTU_VOTING);

  return {
    id: 'ngibul',
    minPemain: 4,
    opsiSchema: OpsiNgibul,
    inputSchema: InputNgibul,
    stateSchema: StateNgibul,
    infoPengaturan: () => null,

    init(opsi, konteks) {
      const pasangan = acakDaftar(daftar, acak)
        .slice(0, opsi.jumlah)
        .map(([a, b]): [string, string] => (acak() < 0.5 ? [a, b] : [b, a]));
      if (pasangan.length === 0 || konteks.hadir.length === 0) return null;
      const kosong: StateNgibul = {
        sesi: buatId(), waktu: opsi.waktu * 1000, pasangan, indeks: 0, tahap: 'ronde', langkah: 'petunjuk', mulaiPada: 0,
        peserta: [], giliran: 0, ngibul: '', suara: {}, tertangkap: false, poin: {}, skor: {},
      };
      return bukaRonde(kosong, 0, konteks);
    },

    reduce(s, ev, konteks) {
      const { kini, hadir } = konteks;
      if (s.tahap === 'juara') return s;
      // Voting yang belum selesai tidak dihitung.
      if (ev.jenis === 'akhiri') return { ...s, tahap: 'juara' };
      if (s.tahap === 'hasil') return ev.jenis === 'lanjut' ? bukaRonde(s, s.indeks + 1, konteks) : s;

      const lewat = kini - s.mulaiPada;
      switch (ev.jenis) {
        case 'lewati':
          return bukaRonde(s, s.indeks + 1, konteks);
        case 'geser':
          return { ...s, mulaiPada: s.mulaiPada + ev.ms };
        case 'input': {
          if (ev.input.jenis === 'selesai') {
            return s.langkah === 'petunjuk' && ev.playerId === s.peserta[s.giliran] ? majuGiliran(s, konteks) : s;
          }
          const { target } = ev.input;
          const sah = s.langkah === 'voting' && s.peserta.includes(ev.playerId) && s.peserta.includes(target) && target !== ev.playerId;
          if (!sah || Object.hasOwn(s.suara, ev.playerId) || lewat > WAKTU_VOTING + TENGGANG_JARINGAN) return s;
          const baru = { ...s, suara: { ...s.suara, [ev.playerId]: target } };
          return semuaMemilih(baru, hadir) ? tutupRonde(baru) : baru;
        }
        case 'detak':
          if (s.langkah === 'petunjuk') {
            return lewat > s.waktu || !hadir.includes(s.peserta[s.giliran]!) ? majuGiliran(s, konteks) : s;
          }
          return lewat > WAKTU_VOTING + TENGGANG_JARINGAN || semuaMemilih(s, hadir) ? tutupRonde(s) : s;
        default:
          return s;
      }
    },

    tahap: (s) => s.tahap,
    roundId: (s) => `${s.sesi}:${s.indeks}`,
    langkah: (s) => `${s.langkah}:${s.giliran}`,
    skor: (s) => s.skor,

    rahasia(s) {
      const [kata, kataNgibul] = s.pasangan[s.indeks]!;
      return s.tahap === 'ronde' ? Object.fromEntries(s.peserta.map((id) => [id, { kata: id === s.ngibul ? kataNgibul : kata }])) : {};
    },

    publicState(s, { kini }): NgibulPublik {
      const [kata, kataNgibul] = s.pasangan[s.indeks]!;
      // Kalau ronde diakhiri di tengah jalan, pengibulnya tetap tidak dibuka.
      const selesai = s.tahap === 'hasil';
      return {
        nomor: s.indeks + 1,
        total: s.pasangan.length,
        sisa: Math.max(0, s.mulaiPada + durasi(s) - kini),
        langkah: s.langkah,
        peserta: s.peserta,
        giliran: s.langkah === 'petunjuk' ? s.peserta[s.giliran]! : null,
        sudah: Object.keys(s.suara),
        hasil: selesai ? { ngibul: s.ngibul, kata, kataNgibul, tertangkap: s.tertangkap, suara: s.suara, poin: s.poin } : null,
      };
    },
  };
}

export const logikaNgibul = buatLogikaNgibul(PASANGAN_KATA);
