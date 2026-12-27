import { describe, expect, it } from 'vitest';
import type { AksiMaster } from '../core/protokol';
import { buatRoom, catatKehadiran, gabung, peringkat, type Room } from '../core/room';
import { TENGGANG_JARINGAN } from '../games/alat';
import { buatLogikaKuis, type StateKuis } from '../games/kuis/logika';
import { Soal } from '../games/kuis/soal';
import type { LogikaGame } from '../games/tipe';
import { gamePublik, jalankan, periksaSnapshot, perintahMaster, TENGGANG_KEMBALI, terimaInput } from './permainan';

const bank = [1, 2, 3].map((n) =>
  Soal.parse({ id: `s${n}`, kelompok: 'umum', kategori: 'dunia', tipe: 'isian', pertanyaan: `Soal ${n}`, kunci: ['RAHASIA'] }),
);
const logika = buatLogikaKuis(bank, () => 0) as unknown as LogikaGame;
const cari = (id: string) => (id === 'kuis' ? logika : undefined);
const opsi = { kelompok: 'umum', kategori: 'dunia', jumlah: 5, waktu: 10 };

const lobby = () =>
  ['a', 'b'].reduce<Room>((r, id) => {
    const h = gabung(r, { type: 'join', playerId: id, nama: id, avatar: 'leo', token: `token-${id}` }, 0);
    return 'room' in h ? h.room : r;
  }, buatRoom('ABCD'));
type Perintah = Exclude<AksiMaster, { jenis: 'keluarkan' }>;
const perintah = (r: Room, aksi: Perintah, kini = 1000, oleh = 'a') => perintahMaster(r, cari, oleh, aksi, kini);
const mulai = () => perintah(perintah(lobby(), { jenis: 'pilih', gameId: 'kuis' }), { jenis: 'mulai', opsi });
const st = (r: Room) => r.game!.state as StateKuis;
const id = (r: Room) => logika.roundId(r.game!.state);
const jawab = (r: Room, playerId: string, nilai: string, kini: number, roundId = id(r)) =>
  terimaInput(r, cari, { playerId, roundId, data: { tipe: 'isian', nilai } }, kini);
const detak = (r: Room, kini: number) => jalankan(r, cari, { jenis: 'detak' }, kini);

describe('alur master', () => {
  it('pilih, batal, mulai; dari bukan master diabaikan', () => {
    const l = lobby();
    expect(perintah(l, { jenis: 'pilih', gameId: 'kuis' }, 0, 'b')).toBe(l);
    expect(perintah(l, { jenis: 'pilih', gameId: 'tidak-ada' })).toBe(l);
    const p = perintah(l, { jenis: 'pilih', gameId: 'kuis' });
    expect(p.fase).toBe('pengaturan');
    expect(perintah(p, { jenis: 'batal' })).toMatchObject({ fase: 'lobby', game: null });
    expect(perintah(p, { jenis: 'mulai', opsi: { ...opsi, jumlah: 999 } })).toBe(p);
    expect(perintah(p, { jenis: 'mulai', opsi: { ...opsi, kategori: 'olahraga' } })).toBe(p);
    expect(mulai().fase).toBe('main');
  });

  it('game yang kurang pemain dikunci', () => {
    const sepi = catatKehadiran(lobby(), new Set(), 0);
    expect(perintah(sepi, { jenis: 'pilih', gameId: 'kuis' })).toBe(sepi);
  });

  it('soal kurang dari permintaan: pakai yang tersedia', () => expect(st(mulai()).soal).toHaveLength(3));

  it('lanjut, lewati, akhiri, kembali ke menu; ketukan ganda tidak melompati soal', () => {
    let r = mulai();
    const pertama = id(r);
    r = perintah(r, { jenis: 'lewati', roundId: pertama });
    expect(st(r)).toMatchObject({ indeks: 1, tahap: 'ronde' });
    expect(perintah(r, { jenis: 'lewati', roundId: pertama })).toBe(r);
    expect(perintah(r, { jenis: 'lanjut', roundId: id(r) })).toBe(r);
    r = detak(r, 60_000);
    expect(st(r).tahap).toBe('hasil');
    r = perintah(r, { jenis: 'lanjut', roundId: id(r) }, 61_000);
    expect(st(r)).toMatchObject({ indeks: 2, tahap: 'ronde' });
    expect(perintah(r, { jenis: 'menu', roundId: id(r) })).toBe(r);
    r = perintah(r, { jenis: 'akhiri', roundId: id(r) });
    expect(st(r).tahap).toBe('juara');
    r = perintah(r, { jenis: 'menu', roundId: id(r) });
    expect(r).toMatchObject({ fase: 'lobby', game: null });
    expect(r.pemain).toHaveLength(2);
  });
});

describe('ronde', () => {
  it('kunci tidak ada di state publik sebelum ronde selesai', () => {
    const r = mulai();
    expect(JSON.stringify(gamePublik(r, cari, 1000))).not.toContain('RAHASIA');
    expect(JSON.stringify(gamePublik(detak(r, 60_000), cari, 60_000))).toContain('RAHASIA');
  });

  it('hanya jawaban pertama yang dihitung', () => {
    const r = jawab(mulai(), 'a', 'salah', 2000);
    expect(jawab(r, 'a', 'rahasia', 3000)).toBe(r);
  });

  it('selesai begitu semua yang tersambung menjawab, dan skor tersimpan di pemain', () => {
    let r = jawab(mulai(), 'a', 'rahasia', 6000);
    expect(st(r).tahap).toBe('ronde');
    r = jawab(r, 'b', 'salah', 7000);
    expect(st(r).tahap).toBe('hasil');
    expect(r.pemain.map((p) => p.skor)).toEqual([750, 0]);
  });

  it('pemain yang terputus ditunggu sebentar saja', () => {
    const r = catatKehadiran(jawab(mulai(), 'a', 'rahasia', 2000), new Set(['a']), 2500);
    expect(st(detak(r, 2600)).tahap).toBe('ronde');
    expect(st(detak(r, 2500 + TENGGANG_KEMBALI)).tahap).toBe('hasil');
  });

  it('jawaban telat, dari ronde lain, dari orang luar, atau rusak ditolak', () => {
    const r = mulai();
    expect(jawab(r, 'a', 'rahasia', 11_000 + TENGGANG_JARINGAN + 1)).toBe(r);
    expect(jawab(r, 'a', 'rahasia', 2000, 'ronde-lain')).toBe(r);
    expect(jawab(r, 'orang-luar', 'rahasia', 2000)).toBe(r);
    expect(terimaInput(r, cari, { playerId: 'a', roundId: id(r), data: { tipe: 'isian', nilai: '' } }, 2000)).toBe(r);
  });

  it('jeda host tidak memakan waktu pemain', () => {
    const r = jalankan(mulai(), cari, { jenis: 'geser', ms: 30_000 }, 32_000);
    expect(st(detak(r, 33_000)).tahap).toBe('ronde');
  });
});

it('snapshot yang tidak cocok kembali ke menu dengan pemain yang sama', () => {
  const r = mulai();
  expect(periksaSnapshot(JSON.parse(JSON.stringify(r)) as Room, cari).fase).toBe('main');
  expect(periksaSnapshot({ ...r, game: { id: 'kuis', state: { lama: 1 } } }, cari)).toMatchObject({ fase: 'lobby', game: null, pemain: r.pemain });
});

it('peringkat memberi posisi sama untuk skor sama', () => {
  expect(peringkat([{ skor: 5 }, { skor: 9 }, { skor: 9 }]).map((p) => p.posisi)).toEqual([1, 1, 3]);
});
