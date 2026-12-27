import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { PesanHost, PesanHp, StatePublik } from '../core/protokol';
import type { StatusSambungan, Transport } from '../core/transport';
import { SesiPemain } from './sesi';

class Palsu implements Transport<PesanHp> {
  terkirim: PesanHp[] = [];
  pesan!: (m: unknown) => void;
  hadir!: (ids: ReadonlySet<string>) => void;
  status!: (s: StatusSambungan) => void;
  send = async (p: PesanHp) => {
    if (gagalKirim) throw new Error('429');
    this.terkirim.push(p);
  };
  rahasia: { token: string; pesan: PesanHost }[] = [];
  sendRahasia = async (token: string, pesan: PesanHost) => void this.rahasia.push({ token, pesan });
  onMessage = (cb: (m: unknown) => void) => ((this.pesan = cb), () => {});
  onHadir = (cb: (ids: ReadonlySet<string>) => void) => ((this.hadir = cb), () => {});
  onStatus = (cb: (s: StatusSambungan) => void) => ((this.status = cb), () => {});
  close = () => {};
}

let gagalKirim = false;
let dibuka: Palsu[];
let sesi: SesiPemain;
let terlihat: () => void;
const kini = () => dibuka.at(-1)!;
const jawab = () => {
  const { id, nama, avatar } = sesi.ambil().identitas;
  const state: StatePublik = { fase: 'lobby', kode: 'ABCD', masterId: id, pemain: [{ id, nama, avatar, skor: 0, tersambung: true }], game: null };
  kini().pesan({ type: 'joined', playerIds: [id], state });
};
const sambung = async () => {
  kini().status('tersambung');
  kini().hadir(new Set(['host:1']));
  await vi.advanceTimersByTimeAsync(0);
};

beforeEach(() => {
  gagalKirim = false;
  dibuka = [];
  vi.useFakeTimers();
  vi.stubGlobal('location', { search: '' });
  vi.stubGlobal('document', {
    visibilityState: 'visible',
    addEventListener: (_: string, cb: () => void) => (terlihat = cb),
    removeEventListener: () => {},
  });
  sesi = new SesiPemain('ABCD', () => {
    const t = new Palsu();
    dibuka.push(t);
    return t;
  });
  sesi.mulai();
  sesi.masuk('Ani', 'leo');
});
afterEach(() => {
  sesi.tutup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('5 detik tanpa balasan: room tidak ditemukan', async () => {
  await sambung();
  await vi.advanceTimersByTimeAsync(5000);
  expect(sesi.ambil().tahap).toBe('tidak-ditemukan');
});

it('join gagal terkirim: masalah server, bukan room tidak ditemukan', async () => {
  gagalKirim = true;
  await sambung();
  expect(sesi.ambil().tahap).toBe('server-gagal');
});

it('soket mati diam-diam: setelah layar menyala, sambungan dibuat baru dalam 5 detik', async () => {
  await sambung();
  jawab();
  expect(sesi.ambil().tahap).toBe('masuk');
  terlihat();
  await vi.advanceTimersByTimeAsync(5001);
  expect(dibuka).toHaveLength(2);
  expect(sesi.ambil().sambungan).toBe('hp-putus');
  await sambung();
  jawab();
  expect(sesi.ambil().sambungan).toBe('ok');
  await vi.advanceTimersByTimeAsync(60_000);
  expect(dibuka).toHaveLength(2);
});

it('layar pergi: HP menunggu tanpa menyambung berulang-ulang', async () => {
  await sambung();
  jawab();
  kini().hadir(new Set());
  await vi.advanceTimersByTimeAsync(60_000);
  expect(sesi.ambil().sambungan).toBe('layar-putus');
  expect(dibuka).toHaveLength(1);
});

it('perintah master yang gagal terkirim diberitahukan', async () => {
  await sambung();
  jawab();
  gagalKirim = true;
  await sesi.perintah({ jenis: 'keluarkan', targetId: 'pemain-b' });
  expect(sesi.ambil().galat).toMatch(/gagal terkirim/);
});

it('layar pergi: perintah dan jawaban ditolak di HP, pesannya hilang setelah pulih', async () => {
  await sambung();
  jawab();
  kini().hadir(new Set());
  await sesi.perintah({ jenis: 'batal' });
  expect(sesi.ambil().galat).toMatch(/Layar belum tersambung/);
  await expect(sesi.input('r', {})).rejects.toThrow();
  kini().hadir(new Set(['host:h']));
  expect(sesi.ambil()).toMatchObject({ sambungan: 'ok', galat: null });
});

it('pesan rahasia yang tidak sampai diminta lagi', async () => {
  await sambung();
  jawab();
  const { id, nama, avatar } = sesi.ambil().identitas;
  const state: StatePublik = {
    fase: 'main', kode: 'ABCD', masterId: id, pemain: [{ id, nama, avatar, skor: 0, tersambung: true }],
    game: { fase: 'main', id: 'ngibul', tahap: 'ronde', roundId: 'r1', data: {}, punyaRahasia: [id] },
  };
  const join = () => kini().terkirim.filter((p) => p.type === 'join').length;
  const awal = join();
  kini().pesan({ type: 'state', state });
  await vi.advanceTimersByTimeAsync(2600);
  expect(join()).toBe(awal + 1);
  kini().pesan({ type: 'secret', roundId: 'r1', data: { kata: 'kopi' } });
  kini().pesan({ type: 'joined', playerIds: [id], state });
  expect(sesi.ambil().rahasia).toEqual({ roundId: 'r1', data: { kata: 'kopi' } });
  await vi.advanceTimersByTimeAsync(10_000);
  expect(join()).toBe(awal + 1);
});
