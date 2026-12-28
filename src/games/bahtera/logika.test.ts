import { describe, expect, it } from 'vitest';
import type { Konteks } from '../tipe';
import {
  buatLogikaBahtera, HITUNG_MUNDUR, JARAK_FINIS, MAKS_KETUK_PER_DETIK, nilaiBalapan, TUNGGU_KIRIMAN, WAKTU_BALAP, type StateBahtera,
} from './logika';
import { InputBahtera } from './tipe';

const game = buatLogikaBahtera(() => 0.5);
const semua = ['a', 'b', 'c', 'd'];
const k = (kini: number, hadir: readonly string[] = semua): Konteks => ({ kini, hadir });
const MULAI = HITUNG_MUNDUR;
const mulai = (hadir = semua, tim: 2 | 3 | 4 = 2, jumlah: 1 | 3 | 5 = 1) => game.init({ jumlah, waktu: tim }, k(0, hadir))!;
const ketuk = (s: StateBahtera, id: string, total: number, kini: number, sesi = 'x', hadir = semua) =>
  game.reduce(s, { jenis: 'input', playerId: id, input: { sesi, total } }, k(kini, hadir));
const timDari = (s: StateBahtera, id: string) => s.tim.findIndex((t) => t.includes(id));

describe('Balap Bahtera', () => {
  it('membagi pemain rata, dan tim tidak lebih banyak dari pemain', () => {
    const tujuh = ['1', '2', '3', '4', '5', '6', '7'];
    expect(mulai(tujuh, 3).tim.map((t) => t.length).sort()).toEqual([2, 2, 3]);
    expect(mulai(['a', 'b'], 4).tim).toHaveLength(2);
    expect(game.init({ jumlah: 1, waktu: 2 }, k(0, []))).toBeNull();
  });

  it('ketukan sebelum hitung mundur selesai diabaikan', () => {
    const s = mulai();
    expect(ketuk(s, 'a', 5, MULAI - 1)).toBe(s);
    expect(ketuk(s, 'luar', 5, MULAI + 1000)).toBe(s);
  });

  it('jarak memakai rata-rata anggota yang tersambung', () => {
    const s = mulai();
    const t = timDari(s, 'a');
    expect(ketuk(s, 'a', 10, MULAI + 1000).jarak[t]).toBe(5);
    const tanpaTeman = semua.filter((id) => id === 'a' || timDari(s, id) !== t);
    expect(ketuk(s, 'a', 10, MULAI + 1000, 'x', tanpaTeman).jarak[t]).toBe(10);
  });

  it('jumlah keseluruhan: pesan hilang, dobel, dan terbalik tidak merusak; refresh HP mulai dari nol', () => {
    let s = ketuk(mulai(), 'a', 5, MULAI + 1000);
    expect(ketuk(s, 'a', 5, MULAI + 1100)).toBe(s);
    expect(ketuk(s, 'a', 3, MULAI + 1100)).toBe(s);
    s = ketuk(s, 'a', 20, MULAI + 3000);
    expect(s.ketukan.a!.diterima).toBe(20);
    s = ketuk(s, 'a', 4, MULAI + 4000, 'baru');
    expect(s.ketukan.a!.diterima).toBe(24);
  });

  it('ketukan tidak wajar dibatasi dan kelebihannya tidak ditabung', () => {
    let s = ketuk(mulai(), 'a', 9_999, MULAI + 1000);
    expect(s.ketukan.a!.diterima).toBe(MAKS_KETUK_PER_DETIK);
    s = ketuk(s, 'a', 10_000, MULAI + 5000);
    expect(s.ketukan.a!.diterima).toBe(MAKS_KETUK_PER_DETIK + 1);
    for (const total of [0, -1, 1.5, 1e9]) expect(InputBahtera.safeParse({ sesi: 'x', total }).success).toBe(false);
  });

  it('setelah satu tim finis, kiriman terakhir tim lain masih dihitung', () => {
    let s = mulai(['a', 'b']);
    const [t, u] = [timDari(s, 'a'), timDari(s, 'b')];
    const h = ['a', 'b'];
    s = ketuk(s, 'a', JARAK_FINIS, MULAI + 9000, 'x', h);
    expect(s.finisPada).toBe(MULAI + 9000);
    s = ketuk(s, 'b', JARAK_FINIS + 5, MULAI + 9500, 'x', h);
    expect(game.reduce(s, { jenis: 'detak' }, k(MULAI + 9000 + TUNGGU_KIRIMAN - 1, h)).tahap).toBe('ronde');
    s = game.reduce(s, { jenis: 'detak' }, k(MULAI + 9000 + TUNGGU_KIRIMAN, h));
    expect(s.tahap).toBe('hasil');
    expect(s.hasil[u]).toEqual({ urutan: 1, poin: 1000 });
    expect(s.hasil[t]).toEqual({ urutan: 2, poin: 600 });
    expect(s.skor).toEqual({ a: 600, b: 1000 });
  });

  it('waktu habis menutup balapan; yang tidak bergerak tidak mendapat poin; seri sama', () => {
    const s = game.reduce(mulai(), { jenis: 'detak' }, k(MULAI + WAKTU_BALAP + TUNGGU_KIRIMAN));
    expect(s.tahap).toBe('hasil');
    expect(s.hasil.map((h) => h.poin)).toEqual([0, 0]);
    expect(nilaiBalapan([110, 110.00000000001]).map((h) => h.urutan)).toEqual([1, 1]);
    expect(nilaiBalapan([50, 80, 50, 0])).toEqual([
      { urutan: 2, poin: 600 }, { urutan: 1, poin: 1000 }, { urutan: 2, poin: 600 }, { urutan: 4, poin: 0 },
    ]);
  });

  it('yang datang belakangan masuk tim paling sepi', () => {
    let s = mulai(['a', 'b', 'c']);
    const sepi = s.tim.findIndex((t) => t.length === 1);
    s = game.reduce(s, { jenis: 'detak' }, k(100));
    expect(s.tim[sepi]).toContain('d');
    expect(game.reduce(s, { jenis: 'detak' }, k(200))).toBeDefined();
  });

  it('langkah berganti setelah hitung mundur, jeda host digeser, jarak tidak disiarkan', () => {
    let s = mulai();
    expect(game.publicState(s, k(1000))).toMatchObject({ langkah: 'siap', sisa: HITUNG_MUNDUR - 1000, hasil: null });
    s = game.reduce(s, { jenis: 'geser', ms: 500 }, k(1000));
    expect(game.reduce(s, { jenis: 'detak' }, k(MULAI)).langkah).toBe('siap');
    s = game.reduce(s, { jenis: 'detak' }, k(MULAI + 500));
    expect(s.langkah).toBe('balap');
    expect(game.publicState(ketuk(s, 'a', 9, MULAI + 2500), k(MULAI + 2500))).toEqual(game.publicState(s, k(MULAI + 2500)));
  });

  it('tamat: tim tetap, skor tim terkumpul, lewati tidak memberi poin', () => {
    let s = mulai(semua, 2, 3);
    const { tim } = s;
    s = game.reduce(s, { jenis: 'lewati' }, k(10));
    expect([s.indeks, s.skor]).toEqual([1, {}]);
    for (let i = 0; i < 2; i++) {
      s = ketuk(s, 'a', 10, s.mulaiPada + 2000, `s${i}`);
      s = game.reduce(s, { jenis: 'detak' }, k(s.mulaiPada + WAKTU_BALAP + TUNGGU_KIRIMAN));
      s = game.reduce(s, { jenis: 'lanjut' }, k(s.mulaiPada + 60_000));
    }
    expect(s.tahap).toBe('juara');
    expect(s.tim).toEqual(tim);
    expect(s.skorTim[timDari(s, 'a')]).toBe(2000);
    expect(game.stateSchema.safeParse(JSON.parse(JSON.stringify(s))).success).toBe(true);
  });
});
