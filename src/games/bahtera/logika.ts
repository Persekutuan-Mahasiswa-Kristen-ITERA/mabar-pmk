import { z } from 'zod';
import { buatId } from '../../core/kode';
import { acakDaftar, tambahSkor } from '../alat';
import type { LogikaGame } from '../tipe';
import { InputBahtera, OpsiBahtera, type BahteraPublik } from './tipe';

export const HITUNG_MUNDUR = 5_000;
export const WAKTU_BALAP = 40_000;
/** Garis finis, dalam rata-rata ketukan per anggota tim. */
export const JARAK_FINIS = 100;
/** HP mengirim tiap 1 detik, jadi tunggu satu putaran lagi supaya tim yang nyaris bersamaan dibandingkan dengan adil. */
export const TUNGGU_KIRIMAN = 1_500;
/** Dua jempol paling cepat sekitar 12–14 ketukan per detik. */
export const MAKS_KETUK_PER_DETIK = 15;
export const POIN_URUTAN = [1000, 600, 300, 100];

const StateBahtera = z.object({
  sesi: z.string(),
  jumlah: z.number(),
  indeks: z.number(),
  tahap: z.enum(['ronde', 'hasil', 'juara']),
  langkah: z.enum(['siap', 'balap']),
  /** Saat ketukan mulai dihitung, sesudah hitung mundur. */
  mulaiPada: z.number(),
  finisPada: z.number().nullable(),
  tim: z.array(z.array(z.string())).min(1),
  jarak: z.array(z.number()),
  ketukan: z.record(z.string(), z.object({ sesi: z.string(), total: z.number(), diterima: z.number() })),
  hasil: z.array(z.object({ urutan: z.number(), poin: z.number() })),
  skorTim: z.array(z.number()),
  skor: z.record(z.string(), z.number()),
});
export type StateBahtera = z.infer<typeof StateBahtera>;

export function nilaiBalapan(jarak: readonly number[]): StateBahtera['hasil'] {
  // Penjumlahan pecahan bisa meleset sangat kecil, padahal ketukannya seri.
  const bulat = jarak.map((j) => Math.round(j * 1000));
  return bulat.map((j) => {
    const urutan = bulat.filter((lain) => lain > j).length + 1;
    return { urutan, poin: j > 0 ? POIN_URUTAN[urutan - 1]! : 0 };
  });
}

export function buatLogikaBahtera(acak: () => number = Math.random): LogikaGame<StateBahtera, InputBahtera, OpsiBahtera> {
  const bukaBalapan = (s: StateBahtera, indeks: number, kini: number): StateBahtera =>
    indeks >= s.jumlah
      ? { ...s, tahap: 'juara' }
      : {
          ...s, indeks, tahap: 'ronde', langkah: 'siap', mulaiPada: kini + HITUNG_MUNDUR, finisPada: null,
          jarak: s.tim.map(() => 0), ketukan: {}, hasil: [],
        };

  const tutupBalapan = (s: StateBahtera): StateBahtera => {
    const hasil = nilaiBalapan(s.jarak);
    const poin = Object.fromEntries(s.tim.flatMap((anggota, t) => anggota.map((id) => [id, hasil[t]!.poin])));
    return { ...s, tahap: 'hasil', hasil, skorTim: s.skorTim.map((n, t) => n + hasil[t]!.poin), skor: tambahSkor(s.skor, poin) };
  };

  /** Pemain yang datang belakangan masuk ke tim yang paling sedikit orangnya. */
  const tampungBaru = (s: StateBahtera, hadir: readonly string[]): StateBahtera => {
    const baru = hadir.filter((id) => !s.tim.some((t) => t.includes(id)));
    if (baru.length === 0) return s;
    const tim = s.tim.map((t) => [...t]);
    const isi = (t: readonly string[]) => t.filter((id) => hadir.includes(id)).length;
    for (const id of baru) tim.reduce((a, b) => (isi(b) < isi(a) ? b : a)).push(id);
    return { ...s, tim };
  };

  return {
    id: 'bahtera',
    minPemain: 2,
    opsiSchema: OpsiBahtera,
    inputSchema: InputBahtera,
    stateSchema: StateBahtera,
    infoPengaturan: () => null,

    init(opsi, { kini, hadir }) {
      if (hadir.length === 0) return null;
      const tim: string[][] = Array.from({ length: Math.min(opsi.waktu, hadir.length) }, () => []);
      acakDaftar(hadir, acak).forEach((id, i) => tim[i % tim.length]!.push(id));
      return bukaBalapan(
        {
          sesi: buatId(), jumlah: opsi.jumlah, indeks: 0, tahap: 'ronde', langkah: 'siap', mulaiPada: 0, finisPada: null,
          tim, jarak: [], ketukan: {}, hasil: [], skorTim: tim.map(() => 0), skor: {},
        },
        0, kini,
      );
    },

    reduce(s, ev, { kini, hadir }) {
      if (s.tahap === 'juara') return s;
      // Balapan yang belum selesai tidak dihitung.
      if (ev.jenis === 'akhiri') return { ...s, tahap: 'juara' };
      if (s.tahap === 'hasil') return ev.jenis === 'lanjut' ? bukaBalapan(s, s.indeks + 1, kini) : s;

      switch (ev.jenis) {
        case 'lewati':
          return bukaBalapan(s, s.indeks + 1, kini);
        case 'geser':
          return { ...s, mulaiPada: s.mulaiPada + ev.ms, finisPada: s.finisPada === null ? null : s.finisPada + ev.ms };
        case 'input': {
          const t = s.tim.findIndex((anggota) => anggota.includes(ev.playerId));
          const lewat = kini - s.mulaiPada;
          if (t < 0 || lewat < 0) return s;
          const lama = Object.hasOwn(s.ketukan, ev.playerId) ? s.ketukan[ev.playerId]! : { sesi: '', total: 0, diterima: 0 };
          const { sesi, total } = ev.input;
          const tambahan = total - (lama.sesi === sesi ? lama.total : 0);
          if (tambahan <= 0) return s;
          // Kelebihan dari batas wajar dibuang, bukan disimpan untuk nanti.
          const batas = Math.ceil((MAKS_KETUK_PER_DETIK * lewat) / 1000);
          const sah = Math.max(0, Math.min(tambahan, batas - lama.diterima));
          // Dibagi jumlah anggota supaya tim besar tidak otomatis menang; yang terputus tidak ikut dihitung.
          const aktif = Math.max(1, s.tim[t]!.filter((id) => hadir.includes(id)).length);
          const jarak = s.jarak.map((j, i) => (i === t ? j + sah / aktif : j));
          return {
            ...s, jarak,
            finisPada: s.finisPada ?? (jarak[t]! >= JARAK_FINIS ? kini : null),
            ketukan: { ...s.ketukan, [ev.playerId]: { sesi, total, diterima: lama.diterima + sah } },
          };
        }
        case 'detak': {
          const baru = tampungBaru(s, hadir);
          if (kini < s.mulaiPada) return baru;
          const usai = s.finisPada !== null ? kini >= s.finisPada + TUNGGU_KIRIMAN : kini >= s.mulaiPada + WAKTU_BALAP + TUNGGU_KIRIMAN;
          if (usai) return tutupBalapan(baru);
          return s.langkah === 'siap' ? { ...baru, langkah: 'balap' } : baru;
        }
        default:
          return s;
      }
    },

    tahap: (s) => s.tahap,
    roundId: (s) => `${s.sesi}:${s.indeks}`,
    langkah: (s) => s.langkah,
    skor: (s) => s.skor,

    // Jarak tidak disiarkan: balapannya dilihat di laptop, dan HP tidak perlu dikirimi tiap detik.
    publicState: (s, { kini }): BahteraPublik => ({
      nomor: s.indeks + 1,
      total: s.jumlah,
      sisa: Math.max(0, s.mulaiPada + (s.langkah === 'siap' ? 0 : WAKTU_BALAP) - kini),
      langkah: s.langkah,
      tim: s.tim,
      skorTim: s.skorTim,
      hasil: s.tahap === 'ronde' ? null : s.hasil,
    }),
  };
}

export const logikaBahtera = buatLogikaBahtera();
