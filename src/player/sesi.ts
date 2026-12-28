import { z } from 'zod';
import { buatId } from '../core/kode';
import { AvatarSchema, PesanHost, type AksiMaster, type AlasanTolak, type PesanHp, type StatePublik } from '../core/protokol';
import { baca, simpan } from '../core/simpanan';
import { Toko } from '../core/toko';
import { GerakHp } from './gerak';
import { AWALAN_HOST, buatTransport, type OpsiTransport, type Transport } from '../core/transport';

const Identitas = z.object({
  id: z.string(),
  nama: z.string(),
  avatar: AvatarSchema,
  /** Room terakhir yang menerima pemain ini. */
  kode: z.string().nullable(),
});
export type Identitas = z.infer<typeof Identitas>;

const TUNGGU_SERVER = 10_000;
const TUNGGU_BALASAN = 5_000;
const JEDA_COBA_MAKS = 15_000;
const TUNGGU_RAHASIA = 2_500;
const storage = () => localStorage;

/** Untuk mencoba sendirian: `?p=2` memberi identitas lain, supaya beberapa tab bisa jadi beberapa pemain. */
const kunciIdentitas = () => {
  const p = new URLSearchParams(location.search).get('p');
  return p ? `mabar:pemain:${p}` : 'mabar:pemain';
};

export interface StatePemain {
  tahap: 'form' | 'menghubungkan' | 'masuk' | 'tidak-ditemukan' | 'server-gagal' | 'dikeluarkan';
  identitas: Identitas;
  tolak: Exclude<AlasanTolak, 'dikeluarkan'> | null;
  galat: string | null;
  room: StatePublik | null;
  rahasia: { roundId: string; data: unknown } | null;
  /** Setelah masuk: apakah HP ini dan layar sama-sama tersambung. */
  sambungan: 'ok' | 'hp-putus' | 'layar-putus';
}

type Buka = (opsi: OpsiTransport & { peran: 'hp' }) => Transport<PesanHp>;

export class SesiPemain extends Toko<StatePemain> {
  readonly gerak = new GerakHp({
    tawaran: (sdp) => this.kirim({ type: 'tawaran', playerId: this.ambil().identitas.id, token: this.token, sdp }),
    cadangan: (isi) => this.kirim({ type: 'gerak', playerId: this.ambil().identitas.id, token: this.token, isi }),
    jumlahPemain: () => this.ambil().room?.pemain.length ?? 1,
  });
  private transport: Transport<PesanHp> | null = null;
  private tersambung = false;
  /** null: presence belum diterima sejak sambungan ini dibuat. */
  private adaLayar: boolean | null = null;
  private gagalBerturut = 0;
  private dijawab = false;
  private batas: ReturnType<typeof setTimeout> | undefined;
  private kunci = kunciIdentitas();
  /** Cukup baru tiap halaman dibuka: host memakai yang terakhir dikirim. */
  private token = buatId();
  private tagih: ReturnType<typeof setTimeout> | undefined;

  constructor(
    readonly kode: string,
    private buka: Buka = buatTransport,
  ) {
    super({
      tahap: 'form',
      identitas: baca(storage, kunciIdentitas(), Identitas) ?? { id: buatId(), nama: '', avatar: 'dombi', kode: null },
      tolak: null,
      galat: null,
      room: null,
      rahasia: null,
      sambungan: 'ok',
    });
  }

  /** Setelah refresh, langsung masuk lagi tanpa mengisi form. */
  mulai = () => {
    document.addEventListener('visibilitychange', this.saatTerlihat);
    if (this.ambil().identitas.kode === this.kode) this.sambungkan();
  };

  tutup = () => {
    document.removeEventListener('visibilitychange', this.saatTerlihat);
    this.gerak.tutup();
    this.putuskan();
  };

  masuk = (nama: string, avatar: Identitas['avatar']) => {
    this.ubah({ identitas: { ...this.ambil().identitas, nama, avatar } });
    simpan(storage, this.kunci, this.ambil().identitas);
    this.sambungkan();
  };

  sambungkan = () => {
    this.putuskan();
    if (this.ambil().tahap !== 'masuk') this.ubah({ tahap: 'menghubungkan', tolak: null, galat: null });
    try {
      this.transport = this.buka({ peran: 'hp', kode: this.kode, id: this.ambil().identitas.id, token: this.token });
    } catch (e) {
      this.ubah({ tahap: 'server-gagal', galat: e instanceof Error ? e.message : String(e) });
      return;
    }
    this.transport.onMessage(this.terima);
    this.transport.onHadir((ids) => {
      this.adaLayar = [...ids].some((id) => id.startsWith(AWALAN_HOST));
      if (this.ambil().tahap !== 'masuk') return;
      const pulih = this.adaLayar && this.ambil().sambungan !== 'ok';
      this.ubah({ sambungan: this.adaLayar ? 'ok' : 'layar-putus', ...(pulih && { galat: null }) });
      if (pulih) this.gerak.ulang();
    });
    this.transport.onStatus((s) => {
      this.tersambung = s === 'tersambung';
      if (this.tersambung) void this.kirimJoin();
      else if (this.ambil().tahap === 'masuk') {
        this.ubah({ sambungan: 'hp-putus' });
        this.pasangBatas(TUNGGU_SERVER);
      }
    });
    this.pasangBatas(TUNGGU_SERVER);
  };

  /** Perintah master. Kegagalan kirim ditampilkan lewat `galat`. */
  perintah = async (aksi: AksiMaster) => {
    if (this.ambil().sambungan !== 'ok') {
      this.ubah({ galat: 'Layar belum tersambung. Tunggu sebentar, lalu coba lagi.' });
      return;
    }
    this.ubah({ galat: null });
    try {
      await this.kirim({ type: 'master', playerId: this.ambil().identitas.id, aksi });
    } catch {
      this.ubah({ galat: 'Perintah gagal terkirim. Coba lagi.' });
    }
  };

  /** Input game. Menolak kalau tidak mungkin sampai ke layar, supaya pemain bisa mengirim ulang. */
  input = async (roundId: string, data: unknown) => {
    if (this.ambil().sambungan !== 'ok') throw new Error('Layar belum tersambung');
    await this.kirim({ type: 'input', playerId: this.ambil().identitas.id, roundId, data });
  };

  private async kirim(pesan: PesanHp) {
    if (!this.transport) throw new Error('Belum tersambung');
    await this.transport.send(pesan);
  }

  private putuskan() {
    clearTimeout(this.batas);
    clearTimeout(this.tagih);
    this.tagih = undefined;
    this.tersambung = false;
    this.adaLayar = null;
    this.transport?.close();
    this.transport = null;
  }

  /** Browser HP membekukan tab saat layar mati, jadi sambungan dicek ulang begitu menyala. */
  private saatTerlihat = () => {
    if (document.visibilityState !== 'visible' || this.ambil().tahap !== 'masuk') return;
    if (this.tersambung && this.adaLayar) void this.kirimJoin();
    else this.sambungkan();
  };

  private async kirimJoin() {
    const { id, nama, avatar } = this.ambil().identitas;
    const transport = this.transport;
    clearTimeout(this.batas);
    this.dijawab = false;
    let terkirim = true;
    try {
      await transport?.send({ type: 'join', playerId: id, nama, avatar, token: this.token });
    } catch {
      terkirim = false;
    }
    // Sudah diganti, dijawab, atau ditolak selama menunggu.
    if (this.transport !== transport || !transport) return;
    if (this.dijawab) return;
    if (terkirim) this.pasangBatas(TUNGGU_BALASAN);
    else this.gagal('server-gagal');
  }

  private pasangBatas(ms: number) {
    clearTimeout(this.batas);
    this.batas = setTimeout(this.habisWaktu, ms);
  }

  private habisWaktu = () => this.gagal(this.tersambung ? 'tidak-ditemukan' : 'server-gagal');

  private gagal(tahapBaru: 'tidak-ditemukan' | 'server-gagal') {
    if (this.ambil().tahap !== 'masuk') {
      this.putuskan();
      this.ubah({ tahap: tahapBaru, galat: null });
      return;
    }
    // Layar memang pergi: tunggu saja, host akan menyiarkan state begitu kembali.
    if (this.tersambung && this.adaLayar === false) return;
    // Selain itu soketnya mungkin mati diam-diam, jadi buat sambungan baru dengan jeda yang makin panjang.
    this.ubah({ sambungan: 'hp-putus' });
    const jeda = this.gagalBerturut === 0 ? 0 : Math.min(2000 * 2 ** this.gagalBerturut, JEDA_COBA_MAKS);
    this.gagalBerturut++;
    clearTimeout(this.batas);
    this.batas = setTimeout(this.sambungkan, jeda);
  }

  /** Pesan rahasia bisa hilang di jalan. `join` ulang membuat host mengirimnya lagi. */
  private tagihRahasia() {
    const kurang = () => {
      const { room, rahasia, identitas } = this.ambil();
      const game = room?.game;
      return game?.fase === 'main' && game.tahap === 'ronde' && game.punyaRahasia.includes(identitas.id) && rahasia?.roundId !== game.roundId;
    };
    if (this.tagih !== undefined || !kurang()) return;
    this.tagih = setTimeout(() => {
      this.tagih = undefined;
      if (kurang()) void this.kirimJoin();
    }, TUNGGU_RAHASIA);
  }

  private terima = (mentah: unknown) => {
    const hasil = PesanHost.safeParse(mentah);
    if (!hasil.success) return;
    const pesan = hasil.data;
    const { identitas, tahap } = this.ambil();

    if (pesan.type === 'rejected') {
      if (pesan.playerId !== identitas.id) return;
      this.putuskan();
      if (pesan.alasan === 'dikeluarkan') this.ubah({ tahap: 'dikeluarkan', room: null });
      else this.ubah({ tahap: 'form', tolak: pesan.alasan, room: null });
      return;
    }

    if (pesan.type === 'secret') {
      this.ubah({ rahasia: { roundId: pesan.roundId, data: pesan.data } });
      return;
    }

    if (pesan.type === 'jawaban') {
      this.gerak.jawaban(pesan.sdp);
      return;
    }

    const saya = pesan.state.pemain.find((p) => p.id === identitas.id);
    if (pesan.type === 'joined' && pesan.playerIds.includes(identitas.id) && saya) {
      clearTimeout(this.batas);
      this.dijawab = true;
      this.gagalBerturut = 0;
      const baru = { ...identitas, nama: saya.nama, avatar: saya.avatar, kode: this.kode };
      simpan(storage, this.kunci, baru);
      this.ubah({ tahap: 'masuk', identitas: baru, room: pesan.state, sambungan: 'ok', tolak: null, galat: null });
      this.tagihRahasia();
      return;
    }
    if (tahap !== 'masuk') return;
    this.ubah({ room: pesan.state });
    this.tagihRahasia();
    // Host tidak mengenal kita lagi (misalnya room dibuat ulang): minta masuk lagi.
    if (!saya) void this.kirimJoin();
  };
}
