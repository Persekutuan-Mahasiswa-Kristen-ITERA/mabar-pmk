import { describe, expect, it } from 'vitest';
import { PesanHp } from './protokol';
import { alihkanMaster, buatRoom, catatKehadiran, gabung, keluarkan, statePublik, type Room } from './room';

const join = (id: string, nama: string) => ({ type: 'join' as const, playerId: id, nama, avatar: 'leo' as const, token: `token-${id}` });
const masuk = (room: Room, id: string, nama: string, kini = 0): Room => {
  const h = gabung(room, join(id, nama), kini);
  if ('tolak' in h) throw new Error(h.tolak);
  return h.room;
};
const bertiga = () => masuk(masuk(masuk(buatRoom('ABCD'), 'a', 'Ani', 1), 'b', 'Budi', 2), 'c', 'Cici', 3);

describe('gabung', () => {
  it('pemain pertama jadi master', () => expect(bertiga().masterId).toBe('a'));

  it.each([
    ['   ', 'nama_kosong'],
    ['\u200b\u0000', 'nama_kosong'],
    ['Ani\u200b', 'nama_kembar'],
    [' BUDI ', 'nama_kembar'],
    ['x'.repeat(17), 'nama_panjang'],
  ])('menolak nama %j', (nama, tolak) => {
    expect(gabung(bertiga(), join('d', nama), 0)).toEqual({ tolak });
  });

  it('menolak pemain ke-31, tapi pemain lama tetap bisa kembali', () => {
    let room = buatRoom('ABCD');
    for (let i = 0; i < 30; i++) room = masuk(room, `p${i}`, `N${i}`);
    expect(gabung(room, join('baru', 'Baru'), 0)).toEqual({ tolak: 'penuh' });
    expect(gabung(room, join('p7', 'N7'), 0)).toHaveProperty('room');
  });

  it('sambung ulang memulihkan nama dan skor dari host', () => {
    let room = bertiga();
    room = { ...room, pemain: room.pemain.map((p) => (p.id === 'b' ? { ...p, skor: 700, terputusSejak: 5 } : p)) };
    room = masuk(room, 'b', 'Nama Lain');
    expect(room.pemain).toHaveLength(3);
    expect(room.pemain[1]).toMatchObject({ nama: 'Budi', skor: 700, terputusSejak: null });
  });
});

describe('master', () => {
  it('pindah setelah lebih dari 10 detik ke pemain tersambung tertua', () => {
    const room = catatKehadiran(bertiga(), new Set(['c', 'b']), 1000);
    expect(alihkanMaster(room, 11_000).masterId).toBe('a');
    expect(alihkanMaster(room, 11_001).masterId).toBe('b');
  });

  it('tidak pindah kalau master kembali sebelum 10 detik', () => {
    const putus = catatKehadiran(bertiga(), new Set(['b', 'c']), 1000);
    const kembali = catatKehadiran(putus, new Set(['a', 'b', 'c']), 5000);
    expect(alihkanMaster(kembali, 60_000).masterId).toBe('a');
  });

  it('tetap kalau semua terputus, lalu pindah ke yang pertama kembali', () => {
    const kosong = catatKehadiran(bertiga(), new Set(), 0);
    expect(alihkanMaster(kosong, 99_000).masterId).toBe('a');
    expect(alihkanMaster(catatKehadiran(kosong, new Set(['c']), 99_000), 99_000).masterId).toBe('c');
  });
});

describe('keluarkan', () => {
  it('hanya oleh master, tidak bisa diri sendiri, dan id-nya diblokir', () => {
    const room = bertiga();
    expect(keluarkan(room, 'b', 'c')).toBe(room);
    expect(keluarkan(room, 'a', 'a')).toBe(room);
    const baru = keluarkan(room, 'a', 'b');
    expect(baru.pemain.map((p) => p.id)).toEqual(['a', 'c']);
    expect(gabung(baru, join('b', 'Budi Baru'), 0)).toEqual({ tolak: 'dikeluarkan' });
  });
});

it('catatKehadiran mengembalikan objek yang sama kalau tidak ada perubahan', () => {
  const room = bertiga();
  expect(catatKehadiran(room, new Set(['a', 'b', 'c', 'host:x']), 1)).toBe(room);
});

it('state publik tidak memuat daftar blokir', () => {
  expect(Object.keys(statePublik(bertiga())).sort()).toEqual(['fase', 'game', 'kode', 'masterId', 'pemain']);
});

it('pesan rusak ditolak skema', () => {
  for (const p of [null, 'x', {}, { type: 'join', playerId: 'pendek', nama: 'A', avatar: 'leo', token: 'token-abc' },
    { type: 'join', playerId: '12345678', nama: 'A', avatar: 'setan' },
    { type: 'master', playerId: '12345678', aksi: { jenis: 'hapus' } }]) {
    expect(PesanHp.safeParse(p).success).toBe(false);
  }
});
