import { z } from 'zod';
import { buatId } from '../../core/kode';
import { acakDaftar, tambahSkor } from '../alat';
import type { LogikaGame } from '../tipe';
import { ITEM } from './item';
import { KAPAL, type Kapal } from './kapal';
import { siapkan, urutkan } from './simulasi';
import { InputBahtera, OpsiBahtera, type BahteraPublik } from './tipe';

export const HITUNG_MUNDUR = 6_000;
/** Tiap nakhoda memilih kapal. Lebih cepat kalau semua sudah memilih. */
export const WAKTU_PILIH = 20_000;
export const WAKTU_BALAP = 300_000;
/** Setelah tim pertama finis, yang lain masih diberi waktu segini. */
export const WAKTU_AKHIR = 30_000;
export const POIN_URUTAN = [1000, 600, 300, 100];

/** Dari simulasi di laptop. Disimpan juga supaya bahtera tetap di tempatnya setelah laptop di-refresh. */
const Laporan = z.array(z.object({
  kapal: z.enum(KAPAL),
  x: z.number(), z: z.number(), arah: z.number(), vx: z.number(), vz: z.number(), s: z.number(), setir: z.number(), tenaga: z.number(),
  item: z.enum(ITEM).nullable(), angin: z.number(), deras: z.number(), goyah: z.number(), pelindung: z.number(), kabut: z.number(), ikan: z.number(), kail: z.number(), kailKe: z.number(),
  finis: z.number().nonnegative().nullable(),
}));

const StateBahtera = z.object({
  sesi: z.string(),
  jumlah: z.number(),
  indeks: z.number(),
  tahap: z.enum(['ronde', 'hasil', 'juara']),
  langkah: z.enum(['pilih', 'siap', 'balap', 'akhir']),
  /** Kapal per tim, null kalau nakhodanya belum memilih. */
  kapal: z.array(z.enum(KAPAL).nullable()),
  /** Saat bahtera boleh jalan, sesudah hitung mundur. */
  mulaiPada: z.number(),
  tutupPada: z.number(),
  tim: z.array(z.array(z.string())).min(1),
  nakhoda: z.array(z.string()),
  laporan: Laporan,
  hasil: z.array(z.object({ urutan: z.number(), poin: z.number() })),
  skorTim: z.array(z.number()),
  skor: z.record(z.string(), z.number()),
});
export type StateBahtera = z.infer<typeof StateBahtera>;

/** Minimal dua orang per tim kalau orangnya cukup, supaya ada yang mengetuk. */
export const jumlahTim = (diminta: number, orang: number) => (orang < 4 ? Math.min(2, orang) : Math.min(diminta, Math.floor(orang / 2)));

const jadwal = (hitungMulai: number) => ({ mulaiPada: hitungMulai + HITUNG_MUNDUR, tutupPada: hitungMulai + HITUNG_MUNDUR + WAKTU_BALAP });

export function buatLogikaBahtera(acak: () => number = Math.random): LogikaGame<StateBahtera, InputBahtera, OpsiBahtera> {
  /** Bergiliran tiap balapan. Yang terputus dilewati. */
  const pilihNakhoda = (tim: readonly string[], giliran: number, hadir: readonly string[]) => {
    const ada = tim.filter((id) => hadir.includes(id));
    const calon = ada.length ? ada : tim;
    return calon[giliran % calon.length]!;
  };

  const bukaBalapan = (s: StateBahtera, indeks: number, kini: number, hadir: readonly string[]): StateBahtera =>
    indeks >= s.jumlah
      ? { ...s, tahap: 'juara' }
      : {
          ...s, indeks, tahap: 'ronde', langkah: 'pilih', kapal: s.tim.map(() => null), ...jadwal(kini + WAKTU_PILIH),
          nakhoda: s.tim.map((t) => pilihNakhoda(t, indeks, hadir)), laporan: siapkan(s.tim.length), hasil: [],
        };

  /** Yang tidak memilih memakai kapal seimbang. */
  const siapBalap = (s: StateBahtera, kini: number): StateBahtera =>
    ({ ...s, langkah: 'siap', ...jadwal(kini), laporan: siapkan(s.tim.length, s.kapal.map((k): Kapal => k ?? 'bahtera')) });

  const tutupBalapan = (s: StateBahtera): StateBahtera => {
    const hasil = s.tim.map(() => ({ urutan: 0, poin: 0 }));
    urutkan(s.laporan).forEach((t, i) => { hasil[t] = { urutan: i + 1, poin: POIN_URUTAN[i]! }; });
    const poin = Object.fromEntries(s.tim.flatMap((anggota, t) => anggota.map((id) => [id, hasil[t]!.poin])));
    return { ...s, tahap: 'hasil', hasil, skorTim: s.skorTim.map((n, t) => n + hasil[t]!.poin), skor: tambahSkor(s.skor, poin) };
  };

  /** Pemain baru masuk ke tim yang paling sedikit orangnya, dan nakhoda yang pergi digantikan temannya. */
  const rapikan = (s: StateBahtera, hadir: readonly string[]): StateBahtera => {
    const baru = hadir.filter((id) => !s.tim.some((t) => t.includes(id)));
    let { tim } = s;
    if (baru.length) {
      tim = tim.map((t) => [...t]);
      const isi = (t: readonly string[]) => t.filter((id) => hadir.includes(id)).length;
      for (const id of baru) tim.reduce((a, b) => (isi(b) < isi(a) ? b : a)).push(id);
    }
    const ganti = s.nakhoda.map((id, t) => (hadir.includes(id) ? id : tim[t]!.find((lain) => hadir.includes(lain)) ?? id));
    const nakhoda = ganti.some((id, t) => id !== s.nakhoda[t]) ? ganti : s.nakhoda;
    return tim === s.tim && nakhoda === s.nakhoda ? s : { ...s, tim, nakhoda };
  };

  return {
    id: 'bahtera',
    minPemain: 2,
    opsiSchema: OpsiBahtera,
    // Setir dan ketukan tidak lewat sini, lihat `core/gerak.ts`.
    inputSchema: InputBahtera,
    stateSchema: StateBahtera,
    infoPengaturan: () => null,

    init(opsi, { kini, hadir }) {
      if (hadir.length === 0) return null;
      const tim: string[][] = Array.from({ length: jumlahTim(opsi.waktu, hadir.length) }, () => []);
      acakDaftar(hadir, acak).forEach((id, i) => tim[i % tim.length]!.push(id));
      return bukaBalapan(
        {
          sesi: buatId(), jumlah: opsi.jumlah, indeks: 0, tahap: 'ronde', langkah: 'pilih', kapal: [], mulaiPada: 0, tutupPada: 0,
          tim, nakhoda: [], laporan: [], hasil: [], skorTim: tim.map(() => 0), skor: {},
        },
        0, kini, hadir,
      );
    },

    reduce(s, ev, { kini, hadir }) {
      if (s.tahap === 'juara') return s;
      // Balapan yang belum selesai tidak dihitung.
      if (ev.jenis === 'akhiri') return { ...s, tahap: 'juara' };
      if (s.tahap === 'hasil') return ev.jenis === 'lanjut' ? bukaBalapan(rapikan(s, hadir), s.indeks + 1, kini, hadir) : s;

      switch (ev.jenis) {
        case 'input': {
          const t = s.nakhoda.indexOf(ev.playerId);
          if (s.langkah !== 'pilih' || t < 0) return s;
          const kapal = s.kapal.map((lama, i) => (i === t ? ev.input.kapal : lama));
          const baru = { ...s, kapal, laporan: siapkan(s.tim.length, kapal.map((k): Kapal => k ?? 'bahtera')) };
          return kapal.includes(null) ? baru : siapBalap(baru, kini);
        }
        case 'lewati':
          return bukaBalapan(rapikan(s, hadir), s.indeks + 1, kini, hadir);
        case 'geser':
          return { ...s, mulaiPada: s.mulaiPada + ev.ms, tutupPada: s.tutupPada + ev.ms };
        case 'laporan': {
          const baca = Laporan.length(s.tim.length).safeParse(ev.laporan);
          if (!baca.success || s.langkah === 'pilih' || s.langkah === 'siap') return s;
          const baru: StateBahtera = { ...s, laporan: baca.data };
          const finis = baca.data.filter((b) => b.finis !== null).length;
          if (finis === s.tim.length) return tutupBalapan(baru);
          return finis > 0 && s.langkah === 'balap' ? { ...baru, langkah: 'akhir', tutupPada: Math.min(s.tutupPada, kini + WAKTU_AKHIR) } : baru;
        }
        case 'detak': {
          const baru = rapikan(s, hadir);
          if (s.langkah === 'pilih') return kini >= s.mulaiPada - HITUNG_MUNDUR ? siapBalap(baru, kini) : baru;
          if (kini < s.mulaiPada) return baru;
          if (s.langkah === 'siap') return { ...baru, langkah: 'balap' };
          return kini >= s.tutupPada ? tutupBalapan(baru) : baru;
        }
        default:
          return s;
      }
    },

    tahap: (s) => s.tahap,
    roundId: (s) => `${s.sesi}:${s.indeks}`,
    // Nakhoda pengganti harus segera melihat setirnya.
    langkah: (s) => `${s.langkah}:${s.nakhoda.join()}`,
    skor: (s) => s.skor,

    // Posisi tidak disiarkan: balapannya dilihat di laptop, dan HP tidak perlu dikirimi tiap detik.
    publicState: (s, { kini }): BahteraPublik => ({
      nomor: s.indeks + 1,
      total: s.jumlah,
      sisa: Math.max(0, (s.langkah === 'pilih' ? s.mulaiPada - HITUNG_MUNDUR : s.langkah === 'siap' ? s.mulaiPada : s.tutupPada) - kini),
      langkah: s.langkah,
      tim: s.tim,
      nakhoda: s.nakhoda,
      kapal: s.kapal,
      // Ikut siaran biasa (paling sering 1 per detik), supaya kuota jalur cadangan tetap aman.
      item: s.laporan.map((b) => b.item),
      finis: s.laporan.map((b) => (b.finis === null ? null : s.laporan.filter((l) => l.finis !== null && l.finis < b.finis!).length + 1)),
      skorTim: s.skorTim,
      hasil: s.tahap === 'ronde' ? null : s.hasil,
    }),
  };
}

export const logikaBahtera = buatLogikaBahtera();
