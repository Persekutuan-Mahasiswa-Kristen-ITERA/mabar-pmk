import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BANK, BERKAS_SOAL, hitungTersedia } from './bank';
import { KATEGORI, kunciKategori } from './kategori';
import { hitungPoin, normalkan } from '../alat';
import { nilai, publikkan, siapkan, Soal, type SoalTampil } from './soal';

const dasar = { id: 'x', kelompok: 'umum' as const, kategori: 'dunia', pertanyaan: '?' };
const tampil = (isi: object, urutan: number[] = []): SoalTampil => ({ soal: Soal.parse({ ...dasar, ...isi }), urutan });

const bs = tampil({ tipe: 'benar_salah', kunci: true });
// Opsi asli a b c d tampil sebagai d a b c.
const pg = tampil({ tipe: 'pilihan_ganda', opsi: ['a', 'b', 'c', 'd'], kunci: 1 }, [3, 0, 1, 2]);
const pb = tampil({ tipe: 'pilih_banyak', opsi: ['a', 'b', 'c', 'd'], kunci: [0, 1] }, [3, 0, 1, 2]);
const ur = tampil({ tipe: 'urutkan', item: ['a', 'b', 'c', 'd'] }, [3, 0, 1, 2]);
const isi = tampil({ tipe: 'isian', kunci: ['Betlehem', 'Bethlehem'] });

describe('nilai', () => {
  it('benar/salah dan pilihan ganda: 1 atau 0', () => {
    expect(nilai(bs, { tipe: 'benar_salah', nilai: true })).toBe(1);
    expect(nilai(bs, { tipe: 'benar_salah', nilai: false })).toBe(0);
    expect(nilai(pg, { tipe: 'pilihan_ganda', nilai: 2 })).toBe(1);
    expect(nilai(pg, { tipe: 'pilihan_ganda', nilai: 1 })).toBe(0);
  });

  it('pilih banyak: benar dikurangi salah, tidak pernah negatif', () => {
    const n = (nilaiJawab: number[]) => nilai(pb, { tipe: 'pilih_banyak', nilai: nilaiJawab });
    expect(n([1, 2])).toBe(1);
    expect(n([1])).toBe(0.5);
    expect(n([1, 0])).toBe(0);
    expect(n([0, 3])).toBe(0);
    expect(n([1, 1])).toBeNull();
  });

  it('urutkan: bagian yang posisinya tepat', () => {
    const n = (nilaiJawab: number[]) => nilai(ur, { tipe: 'urutkan', nilai: nilaiJawab });
    expect(n([1, 2, 3, 0])).toBe(1);
    expect(n([1, 2, 0, 3])).toBe(0.5);
    expect(n([1, 2])).toBeNull();
    expect(n([1, 2, 3, 9])).toBeNull();
  });

  it('isian: mengabaikan huruf besar, tanda baca, dan spasi berlebih', () => {
    expect(nilai(isi, { tipe: 'isian', nilai: '  BETHLEHEM. ' })).toBe(1);
    expect(nilai(isi, { tipe: 'isian', nilai: 'Nazaret' })).toBe(0);
    expect(normalkan('Gajah   Mada!')).toBe('gajah mada');
  });

  it('menolak bentuk jawaban yang tidak cocok dengan soal', () => {
    expect(nilai(pg, { tipe: 'isian', nilai: 'b' })).toBeNull();
  });
});

it('gambar tidak ikut ke HP, karena nama berkasnya bisa membocorkan jawaban', () => {
  const s = tampil({ tipe: 'isian', kunci: ['Monas'], gambar: { berkas: 'monas.webp', alt: 'Tugu tinggi berpuncak emas', sumber: 'Buatan sendiri' } });
  expect(JSON.stringify(publikkan(s))).not.toMatch(/monas|tugu/i);
  expect(() => tampil({ tipe: 'isian', kunci: ['x'], gambar: { berkas: 'https://contoh.id/a.webp', alt: 'a', sumber: 'b' } })).toThrow();
});

it('poin: bonus cepat hanya untuk jawaban sempurna', () => {
  expect(hitungPoin(1, 20_000, 20_000)).toBe(1000);
  expect(hitungPoin(1, 10_000, 20_000)).toBe(750);
  expect(hitungPoin(1, -500, 20_000)).toBe(500);
  expect(hitungPoin(0.5, 20_000, 20_000)).toBe(250);
  expect(hitungPoin(0, 20_000, 20_000)).toBe(0);
});

it('soal urutkan tidak pernah tampil dalam urutan yang benar', () => {
  for (let i = 0; i < 200; i++) expect(publikkan(siapkan(ur.soal, Math.random)).opsi).not.toEqual(['a', 'b', 'c', 'd']);
});

describe('bank soal', () => {
  const mentah = Object.entries(BERKAS_SOAL).flatMap(([berkas, isiBerkas]) => isiBerkas.map((soal) => ({ berkas, soal })));

  it('semua soal sah dan berada di berkas yang tepat', () => {
    for (const { berkas, soal } of mentah) {
      const hasil = Soal.safeParse(soal);
      expect(hasil.success, JSON.stringify(soal)).toBe(true);
      expect(berkas).toContain(`/${hasil.data!.kelompok}/${hasil.data!.kategori}.json`);
      expect(hasil.data!.kategori in KATEGORI[hasil.data!.kelompok].sub).toBe(true);
    }
    expect(BANK).toHaveLength(mentah.length);
  });

  it('id dan pertanyaan per kategori unik, opsi tidak kembar', () => {
    expect(new Set(BANK.map((s) => s.id)).size).toBe(BANK.length);
    for (const s of BANK) {
      const opsi = 'opsi' in s ? s.opsi : s.tipe === 'urutkan' ? s.item : [];
      expect(new Set(opsi.map((o) => o.toLowerCase())).size, s.id).toBe(opsi.length);
      if (s.tipe === 'pilih_banyak') expect(s.pertanyaan, s.id).toMatch(new RegExp(`\\b${s.kunci.length}\\b`));
      if (s.kelompok === 'pmk') expect(s.sumber, s.id).toBeTruthy();
    }
  });

  it('soal bergambar: berkasnya ada dan pertanyaannya muat di samping gambar', () => {
    for (const { id, gambar, pertanyaan } of BANK) {
      if (!gambar) continue;
      expect(existsSync(`public/soal/${gambar.berkas}`), id).toBe(true);
      expect(pertanyaan.length, id).toBeLessThanOrEqual(60);
    }
  });

  it('tiap sub-kategori punya minimal 10 soal dengan kelima tipe', () => {
    const jumlah = hitungTersedia(BANK);
    expect(Object.keys(jumlah)).toHaveLength(26);
    for (const [kunci, n] of Object.entries(jumlah)) {
      expect(n, kunci).toBeGreaterThanOrEqual(10);
      expect(new Set(BANK.filter((s) => kunciKategori(s) === kunci).map((s) => s.tipe)).size, kunci).toBe(5);
    }
  });
});
