import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import type { PesanHost, PesanHp } from '../protokol';
import type { OpsiTransport, StatusSambungan, Transport } from './index';
import { Pendengar } from './pendengar';

const EVENT = 'pesan';

export class TransportSupabase implements Transport<PesanHost | PesanHp> {
  private klien: SupabaseClient;
  private kanalInput: RealtimeChannel;
  private kanalState: RealtimeChannel;
  private pesan = new Pendengar<unknown>();
  private hadir = new Pendengar<ReadonlySet<string>>();
  private status = new Pendengar<StatusSambungan>();
  private siap = { input: false, state: false, rahasia: true };
  private ditutup = false;

  constructor(
    private opsi: OpsiTransport,
    url: string,
    kunci: string,
  ) {
    this.klien = createClient(url, kunci, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storageKey: `mabar-${opsi.id}-${Date.now()}`,
      },
    });
    this.kanalInput = this.klien.channel(`room:${opsi.kode}:input`);
    this.kanalState = this.klien.channel(`room:${opsi.kode}:state`, {
      config: { presence: { key: opsi.id } },
    });

    this.kanalState.on('presence', { event: 'sync' }, () => {
      this.hadir.panggil(new Set(Object.keys(this.kanalState.presenceState())));
    });

    if (opsi.peran === 'host') {
      this.dengar(this.kanalInput);
      this.pantau('input', this.kanalInput);
    } else {
      // HP tidak subscribe ke kanal input supaya jawaban tidak disebar ke semua HP.
      this.siap.input = true;
      this.dengar(this.kanalState);
    }
    this.pantau('state', this.kanalState);
    if (opsi.token) {
      // Baru dianggap tersambung kalau kanal rahasia siap, supaya balasan `join` tidak terlewat.
      this.siap.rahasia = false;
      const kanal = this.kanalRahasia(opsi.token);
      this.dengar(kanal);
      this.pantau('rahasia', kanal);
    }
  }

  private kanalRahasia(token: string) {
    return this.klien.channel(`room:${this.opsi.kode}:p:${token}`);
  }

  private dengar(kanal: RealtimeChannel) {
    kanal.on('broadcast', { event: EVENT }, ({ payload }) => this.pesan.panggil(payload));
  }

  private pantau(nama: 'input' | 'state' | 'rahasia', kanal: RealtimeChannel) {
    kanal.subscribe((status) => {
      if (this.ditutup) return;
      this.siap[nama] = status === 'SUBSCRIBED';
      if (nama === 'state' && status === 'SUBSCRIBED') void kanal.track({});
      this.status.panggil(this.siap.input && this.siap.state && this.siap.rahasia ? 'tersambung' : 'putus');
    });
  }

  async send(pesan: PesanHost | PesanHp) {
    if (this.opsi.peran === 'host') {
      await this.kanalState.send({ type: 'broadcast', event: EVENT, payload: pesan });
      return;
    }
    const hasil = await this.kanalInput.httpSend(EVENT, pesan, { timeout: 5000 });
    if (!hasil.success) throw new Error(hasil.error);
  }

  async sendRahasia(token: string, pesan: PesanHost) {
    // Host tidak ikut subscribe: cukup sekali kirim lewat REST.
    const hasil = await this.kanalRahasia(token).httpSend(EVENT, pesan, { timeout: 5000 });
    if (!hasil.success) throw new Error(hasil.error);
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
    this.ditutup = true;
    this.pesan.kosongkan();
    this.hadir.kosongkan();
    this.status.kosongkan();
    void this.klien.removeAllChannels().then(() => this.klien.realtime.disconnect());
  }
}
