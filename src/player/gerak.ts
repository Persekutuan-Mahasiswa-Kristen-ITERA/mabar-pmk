import type { PesanGerak } from '../core/gerak';
import { Toko } from '../core/toko';
import { buatTawaran } from '../core/transport/langsung';

const JEDA_LANGSUNG = 50;
/** Pesan bisa hilang, jadi arah yang sama tetap diulang. */
const ULANG_LANGSUNG = 300;
const ULANG_CADANGAN = 1_000;
/** Jalur cadangan memakai kuota Supabase (100 kejadian per detik, dihitung dua per pesan). */
export const jedaCadangan = (pemain: number) => Math.max(200, pemain * 32);
const BATAS_SAMBUNG = 8_000;
/** Gagal pertama sering cuma karena laptop baru kembali; setelah itu jarang-jarang saja. */
const COBA_LAGI = [3_000, 15_000] as const;

export type Jalur = 'menyambung' | 'langsung' | 'cadangan';

interface Pengirim {
  tawaran(sdp: string): Promise<void>;
  cadangan(isi: PesanGerak): Promise<void>;
  jumlahPemain(): number;
}

/** Sisi HP: joystick lewat WebRTC, dan lewat Supabase selama jalur langsung belum atau tidak bisa dipakai. */
export class GerakHp extends Toko<{ jalur: Jalur }> {
  private pc: RTCPeerConnection | undefined;
  private kanal: RTCDataChannel | undefined;
  private terima: ((sdp: string) => Promise<void>) | undefined;
  private batas: ReturnType<typeof setTimeout> | undefined;
  private detak: ReturnType<typeof setInterval> | undefined;
  private percobaan = 0;
  private gagalBerturut = 0;
  private arah = { x: 0, y: 0 };
  private terkirim = { x: 0, y: 0, pada: 0 };
  private ke = 0;
  private irama: number | undefined;
  /** Hanya mengirim selama joystick tampil, supaya kuota tidak terpakai di layar lain. */
  private aktif = false;

  constructor(private pengirim: Pengirim) {
    super({ jalur: 'menyambung' });
  }

  mulai = () => {
    if (this.detak !== undefined) return;
    this.detak = setInterval(this.kirim, JEDA_LANGSUNG);
    // Diacak supaya 30 HP tidak berkenalan di detik yang sama.
    this.batas = setTimeout(() => void this.sambung(), Math.random() * Math.min(3_000, this.pengirim.jumlahPemain() * 100));
  };

  tutup = () => {
    clearInterval(this.detak);
    this.detak = undefined;
    this.berhenti();
    this.lepas();
    this.ubah({ jalur: 'menyambung' });
  };

  /** Laptop baru kembali: jalur lamanya sudah mati. */
  ulang = () => {
    if (this.detak !== undefined) void this.sambung();
  };

  jawaban = (sdp: string) => {
    const { terima } = this;
    this.terima = undefined;
    terima?.(sdp).catch(() => this.gagal());
  };

  atur = (x: number, y: number, irama?: number) => {
    this.aktif = true;
    this.irama = irama;
    this.arah = { x: Math.round(x * 100), y: Math.round(y * 100) };
    // HP yang baru disembunyikan mungkin tidak sempat menunggu putaran berikutnya.
    if (x === 0 && y === 0) this.kirim();
  };

  berhenti = () => {
    this.arah = { x: 0, y: 0 };
    this.aktif = false;
  };

  private lepas() {
    this.percobaan++;
    clearTimeout(this.batas);
    this.terima = undefined;
    this.kanal = undefined;
    this.pc?.close();
    this.pc = undefined;
  }

  private gagal() {
    this.lepas();
    if (this.detak === undefined) return;
    this.ubah({ jalur: 'cadangan' });
    this.batas = setTimeout(() => void this.sambung(), COBA_LAGI[Math.min(this.gagalBerturut++, 1)]);
  }

  private async sambung() {
    this.lepas();
    if (typeof RTCPeerConnection === 'undefined') return this.ubah({ jalur: 'cadangan' });
    const ini = this.percobaan;
    this.batas = setTimeout(() => this.gagal(), BATAS_SAMBUNG);
    try {
      const { pc, kanal, sdp, terimaJawaban } = await buatTawaran();
      if (ini !== this.percobaan) return pc.close();
      this.pc = pc;
      this.terima = terimaJawaban;
      kanal.onopen = () => {
        if (ini !== this.percobaan) return;
        clearTimeout(this.batas);
        this.kanal = kanal;
        this.gagalBerturut = 0;
        this.ubah({ jalur: 'langsung' });
      };
      const putus = () => {
        if (ini === this.percobaan) this.gagal();
      };
      kanal.onclose = putus;
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') putus();
      };
      await this.pengirim.tawaran(sdp);
    } catch {
      if (ini === this.percobaan) this.gagal();
    }
  }

  private kirim = () => {
    const kini = performance.now();
    const { arah, terkirim } = this;
    if (!this.aktif && terkirim.x === 0 && terkirim.y === 0) return;
    const langsung = this.kanal?.readyState === 'open' ? this.kanal : null;
    const sama = arah.x === terkirim.x && arah.y === terkirim.y;
    const lewat = kini - terkirim.pada;
    // Berhenti harus lebih cepat sampai, tetapi tetap berjeda supaya kuota aman.
    const berhenti = !sama && arah.x === 0 && arah.y === 0;
    const jeda = langsung ? 0 : this.irama ?? jedaCadangan(this.pengirim.jumlahPemain()) * (berhenti ? 0.5 : 1);
    if (lewat < (sama ? (langsung ? ULANG_LANGSUNG : Math.max(ULANG_CADANGAN, this.irama ?? 0)) : jeda)) return;
    this.ke = Math.max(this.ke + 1, Date.now());
    this.terkirim = { ...arah, pada: kini };
    const isi: PesanGerak = [this.ke, arah.x, arah.y];
    if (langsung) langsung.send(JSON.stringify(isi));
    else this.pengirim.cadangan(isi).catch(() => {});
  };
}
