import { expect, it } from 'vitest';
import { buatRoom, gabung, statePublik, type Room } from '../core/room';
import { gamePublik, jalankan, perintahMaster } from '../host/permainan';
import { DAFTAR_GAME } from './daftar';
import { GAME_HOST } from './host';
import { GAME_HP } from './player';

const cari = (id: string) => GAME_HOST[id]?.logika;
const sendirian = (coba: boolean): Room => {
  const h = gabung(buatRoom('ABCD'), { type: 'join', playerId: 'a', nama: 'A', avatar: 'leo', token: 'token-aa' }, 0);
  if ('tolak' in h) throw new Error(h.tolak);
  return { ...h.room, coba };
};
const OPSI: Record<string, unknown> = {
  kuis: { kelompok: 'umum', kategori: 'dunia', jumlah: 5, waktu: 10 },
  angka: { jumlah: 5, waktu: 15 }, gambar: { jumlah: 3, waktu: 45 }, ngibul: { jumlah: 1, waktu: 15 }, bahtera: { jumlah: 1, waktu: 2 },
  manna: { jumlah: 1, waktu: 30 }, sumo: { jumlah: 1, waktu: 30 }, labirin: { jumlah: 1, waktu: 2 },
};

it.each(DAFTAR_GAME)('mode coba: $nama tamat dengan 1 pemain', ({ id, minPemain }) => {
  expect(GAME_HP[id]).toBeDefined();
  const pilih = { jenis: 'pilih', gameId: id } as const;
  if (minPemain > 1) expect(perintahMaster(sendirian(false), cari, 'a', pilih, 0).fase).toBe('lobby');
  let r = perintahMaster(perintahMaster(sendirian(true), cari, 'a', pilih, 0), cari, 'a', { jenis: 'mulai', opsi: OPSI[id] }, 0);
  expect(r.fase).toBe('main');
  const logika = cari(id)!;
  for (let kini = 0; kini < 900_000 && logika.tahap(r.game!.state) !== 'juara'; kini += 1000) {
    r = jalankan(r, cari, { jenis: logika.tahap(r.game!.state) === 'hasil' ? 'lanjut' : 'detak' }, kini);
  }
  expect(logika.tahap(r.game!.state)).toBe('juara');
  expect(statePublik(r, gamePublik(r, cari, 0)).coba).toBe(true);
});
