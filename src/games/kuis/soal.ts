import { z } from 'zod';
import { Jenjang, Kelompok } from './kategori';
import type { Jawaban, SoalPublik } from './tipe';

const dasar = {
  id: z.string().min(1),
  kelompok: Kelompok,
  jenjang: Jenjang.optional(),
  kategori: z.string(),
  // Batas panjang mengikuti ruang di layar laptop dan HP 360x640.
  pertanyaan: z.string().min(1).max(110),
  sumber: z.string().optional(),
};
const Teks = z.string().min(1).max(32);

export const Soal = z.discriminatedUnion('tipe', [
  z.object({ ...dasar, tipe: z.literal('benar_salah'), kunci: z.boolean() }),
  z.object({ ...dasar, tipe: z.literal('pilihan_ganda'), opsi: z.array(Teks).length(4), kunci: z.number().int().min(0).max(3) }),
  z.object({ ...dasar, tipe: z.literal('pilih_banyak'), opsi: z.array(Teks).length(4), kunci: z.array(z.number().int().min(0).max(3)).min(2).max(3) }),
  /** `item` disimpan dalam urutan benar. */
  z.object({ ...dasar, tipe: z.literal('urutkan'), item: z.array(Teks).min(3).max(4) }),
  z.object({ ...dasar, tipe: z.literal('isian'), kunci: z.array(Teks).min(1) }),
]);
export type Soal = z.infer<typeof Soal>;

/** `urutan[posisi tampil]` = nomor asli opsi. Dipakai untuk menerjemahkan jawaban HP. */
export const SoalTampil = z.object({ soal: Soal, urutan: z.array(z.number()) });
export type SoalTampil = z.infer<typeof SoalTampil>;

export function acakDaftar<T>(daftar: readonly T[], acak: () => number): T[] {
  const hasil = [...daftar];
  for (let i = hasil.length - 1; i > 0; i--) {
    const j = Math.floor(acak() * (i + 1));
    [hasil[i], hasil[j]] = [hasil[j]!, hasil[i]!];
  }
  return hasil;
}

const teksOpsi = (soal: Soal): string[] => {
  if (soal.tipe === 'urutkan') return soal.item;
  return soal.tipe === 'pilihan_ganda' || soal.tipe === 'pilih_banyak' ? soal.opsi : [];
};

export function siapkan(soal: Soal, acak: () => number): SoalTampil {
  const asli = teksOpsi(soal).map((_, i) => i);
  let urutan = acakDaftar(asli, acak);
  // Soal urutkan tidak boleh tampil dalam urutan yang sudah benar.
  if (soal.tipe === 'urutkan' && urutan.every((n, i) => n === i)) urutan = [...asli.slice(1), 0];
  return { soal, urutan };
}

export function publikkan({ soal, urutan }: SoalTampil): SoalPublik {
  const teks = teksOpsi(soal);
  return {
    tipe: soal.tipe,
    pertanyaan: soal.pertanyaan,
    opsi: urutan.map((n) => teks[n]!),
    ...(soal.tipe === 'pilih_banyak' ? { jumlahKunci: soal.kunci.length } : {}),
  };
}

export function teksKunci(soal: Soal): string {
  switch (soal.tipe) {
    case 'benar_salah':
      return soal.kunci ? 'Benar' : 'Salah';
    case 'pilihan_ganda':
      return soal.opsi[soal.kunci]!;
    case 'pilih_banyak':
      return soal.kunci.map((n) => soal.opsi[n]).join(', ');
    case 'urutkan':
      return soal.item.join(' → ');
    case 'isian':
      return soal.kunci[0]!;
  }
}

export const normalkan = (teks: string) =>
  teks.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{S}\p{C}]/gu, '').replace(/\s+/g, ' ').trim();

/** Ketepatan 0–1. Jawaban yang bentuknya tidak cocok dengan soal bernilai null (ditolak). */
export function nilai({ soal, urutan }: SoalTampil, jawaban: Jawaban): number | null {
  if (jawaban.tipe !== soal.tipe) return null;
  if (soal.tipe === 'benar_salah') return jawaban.nilai === soal.kunci ? 1 : 0;
  if (soal.tipe === 'isian') {
    const isi = normalkan(jawaban.nilai as string);
    return soal.kunci.some((k) => normalkan(k) === isi) ? 1 : 0;
  }
  if (soal.tipe === 'pilihan_ganda') {
    const asli = urutan[jawaban.nilai as number];
    return asli === undefined ? null : asli === soal.kunci ? 1 : 0;
  }

  const posisi = jawaban.nilai as number[];
  const asli = posisi.map((n) => urutan[n]);
  if (new Set(posisi).size !== posisi.length || asli.includes(undefined)) return null;
  if (soal.tipe === 'urutkan') {
    if (asli.length !== soal.item.length) return null;
    return asli.filter((n, i) => n === i).length / soal.item.length;
  }
  const benar = asli.filter((n) => soal.kunci.includes(n!)).length;
  return Math.max(0, (benar - (asli.length - benar)) / soal.kunci.length);
}

export function hitungPoin(ketepatan: number, sisa: number, durasi: number): number {
  const bonus = ketepatan === 1 ? (500 * Math.min(Math.max(sisa, 0), durasi)) / durasi : 0;
  return Math.round(500 * ketepatan + bonus);
}
