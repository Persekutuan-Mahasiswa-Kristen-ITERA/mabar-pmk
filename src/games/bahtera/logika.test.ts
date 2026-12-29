import { describe, expect, it } from 'vitest';
import type { Konteks } from '../tipe';
import { buatLogikaBahtera, HITUNG_MUNDUR, jumlahTim, WAKTU_AKHIR, WAKTU_BALAP, WAKTU_PILIH, type StateBahtera } from './logika';

const game = buatLogikaBahtera(() => 0.5);
const semua = ['a', 'b', 'c', 'd'];
const k = (kini: number, hadir: readonly string[] = semua): Konteks => ({ kini, hadir });
const MULAI = WAKTU_PILIH + HITUNG_MUNDUR;
const buka = (hadir = semua, jumlah: 1 | 2 | 3 = 1) => game.init({ jumlah, waktu: 2 }, k(0, hadir))!;
const siap = (s: StateBahtera, hadir = semua) => game.reduce(s, { jenis: 'detak' }, k(s.mulaiPada - HITUNG_MUNDUR, hadir));
const jalan = (awal: StateBahtera, hadir = semua, s = siap(awal, hadir)) => game.reduce(s, { jenis: 'detak' }, k(s.mulaiPada, hadir));
const lapor = (s: StateBahtera, isi: Partial<StateBahtera['laporan'][number]>[], kini: number) =>
  game.reduce(s, { jenis: 'laporan', laporan: s.laporan.map((b, i) => ({ ...b, ...isi[i] })) }, k(kini));

describe('Balap Bahtera', () => {
  it('jumlah tim dikurangi supaya tiap tim punya pengetuk', () => {
    expect([1, 2, 3, 4, 5, 6, 8, 30].map((n) => jumlahTim(4, n))).toEqual([1, 2, 2, 2, 2, 3, 4, 4]);
    expect(buka(['1', '2', '3', '4', '5']).tim.map((t) => t.length).sort()).toEqual([2, 3]);
    expect(game.init({ jumlah: 1, waktu: 2 }, k(0, []))).toBeNull();
  });

  it('nakhoda satu per tim, bergiliran, dan digantikan kalau pergi', () => {
    let s = buka(semua, 3);
    s.nakhoda.forEach((id, t) => expect(s.tim[t]).toContain(id));
    const [lama] = s.nakhoda;
    const pengganti = s.tim[0]!.find((id) => id !== lama)!;
    const tanpa = semua.filter((id) => id !== lama);
    const ganti = game.reduce(s, { jenis: 'detak' }, k(100, tanpa));
    expect(ganti.nakhoda[0]).toBe(pengganti);
    expect(game.langkah!(ganti)).not.toBe(game.langkah!(s));
    // Satu tim pergi semua: tetap tercatat, bahteranya mengikuti arus.
    expect(game.reduce(s, { jenis: 'detak' }, k(100, s.tim[1]!)).nakhoda[0]).toBe(lama);
    s = game.reduce(s, { jenis: 'lewati' }, k(200));
    expect(s.nakhoda[0]).toBe(pengganti);
  });

  it('hanya nakhoda yang memilih kapal, dan hitung mundur mulai begitu semua memilih', () => {
    let s = buka();
    const pilih = (id: string, kapal: 'layar' | 'rakit', kini: number) => { s = game.reduce(s, { jenis: 'input', playerId: id, input: { kapal } }, k(kini)); };
    const [n0, n1] = s.nakhoda as [string, string];
    const awal = s;
    pilih(s.tim[0]!.find((id) => id !== n0)!, 'layar', 100);
    expect(s).toBe(awal);
    pilih(n0, 'layar', 200);
    pilih(n0, 'rakit', 300);
    expect([s.langkah, s.kapal[0], s.laporan[0]!.kapal]).toEqual(['pilih', 'rakit', 'rakit']);
    pilih(n1, 'layar', 400);
    expect([s.langkah, s.mulaiPada, ...s.laporan.map((b) => b.kapal)]).toEqual(['siap', 400 + HITUNG_MUNDUR, 'rakit', 'layar']);
    pilih(n1, 'rakit', 500);
    expect(s.kapal[1]).toBe('layar');
    // Tidak memilih sampai habis waktu: kapal seimbang.
    expect(siap(awal).laporan.map((b) => b.kapal)).toEqual(['bahtera', 'bahtera']);
  });

  it('laporan rusak atau sebelum mulai diabaikan', () => {
    const pilih = buka();
    expect(lapor(pilih, [{ s: 90 }], 100)).toBe(pilih);
    const s = jalan(pilih);
    expect(s.langkah).toBe('balap');
    for (const laporan of [null, [], [{ s: 1 }], [...s.laporan, s.laporan[0]]]) expect(game.reduce(s, { jenis: 'laporan', laporan }, k(MULAI + 100))).toBe(s);
  });

  it('tim pertama finis memendekkan waktu; semua finis menutup balapan', () => {
    let s = lapor(jalan(buka()), [{ finis: 70, s: 1070 }], MULAI + 70_000);
    expect(s.langkah).toBe('akhir');
    expect(s.tutupPada).toBe(MULAI + 70_000 + WAKTU_AKHIR);
    s = lapor(s, [{}, { finis: 74, s: 1070 }], MULAI + 74_000);
    expect(s.tahap).toBe('hasil');
    expect(s.hasil).toEqual([{ urutan: 1, poin: 1000 }, { urutan: 2, poin: 600 }]);
    for (const id of s.tim[0]!) expect(s.skor[id]).toBe(1000);
  });

  it('waktu habis: yang belum finis diurutkan menurut jarak', () => {
    const s = lapor(jalan(buka()), [{ s: 300 }, { s: 420 }], MULAI + 60_000);
    expect(game.reduce(s, { jenis: 'detak' }, k(MULAI + WAKTU_BALAP - 1)).tahap).toBe('ronde');
    expect(game.reduce(s, { jenis: 'detak' }, k(MULAI + WAKTU_BALAP)).hasil.map((h) => h.urutan)).toEqual([2, 1]);
  });

  it('yang datang belakangan masuk tim paling sepi', () => {
    const s = game.reduce(buka(['a', 'b', 'c']), { jenis: 'detak' }, k(100));
    expect(s.tim.map((t) => t.length)).toEqual([2, 2]);
  });

  it('posisi tidak disiarkan, jeda laptop menggeser waktu', () => {
    let s = jalan(buka());
    expect(game.publicState(lapor(s, [{ s: 200 }], MULAI + 9000), k(MULAI + 9000))).toEqual(game.publicState(s, k(MULAI + 9000)));
    s = game.reduce(s, { jenis: 'geser', ms: 500 }, k(MULAI + 9000));
    expect([s.mulaiPada, s.tutupPada]).toEqual([MULAI + 500, MULAI + 500 + WAKTU_BALAP]);
  });

  it('tamat, skor tim terkumpul, dan state bisa disimpan', () => {
    let s = buka(semua, 3);
    s = game.reduce(s, { jenis: 'lewati' }, k(10));
    for (let i = 0; i < 2; i++) {
      s = lapor(jalan(s), [{ finis: 60, s: 1070 }, { finis: 61, s: 1070 }], s.mulaiPada + 61_000);
      s = game.reduce(s, { jenis: 'lanjut' }, k(s.mulaiPada + 70_000));
    }
    expect(s.tahap).toBe('juara');
    expect(s.skorTim).toEqual([2000, 1200]);
    expect(game.stateSchema.safeParse(JSON.parse(JSON.stringify(s))).success).toBe(true);
  });
});
