import { describe, expect, it } from 'vitest';
import type { Kejadian, Konteks, LogikaGame } from '../tipe';
import { buatLogikaLabirin, DURASI_LABIRIN, SISA_SETELAH_FINIS } from '../labirin/logika';
import { buatLogikaManna } from '../manna/logika';
import { buatLogikaSumo, nilaiSumo } from '../sumo/logika';
import { acakBenih } from './acak';
import { HITUNG_MUNDUR, TUNGGU_LAPORAN, type StateArena } from './logika';

const k = (kini: number, hadir = ['a', 'b', 'c', 'd']): Konteks => ({ kini, hadir });
const mulai = <L,>(g: LogikaGame<StateArena<L>, never, { jumlah: 1 | 3 | 5; waktu: number }>, waktu: number, hadir?: string[]) => {
  const s = g.init({ jumlah: 3, waktu }, k(0, hadir))!;
  return g.reduce(s, { jenis: 'detak' }, k(HITUNG_MUNDUR, hadir));
};
const lapor = (laporan: unknown): Kejadian<never> => ({ jenis: 'laporan', laporan });

describe('ronde arena', () => {
  const g = buatLogikaManna(acakBenih(1));

  it('hitung mundur, bermain, hasil, lalu ronde berikutnya', () => {
    const awal = g.init({ jumlah: 3, waktu: 30 }, k(0))!;
    expect(awal.langkah).toBe('siap');
    expect(g.reduce(awal, lapor({ poin: { a: 999 } }), k(10))).toBe(awal);
    let s = g.reduce(awal, { jenis: 'detak' }, k(HITUNG_MUNDUR));
    expect(s.langkah).toBe('main');
    s = g.reduce(s, lapor({ poin: { a: 150, b: 50 } }), k(HITUNG_MUNDUR + 1000));
    const akhir = HITUNG_MUNDUR + 30_000;
    // Laporan terakhir yang datang tepat setelah waktu habis masih dihitung.
    s = g.reduce(s, { jenis: 'detak' }, k(akhir + 100));
    expect(s.tahap).toBe('ronde');
    s = g.reduce(s, lapor({ poin: { a: 200, b: 50 } }), k(akhir + 200));
    s = g.reduce(s, { jenis: 'detak' }, k(akhir + TUNGGU_LAPORAN));
    expect(s).toMatchObject({ tahap: 'hasil', poin: { a: 200, b: 50, c: 0, d: 0 }, skor: { a: 200, b: 50 } });
    s = g.reduce(s, { jenis: 'lanjut' }, k(60_000));
    expect(s).toMatchObject({ tahap: 'ronde', indeks: 1, laporan: { poin: {} }, skor: { a: 200 } });
    expect(g.stateSchema.safeParse(s).success).toBe(true);
  });

  it('laporan rusak diabaikan, pemain baru langsung ikut, jeda laptop tidak memakan waktu', () => {
    const s = mulai(g, 30);
    expect(g.reduce(s, lapor({ poin: 'x' }), k(6000))).toBe(s);
    expect(g.reduce(s, { jenis: 'detak' }, k(6000))).toBe(s);
    expect(g.reduce(s, { jenis: 'detak' }, k(6000, ['a', 'b', 'c', 'd', 'e'])).peserta).toContain('e');
    expect(g.reduce(s, { jenis: 'geser', ms: 9000 }, k(6000)).mulaiPada).toBe(s.mulaiPada + 9000);
  });

  it('pengaturan di luar pilihan ditolak', () => {
    expect(g.opsiSchema.safeParse({ jumlah: 3, waktu: 31 }).success).toBe(false);
    expect(g.opsiSchema.safeParse({ jumlah: 3, waktu: 30 }).success).toBe(true);
  });
});

describe('sumo', () => {
  it('yang bertahan paling lama dapat poin terbanyak, jatuh bersamaan nilainya sama', () => {
    expect(nilaiSumo({ jatuh: [['a'], ['b', 'c'], ['d']] }, ['a', 'b', 'c', 'd', 'e'])).toEqual({ e: 1000, d: 750, b: 500, c: 500, a: 0 });
    expect(nilaiSumo({ jatuh: [['a', 'b']] }, ['a', 'b'])).toEqual({ a: 1000, b: 1000 });
  });

  it('selesai begitu tinggal satu, dan pendatang baru menunggu ronde berikutnya', () => {
    const g = buatLogikaSumo();
    let s = mulai(g, 30);
    s = g.reduce(s, { jenis: 'detak' }, k(6000, ['a', 'b', 'c', 'd', 'e']));
    expect(s.peserta).not.toContain('e');
    s = g.reduce(s, lapor({ jatuh: [['a'], ['b']] }), k(7000));
    expect(s.tahap).toBe('ronde');
    expect(g.publicState(s, k(7000))).toMatchObject({ gugur: ['a', 'b'], hasil: null });
    s = g.reduce(s, lapor({ jatuh: [['a'], ['b'], ['c']] }), k(8000));
    expect(s).toMatchObject({ tahap: 'hasil', skor: { d: 1000 } });
  });
});

describe('labirin', () => {
  const g = buatLogikaLabirin(acakBenih(7));

  it('tiap tim paling sedikit dua orang', () => {
    expect(mulai(g, 4, ['a', 'b', 'c', 'd', 'e']).tim!.map((t) => t.length)).toEqual([3, 2]);
    expect(mulai(g, 2, ['a']).tim).toEqual([['a']]);
  });

  it('waktu dipendekkan setelah tim pertama sampai, dan nilainya untuk semua anggota', () => {
    const s = mulai(g, 2);
    const jauh = s.laporan.jauh[0]!;
    const satu = g.reduce(s, lapor({ ...s.laporan, jauh: [0, jauh - 3], finis: [20_000, null] }), k(25_000));
    expect(satu.durasi).toBe(20_000 + SISA_SETELAH_FINIS);
    expect(g.langkah!(satu)).not.toBe(g.langkah!(s));
    const habis = g.reduce(satu, { jenis: 'detak' }, k(HITUNG_MUNDUR + satu.durasi + TUNGGU_LAPORAN));
    expect(habis).toMatchObject({ tahap: 'hasil', skorTim: [1000, 600] });
    for (const id of habis.tim![0]!) expect(habis.skor[id]).toBe(1000);
    expect(g.reduce(habis, { jenis: 'lanjut' }, k(80_000)).durasi).toBe(DURASI_LABIRIN * 1000);
  });

  it('tim yang belum bergerak tidak dapat poin', () => {
    const s = mulai(g, 2);
    const habis = g.reduce(s, { jenis: 'detak' }, k(HITUNG_MUNDUR + s.durasi + TUNGGU_LAPORAN));
    expect(habis.skorTim).toEqual([0, 0]);
  });
});
