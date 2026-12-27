import { describe, expect, it } from 'vitest';
import { TENGGANG_JARINGAN } from './alat';
import { BANK_ANGKA, buatLogikaAngka, nilaiTebakan } from './angka/logika';
import { tulisAngka } from './angka/tipe';
import { KATA_GAMBAR, SINONIM } from './gambar/kata';
import { buatLogikaGambar, POIN_PENGGAMBAR, type StateGambar } from './gambar/logika';
import { PASANGAN_KATA } from './ngibul/kata';
import { buatLogikaNgibul, POIN_LOLOS, POIN_TEBAK, WAKTU_VOTING, type StateNgibul } from './ngibul/logika';

const hadir = ['a', 'b', 'c', 'd'];
const k = (kini: number, siapa: readonly string[] = hadir) => ({ kini, hadir: siapa });
const teks = (x: unknown) => JSON.stringify(x);

describe('Tebak Angka', () => {
  const soal = [1, 2].map((n) => ({ id: `s${n}`, pertanyaan: `Soal ${n}`, jawaban: 77_001 }));
  const game = buatLogikaAngka(soal, () => 0);
  const mulai = () => game.init({ jumlah: 5, waktu: 15 }, k(1000))!;
  const tebak = (s: ReturnType<typeof mulai>, playerId: string, nilai: number, kini = 2000) =>
    game.reduce(s, { jenis: 'input', playerId, input: { nilai } }, k(kini));

  it('terdekat menang, jarak sama poinnya sama', () => {
    const h = nilaiTebakan(100, { a: 90, b: 110, c: 150, d: 100, e: 0 });
    expect([h.d!.poin, h.a!.poin, h.b!.poin, h.c!.poin, h.e!.poin]).toEqual([1000, 600, 600, 300, 0]);
  });

  it('satu tebakan per pemain, telat ditolak, selesai saat semua menebak', () => {
    let s = tebak(mulai(), 'a', 5);
    expect(tebak(s, 'a', 9)).toBe(s);
    expect(tebak(s, 'b', 9, 16_000 + TENGGANG_JARINGAN + 1)).toBe(s);
    for (const id of ['b', 'c', 'd']) s = tebak(s, id, 9);
    expect(s.tahap).toBe('hasil');
    expect(s.skor).toEqual({ a: 600, b: 1000, c: 1000, d: 1000 });
  });

  it('jawaban dan tebakan orang lain tidak terkirim sebelum ronde selesai', () => {
    const s = tebak(mulai(), 'a', 55_555);
    expect(teks(game.publicState(s, k(2000)))).not.toMatch(/77001|55555/);
    expect(teks(game.publicState(game.reduce(s, { jenis: 'detak' }, k(60_000)), k(60_000)))).toMatch(/77001/);
  });

  it('isi soal: id unik, tahun tanpa titik ribuan', () => {
    expect(new Set(BANK_ANGKA.map((s) => s.id)).size).toBe(BANK_ANGKA.length);
    for (const s of BANK_ANGKA) expect(s.pertanyaan.startsWith('Tahun berapa'), s.id).toBe(s.tahun === true);
    expect(tulisAngka(1969, { tahun: true })).toBe('1969');
    expect(tulisAngka(40_075, { satuan: 'km' })).toBe('40.075 km');
  });
});

describe('Gambar dan Tebak', () => {
  const game = buatLogikaGambar(['kupu-kupu', 'televisi', 'ikan'], () => 0.99);
  const mulai = () => game.init({ jumlah: 3, waktu: 45 }, k(1000))!;
  const kirim = (s: StateGambar, playerId: string, input: Parameters<typeof game.reduce>[1] extends infer E ? (E extends { input: infer I } ? I : never) : never, kini = 1000) =>
    game.reduce(s, { jenis: 'input', playerId, input }, k(kini));
  const penebak = (s: StateGambar) => hadir.filter((id) => id !== s.penggambar);

  it('kata hanya dikirim ke penggambar', () => {
    const s = mulai();
    expect(Object.keys(game.rahasia!(s))).toEqual([s.penggambar]);
    expect(teks(game.publicState(s, k(1000)))).not.toContain(s.kata[0]);
  });

  it('hanya penggambar yang bisa menggores; sambungan masuk ke garis yang sama', () => {
    const s = mulai();
    const gores = (baru: boolean, titik: number[]) => ({ jenis: 'gores' as const, potong: [{ baru, titik }] });
    expect(kirim(s, penebak(s)[0]!, gores(true, [1, 1]))).toBe(s);
    const t = kirim(kirim(s, s.penggambar, gores(true, [1, 1])), s.penggambar, gores(false, [2, 2]));
    expect(t.gambar).toEqual([[1, 1, 2, 2]]);
    // Goresan tidak ikut pesan publik, tapi pulih untuk penggambar yang refresh.
    expect(game.publicState(t, k(1000))).toEqual(game.publicState(s, k(1000)));
    expect(game.rahasia!(t)[s.penggambar]).toMatchObject({ gambar: [[1, 1, 2, 2]] });
    expect(kirim(t, s.penggambar, { jenis: 'hapus' }).gambar).toEqual([]);
  });

  it('boleh menebak lagi setelah salah; penggambar tidak boleh menebak', () => {
    const s = { ...mulai(), kata: ['kupu-kupu'] };
    const [x] = penebak(s) as [string];
    expect(kirim(s, s.penggambar, { jenis: 'tebak', teks: 'kupu-kupu' })).toBe(s);
    const salah = kirim(s, x, { jenis: 'tebak', teks: 'lebah' });
    expect(salah.jumlahTebak[x]).toBe(1);
    expect(kirim(salah, x, { jenis: 'tebak', teks: 'gambar kupu kupu' }).tebakan.at(-1)).toEqual({ id: x, teks: null });
    const benar = kirim(salah, x, { jenis: 'tebak', teks: ' Kupu Kupu ' });
    expect(benar.benar[x]).toBe(1000);
    expect(kirim(benar, x, { jenis: 'tebak', teks: 'kupu-kupu' })).toBe(benar);
  });

  it('sinonim diterima, selesai saat semua benar, penggambar ikut dapat poin', () => {
    let s: StateGambar = { ...mulai(), kata: ['televisi'] };
    for (const id of penebak(s)) s = kirim(s, id, { jenis: 'tebak', teks: 'TV' });
    expect(s.tahap).toBe('hasil');
    expect(s.skor[s.penggambar]).toBe(POIN_PENGGAMBAR);
    expect(game.rahasia!(s)).toEqual({});
  });

  it('poin penggambar sebanding dengan yang berhasil', () => {
    let s = mulai();
    s = kirim({ ...s, kata: ['ikan'] }, penebak(s)[0]!, { jenis: 'tebak', teks: 'ikan' });
    s = game.reduce(s, { jenis: 'detak' }, k(60_000));
    expect(s.poin[s.penggambar]).toBe(Math.round(POIN_PENGGAMBAR / 3));
  });

  it('giliran rata, dan giliran selesai kalau penggambar pergi', () => {
    let s = mulai();
    const urut = [s.penggambar];
    for (let i = 0; i < 2; i++) urut.push((s = game.reduce(s, { jenis: 'lewati' }, k(1000))).penggambar);
    expect(new Set(urut).size).toBe(3);
    const t = mulai();
    expect(game.reduce(t, { jenis: 'detak' }, k(1100, penebak(t))).tahap).toBe('hasil');
  });

  it('daftar kata unik dan sinonimnya milik kata yang ada', () => {
    expect(new Set(KATA_GAMBAR).size).toBe(KATA_GAMBAR.length);
    for (const kata of Object.keys(SINONIM)) expect(KATA_GAMBAR).toContain(kata);
  });
});

describe('Siapa Ngibul?', () => {
  const game = buatLogikaNgibul([['kopi', 'teh'], ['sepatu', 'sandal']], () => 0.3);
  const mulai = () => game.init({ jumlah: 1, waktu: 15 }, k(1000))!;
  const selesai = (s: StateNgibul, playerId: string) => game.reduce(s, { jenis: 'input', playerId, input: { jenis: 'selesai' } }, k(1500));
  const pilih = (s: StateNgibul, playerId: string, target: string) =>
    game.reduce(s, { jenis: 'input', playerId, input: { jenis: 'suara', target } }, k(2000));
  const keVoting = () => {
    let s = mulai();
    while (s.langkah === 'petunjuk') s = selesai(s, s.peserta[s.giliran]!);
    return s;
  };

  it('tepat satu orang mendapat kata berbeda, dan tidak ada petunjuk di pesan publik', () => {
    const s = mulai();
    const kata = Object.values(game.rahasia!(s)).map((r) => (r as { kata: string }).kata);
    expect(kata).toHaveLength(4);
    expect(kata.filter((x) => x === s.pasangan[0]![1])).toHaveLength(1);
    expect(teks(game.publicState(s, k(1000)))).not.toMatch(/ngibul"|kopi|teh|sepatu|sandal/);
    expect((game.publicState(s, k(1000)) as { hasil: unknown }).hasil).toBeNull();
  });

  it('hanya yang mendapat giliran bisa lanjut; pemain terputus dilewati; waktu habis lanjut sendiri', () => {
    const s = mulai();
    expect(selesai(s, s.peserta[1]!)).toBe(s);
    expect(selesai(s, s.peserta[0]!).giliran).toBe(1);
    expect(game.reduce(s, { jenis: 'detak' }, k(1100, s.peserta.slice(2))).giliran).toBe(2);
    expect(game.reduce(s, { jenis: 'detak' }, k(16_001)).giliran).toBe(1);
  });

  it('suara untuk diri sendiri, suara kedua, dan suara saat petunjuk ditolak', () => {
    const awal = mulai();
    expect(pilih(awal, 'a', 'b')).toBe(awal);
    const s = keVoting();
    expect(pilih(s, 'a', 'a')).toBe(s);
    expect(pilih(s, 'luar', 'a')).toBe(s);
    const satu = pilih(s, 'a', 'b');
    expect(pilih(satu, 'a', 'c')).toBe(satu);
  });

  it('tertangkap: penebak dapat poin. Seri: pengibul lolos', () => {
    let s = keVoting();
    const lain = s.peserta.filter((id) => id !== s.ngibul);
    for (const id of lain) s = pilih(s, id, s.ngibul);
    s = pilih(s, s.ngibul, lain[0]!);
    expect(s).toMatchObject({ tahap: 'hasil', tertangkap: true });
    expect(s.skor).toEqual(Object.fromEntries(lain.map((id) => [id, POIN_TEBAK])));

    let t = pilih(pilih(keVoting(), lain[0]!, s.ngibul), lain[1]!, lain[0]!);
    t = game.reduce(t, { jenis: 'detak' }, k(1500 + WAKTU_VOTING + TENGGANG_JARINGAN + 1));
    expect(t).toMatchObject({ tahap: 'hasil', tertangkap: false });
    expect(t.skor[t.ngibul]).toBe(POIN_LOLOS);
    expect(t.skor[lain[0]!]).toBe(POIN_TEBAK);
  });

  it('daftar kata: tiap pasangan berbeda', () => {
    for (const [a, b] of PASANGAN_KATA) expect(a).not.toBe(b);
  });
});
