import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { PesanHost } from '../core/protokol';
import type { StatusSambungan, Transport } from '../core/transport';
import { SesiHost } from './sesi';

class Palsu implements Transport<PesanHost> {
  terkirim: PesanHost[] = [];
  tutup = false;
  pesan!: (m: unknown) => void;
  hadir!: (ids: ReadonlySet<string>) => void;
  status!: (s: StatusSambungan) => void;
  constructor(readonly id: string) {}
  send = async (p: PesanHost) => void this.terkirim.push(p);
  rahasia: { token: string; pesan: PesanHost }[] = [];
  sendRahasia = async (token: string, pesan: PesanHost) => void this.rahasia.push({ token, pesan });
  onMessage = (cb: (m: unknown) => void) => ((this.pesan = cb), () => {});
  onHadir = (cb: (ids: ReadonlySet<string>) => void) => ((this.hadir = cb), () => {});
  onStatus = (cb: (s: StatusSambungan) => void) => ((this.status = cb), () => {});
  close = () => void (this.tutup = true);
}

let dibuka: Palsu[];
let sesi: SesiHost;
const kini = () => dibuka.at(-1)!;
const join = (id: string, nama: string) => kini().pesan({ type: 'join', playerId: id, nama, avatar: 'leo', token: `token-${id}` });

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('BroadcastChannel', undefined);
  dibuka = [];
  sesi = new SesiHost((o) => {
    const t = new Palsu(o.id);
    dibuka.push(t);
    return t;
  });
  sesi.mulai();
  kini().status('tersambung');
  kini().hadir(new Set([kini().id]));
});
afterEach(() => {
  sesi.tutup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('30 join serentak dijawab paling banyak dua siaran', () => {
  vi.advanceTimersByTime(3000);
  const awal = kini().terkirim.length;
  for (let i = 0; i < 30; i++) join(`pemain-${i}`, `N${i}`);
  vi.advanceTimersByTime(2000);
  const siaran = kini().terkirim.slice(awal);
  expect(siaran.length).toBeLessThanOrEqual(2);
  expect(siaran.flatMap((p) => (p.type === 'joined' ? p.playerIds : []))).toHaveLength(30);
});

it('kanal yang ditutup server dibuka ulang dan room-nya tetap', () => {
  join('pemain-a', 'Ani');
  const { kode } = sesi.ambil().room;
  kini().status('putus');
  expect(sesi.ambil().status).toBe('putus');
  vi.advanceTimersByTime(8000);
  expect(dibuka).toHaveLength(2);
  expect(dibuka[0]!.tutup).toBe(true);
  // Percobaan kedua juga gagal: harus mencoba lagi.
  vi.advanceTimersByTime(8000);
  expect(dibuka).toHaveLength(3);
  kini().status('tersambung');
  expect(sesi.ambil()).toMatchObject({ status: 'siap', room: { kode, pemain: [{ nama: 'Ani' }] } });
  vi.advanceTimersByTime(20_000);
  expect(dibuka).toHaveLength(3);
});

it('master yang join terlambat tapi tidak hadir tetap dianggap terputus', () => {
  join('pemain-a', 'Ani');
  join('pemain-b', 'Budi');
  kini().hadir(new Set([kini().id, 'pemain-b']));
  join('pemain-a', 'Ani');
  vi.advanceTimersByTime(18_000);
  expect(sesi.ambil().room.masterId).toBe('pemain-b');
});

it('master yang pergi tepat setelah masuk tetap diganti sekitar 10 detik, bukan lebih lama', () => {
  join('pemain-a', 'Ani');
  join('pemain-b', 'Budi');
  kini().hadir(new Set([kini().id, 'pemain-a', 'pemain-b']));
  kini().hadir(new Set([kini().id, 'pemain-b']));
  vi.advanceTimersByTime(9_000);
  expect(sesi.ambil().room.masterId).toBe('pemain-a');
  vi.advanceTimersByTime(3_000);
  expect(sesi.ambil().room.masterId).toBe('pemain-b');
});

it('kata rahasia lewat kanal pemilik saja dan tidak pernah ikut siaran umum', () => {
  const ids = ['pemain-a', 'pemain-b', 'pemain-c', 'pemain-d'];
  ids.forEach((id, i) => join(id, `N${i}`));
  kini().hadir(new Set([kini().id, ...ids]));
  const aksi = (a: object) => kini().pesan({ type: 'master', playerId: 'pemain-a', aksi: a });
  aksi({ jenis: 'pilih', gameId: 'ngibul' });
  aksi({ jenis: 'mulai', opsi: { jumlah: 1, waktu: 15 } });
  vi.advanceTimersByTime(3000);
  expect(kini().rahasia.map((r) => r.token).sort()).toEqual(ids.map((id) => `token-${id}`));
  const kata = kini().rahasia.map((r) => (r.pesan as { data: { kata: string } }).data.kata);
  const siaran = JSON.stringify(kini().terkirim);
  for (const k of kata) expect(siaran).not.toContain(`"${k}"`);
  expect(siaran).not.toContain('token-');

  // HP yang masuk lagi mendapat katanya lagi, di kanal barunya.
  kini().rahasia = [];
  kini().pesan({ type: 'join', playerId: 'pemain-b', nama: 'N1', avatar: 'leo', token: 'token-baru' });
  expect(kini().rahasia).toMatchObject([{ token: 'token-baru', pesan: { data: { kata: kata[1] } } }]);

  // Tidak ada yang berubah selain sisa waktu: tidak perlu siaran.
  vi.advanceTimersByTime(2000);
  const awal = kini().terkirim.length;
  vi.advanceTimersByTime(5000);
  expect(kini().terkirim).toHaveLength(awal);
});

it('joystick lewat jalur cadangan ditolak kalau tokennya bukan milik pemain itu', () => {
  join('pemain-a', 'Ani');
  const gerak = (token: string, x: number) => kini().pesan({ type: 'gerak', playerId: 'pemain-a', token, isi: [x, x, 0] });
  gerak('token-orang-lain', 50);
  expect(sesi.gerak.arah('pemain-a')).toBeNull();
  gerak('token-pemain-a', 100);
  expect(sesi.gerak.arah('pemain-a')).toEqual({ x: 1, y: 0 });
});
