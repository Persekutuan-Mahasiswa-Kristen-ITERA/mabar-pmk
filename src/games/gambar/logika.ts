import { z } from 'zod';
import { buatId } from '../../core/kode';
import { acakDaftar, hitungPoin, normalkan, tambahSkor, TENGGANG_JARINGAN } from '../alat';
import type { Konteks, LogikaGame } from '../tipe';
import { KATA_GAMBAR, SINONIM } from './kata';
import { InputGambar, OpsiGambar, type GambarPublik } from './tipe';

/** Penggambar mendapat paling banyak segini, sesuai bagian penebak yang berhasil. */
export const POIN_PENGGAMBAR = 1000;
/** Batas aman ukuran snapshot; menggambar 90 detik tanpa henti masih jauh di bawahnya. */
const MAKS_ANGKA_GAMBAR = 24_000;
const MAKS_TEBAKAN_TAMPIL = 6;

const StateGambar = z.object({
  sesi: z.string(),
  durasi: z.number(),
  kata: z.array(z.string()).min(1),
  indeks: z.number(),
  tahap: z.enum(['ronde', 'hasil', 'juara']),
  mulaiPada: z.number(),
  penggambar: z.string(),
  /** Berapa kali tiap pemain sudah menggambar, supaya gilirannya rata. */
  pernah: z.record(z.string(), z.number()),
  gambar: z.array(z.array(z.number())),
  benar: z.record(z.string(), z.number()),
  jumlahTebak: z.record(z.string(), z.number()),
  /** Tebakan salah terbaru, hanya untuk layar laptop. `teks` null: hampir benar, isinya dirahasiakan. */
  tebakan: z.array(z.object({ id: z.string(), teks: z.string().nullable() })),
  poin: z.record(z.string(), z.number()),
  skor: z.record(z.string(), z.number()),
});
export type StateGambar = z.infer<typeof StateGambar>;

/** "kupu kupu", "kupukupu", dan "Kupu-kupu" dianggap sama. */
const rapat = (teks: string) => normalkan(teks).replaceAll(' ', '');

const semuaNama = (kata: string) => [kata, ...(SINONIM[kata] ?? [])].map(rapat);

export function buatLogikaGambar(daftarKata: readonly string[], acak: () => number = Math.random): LogikaGame<StateGambar, InputGambar, OpsiGambar> {
  const bukaRonde = (s: StateGambar, indeks: number, { kini, hadir }: Konteks): StateGambar => {
    if (indeks >= s.kata.length) return { ...s, tahap: 'juara' };
    const calon = acakDaftar(hadir, acak).sort((a, b) => (s.pernah[a] ?? 0) - (s.pernah[b] ?? 0));
    const penggambar = calon[0] ?? s.penggambar;
    return {
      ...s, indeks, penggambar, tahap: 'ronde', mulaiPada: kini,
      pernah: { ...s.pernah, [penggambar]: (s.pernah[penggambar] ?? 0) + 1 },
      gambar: [], benar: {}, jumlahTebak: {}, tebakan: [], poin: {},
    };
  };

  const penebak = (s: StateGambar, hadir: readonly string[]) => hadir.filter((id) => id !== s.penggambar);

  const tutupRonde = (s: StateGambar, hadir: readonly string[]): StateGambar => {
    const kena = Object.keys(s.benar).length;
    const semua = new Set([...penebak(s, hadir), ...Object.keys(s.benar)]).size;
    const poin = { ...s.benar, ...(kena ? { [s.penggambar]: Math.round((POIN_PENGGAMBAR * kena) / semua) } : {}) };
    return { ...s, tahap: 'hasil', poin, skor: tambahSkor(s.skor, poin) };
  };

  const semuaKena = (s: StateGambar, hadir: readonly string[]) => {
    const daftar = penebak(s, hadir);
    return daftar.length > 0 && daftar.every((id) => Object.hasOwn(s.benar, id));
  };

  const terimaTebakan = (s: StateGambar, id: string, teks: string, { kini, hadir }: Konteks): StateGambar => {
    if (id === s.penggambar || Object.hasOwn(s.benar, id)) return s;
    const jumlahTebak = { ...s.jumlahTebak, [id]: (s.jumlahTebak[id] ?? 0) + 1 };
    const nama = semuaNama(s.kata[s.indeks]!);
    if (!nama.includes(rapat(teks))) {
      // "gambar ular" belum tepat, tapi kalau ditampilkan jawabannya terbuka untuk semua.
      const membocorkan = nama.some((n) => rapat(teks).includes(n));
      return { ...s, jumlahTebak, tebakan: [...s.tebakan, { id, teks: membocorkan ? null : teks }].slice(-MAKS_TEBAKAN_TAMPIL) };
    }
    const poin = hitungPoin(1, s.durasi - (kini - s.mulaiPada), s.durasi);
    const baru = { ...s, jumlahTebak, benar: { ...s.benar, [id]: poin } };
    return semuaKena(baru, hadir) ? tutupRonde(baru, hadir) : baru;
  };

  const gores = (s: StateGambar, potong: Extract<InputGambar, { jenis: 'gores' }>['potong']): StateGambar => {
    let isi = s.gambar.reduce((n, g) => n + g.length, 0);
    const gambar = [...s.gambar];
    for (const { baru, titik } of potong) {
      isi += titik.length;
      if (isi > MAKS_ANGKA_GAMBAR) break;
      if (baru || gambar.length === 0) gambar.push(titik);
      else gambar[gambar.length - 1] = [...gambar.at(-1)!, ...titik];
    }
    return { ...s, gambar };
  };

  return {
    id: 'gambar',
    minPemain: 3,
    opsiSchema: OpsiGambar,
    inputSchema: InputGambar,
    stateSchema: StateGambar,
    infoPengaturan: () => null,

    init(opsi, konteks) {
      const kata = acakDaftar(daftarKata, acak).slice(0, opsi.jumlah);
      if (kata.length === 0 || konteks.hadir.length === 0) return null;
      const kosong: StateGambar = {
        sesi: buatId(), durasi: opsi.waktu * 1000, kata, indeks: 0, tahap: 'ronde', mulaiPada: 0, penggambar: '',
        pernah: {}, gambar: [], benar: {}, jumlahTebak: {}, tebakan: [], poin: {}, skor: {},
      };
      return bukaRonde(kosong, 0, konteks);
    },

    reduce(s, ev, konteks) {
      const { kini, hadir } = konteks;
      if (s.tahap === 'juara') return s;
      if (ev.jenis === 'akhiri') return { ...(s.tahap === 'ronde' ? tutupRonde(s, hadir) : s), tahap: 'juara' };
      if (s.tahap === 'hasil') return ev.jenis === 'lanjut' ? bukaRonde(s, s.indeks + 1, konteks) : s;

      const habis = kini - s.mulaiPada > s.durasi + TENGGANG_JARINGAN;
      switch (ev.jenis) {
        case 'lewati':
          return bukaRonde(s, s.indeks + 1, konteks);
        case 'geser':
          return { ...s, mulaiPada: s.mulaiPada + ev.ms };
        case 'input':
          if (habis) return s;
          if (ev.input.jenis === 'tebak') return terimaTebakan(s, ev.playerId, ev.input.teks, konteks);
          if (ev.playerId !== s.penggambar) return s;
          return ev.input.jenis === 'hapus' ? { ...s, gambar: [] } : gores(s, ev.input.potong);
        case 'detak':
          // Tanpa penggambar tidak ada yang bisa ditebak.
          return habis || !hadir.includes(s.penggambar) || semuaKena(s, hadir) ? tutupRonde(s, hadir) : s;
        default:
          return s;
      }
    },

    tahap: (s) => s.tahap,
    roundId: (s) => `${s.sesi}:${s.indeks}`,
    skor: (s) => s.skor,
    rahasia: (s) => (s.tahap === 'ronde' ? { [s.penggambar]: { kata: s.kata[s.indeks]!, gambar: s.gambar } } : {}),

    publicState(s, { kini }): GambarPublik {
      const kata = s.kata[s.indeks]!;
      return {
        nomor: s.indeks + 1,
        total: s.kata.length,
        sisa: Math.max(0, s.mulaiPada + s.durasi - kini),
        penggambar: s.penggambar,
        panjang: panjangKata(kata),
        benar: Object.keys(s.benar),
        jumlahTebak: s.jumlahTebak,
        hasil: s.tahap === 'ronde' ? null : { kata, poin: s.poin },
      };
    },
  };
}

export const panjangKata = (kata: string) => kata.split(/[\s-]+/).map((k) => k.length);

export const logikaGambar = buatLogikaGambar(KATA_GAMBAR);
