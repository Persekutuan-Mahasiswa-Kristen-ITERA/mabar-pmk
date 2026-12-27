import type { PesanHost, PesanHp } from '../protokol';
import type { OpsiTransport, StatusSambungan, Transport } from './index';
import { Pendengar } from './pendengar';

/**
 * Hanya untuk pengembangan tanpa .env. Pesan lewat BroadcastChannel; kehadiran
 * memakai Web Locks karena kuncinya otomatis lepas saat tab ditutup.
 */
export class TransportAntarTab implements Transport<PesanHost | PesanHp> {
  private masuk: BroadcastChannel;
  private keluar: BroadcastChannel;
  private pesan = new Pendengar<unknown>();
  private hadir = new Pendengar<ReadonlySet<string>>();
  private status = new Pendengar<StatusSambungan>();
  private lepas = new AbortController();
  private selesai!: () => void;
  private jeda: ReturnType<typeof setInterval>;
  private terakhir: string | null = null;

  constructor(opsi: OpsiTransport) {
    const nama = (arah: string) => `room:${opsi.kode}:${arah}`;
    this.masuk = new BroadcastChannel(nama(opsi.peran === 'host' ? 'input' : 'state'));
    this.keluar = new BroadcastChannel(nama(opsi.peran === 'host' ? 'state' : 'input'));
    this.masuk.onmessage = (e) => this.pesan.panggil(e.data);

    const awalan = nama('hadir:');
    const tahan = new Promise<void>((r) => (this.selesai = r));
    navigator.locks
      .request(awalan + opsi.id, { mode: 'shared', signal: this.lepas.signal }, () => tahan)
      .catch(() => {});

    const cek = async () => {
      const { held = [] } = await navigator.locks.query();
      const ids = held.flatMap((k) => (k.name?.startsWith(awalan) ? [k.name.slice(awalan.length)] : []));
      const tanda = [...new Set(ids)].sort().join();
      if (tanda === this.terakhir) return;
      if (this.terakhir === null) this.status.panggil('tersambung');
      this.terakhir = tanda;
      this.hadir.panggil(new Set(ids));
    };
    this.jeda = setInterval(cek, 300);
  }

  async send(pesan: PesanHost | PesanHp) {
    this.keluar.postMessage(pesan);
  }
  onMessage(cb: (mentah: unknown) => void) {
    return this.pesan.tambah(cb);
  }
  onHadir(cb: (ids: ReadonlySet<string>) => void) {
    return this.hadir.tambah(cb);
  }
  onStatus(cb: (status: StatusSambungan) => void) {
    return this.status.tambah(cb);
  }
  close() {
    clearInterval(this.jeda);
    this.selesai();
    this.lepas.abort();
    this.pesan.kosongkan();
    this.hadir.kosongkan();
    this.status.kosongkan();
    this.masuk.close();
    this.keluar.close();
  }
}
