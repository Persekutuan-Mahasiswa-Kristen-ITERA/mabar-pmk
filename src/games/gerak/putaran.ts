import type { Kualitas } from '../../grafis/kualitas';
import type { Arah } from '../../core/gerak';
import type { PropsHost } from '../tipe';
import type { StateArena } from './logika';

/** Putaran game joystick 3D di laptop: ronde, langkah waktu tetap, laporan ke logika, lalu gambar. Tanpa gambar pun gamenya tetap jalan. */

const LANGKAH = 1 / 60;
const JEDA_LAPOR = 250;
const JEDA_KABAR = 100;
/** Laptop baru bangun dari tidur: tunggu sampai waktu rondenya digeser. */
const LOMPATAN = 1_500;
const TUNGGU_GESER = 500;
/** Tab yang disembunyikan tidak mendapat frame, dan timernya hanya berdetak sekitar sekali per detik. */
const DETAK_SEMBUNYI = 250;
const FPS_KURANG = 35;
const LAMA_KURANG = 5;

export interface Masukan<L> extends Pick<PropsHost<StateArena<L>>, 'state' | 'pemain' | 'jeda'> {
  gerak(id: string): Arah | null;
  lapor(roundId: string, laporan: L): void;
}

export interface AdeganPutaran<B> {
  gambar(bingkai: B, dt: number): void;
  tutup(): void;
}
export type BuatAdegan<B> = (wadah: HTMLElement, kualitas: Kualitas) => Promise<AdeganPutaran<B>>;

export interface Kabar<K> {
  /** Gambar terus tersendat, sebaiknya pindah ke kualitas rendah. */
  tersendat: boolean;
  isi: K;
}

/** `L` laporan yang disimpan, `B` yang dibaca adegan tiap frame, `K` yang dibaca panel di layar. */
export abstract class Putaran<L, B, K> {
  private bingkai = 0;
  private detak = 0;
  private frame = performance.now();
  private jam = Date.now();
  private ronde = '';
  private tabungan = 0;
  private berubah = false;
  private laporPada = 0;
  private kabarPada = 0;
  private tahanSampai = 0;
  private lewat = 0;
  private rataan = 1 / 60;
  private kurang = 0;
  private versi = 0;
  private adegan: AdeganPutaran<B> | null = null;

  constructor(protected masukan: () => Masukan<L>, private kabari: (k: Kabar<K>) => void, private muat: () => Promise<{ buatAdegan: BuatAdegan<B> }>) {
    this.bingkai = requestAnimationFrame(this.putar);
    this.detak = window.setInterval(() => document.hidden && this.jalan(), DETAK_SEMBUNYI);
  }

  /** Ronde baru, atau laptop baru di-refresh di tengah ronde. */
  protected abstract buka(state: StateArena<L>): void;
  /** Satu langkah simulasi selama `dt` detik. `lewat` dalam ms sejak mulai. */
  protected abstract maju(dt: number, lewat: number, masukan: Masukan<L>): void;
  protected abstract laporan(): L;
  protected abstract bacaAdegan(masukan: Masukan<L>, lewat: number): B;
  protected abstract bacaPanel(masukan: Masukan<L>, lewat: number): K;

  /** Perubahan biasa digabung; yang penting (jatuh, finis) langsung dilaporkan. */
  protected tandai(segera = false) {
    this.berubah = true;
    if (segera) this.laporPada = 0;
  }

  /** Menolak kalau WebGL atau modelnya gagal dimuat. */
  async pasangAdegan(wadah: HTMLElement, kualitas: Kualitas) {
    const versi = ++this.versi;
    this.lepasAdegan();
    const { buatAdegan } = await this.muat();
    if (versi !== this.versi) return;
    const adegan = await buatAdegan(wadah, kualitas);
    if (versi !== this.versi) return adegan.tutup();
    this.adegan = adegan;
    this.kurang = 0;
    this.rataan = 1 / 60;
  }

  private lepasAdegan() {
    this.adegan?.tutup();
    this.adegan = null;
  }

  tutup() {
    this.versi++;
    cancelAnimationFrame(this.bingkai);
    clearInterval(this.detak);
    this.lepasAdegan();
  }

  private putar = () => {
    this.bingkai = requestAnimationFrame(this.putar);
    this.jalan();
  };

  private jalan() {
    const kini = performance.now();
    const nyata = (kini - this.frame) / 1000;
    this.frame = kini;
    const m = this.masukan();
    const { state } = m;
    const ronde = `${state.sesi}:${state.indeks}`;
    if (ronde !== this.ronde) {
      this.ronde = ronde;
      this.tabungan = this.lewat = 0;
      this.berubah = false;
      this.buka(state);
    }
    const jam = Date.now();
    if (jam - this.jam > LOMPATAN) this.tahanSampai = jam + TUNGGU_GESER;
    this.jam = jam;
    const berhenti = m.jeda || jam < this.tahanSampai;
    // Setelah ronde selesai arenanya dibiarkan seperti terakhir terlihat.
    if (!berhenti && state.tahap === 'ronde') this.lewat = jam - state.mulaiPada;
    const jalan = !berhenti && state.tahap === 'ronde' && state.langkah === 'main' && this.lewat < state.durasi;
    if (jalan) {
      this.tabungan += Math.min(nyata, document.hidden ? LOMPATAN / 1000 : 0.1);
      for (; this.tabungan >= LANGKAH; this.tabungan -= LANGKAH) this.maju(LANGKAH, this.lewat, m);
    }
    if (this.adegan && !document.hidden) {
      this.adegan.gambar(this.bacaAdegan(m, this.lewat), Math.min(nyata, 0.1));
      if (nyata > 0 && nyata < 0.5) {
        this.rataan += (nyata - this.rataan) * 0.04;
        this.kurang = this.rataan > 1 / FPS_KURANG ? this.kurang + nyata : 0;
      }
    }
    if (this.berubah && (!jalan || kini - this.laporPada >= JEDA_LAPOR)) {
      this.berubah = false;
      this.laporPada = kini;
      m.lapor(ronde, this.laporan());
    }
    if (kini - this.kabarPada >= JEDA_KABAR) {
      this.kabarPada = kini;
      this.kabari({ tersendat: this.kurang > LAMA_KURANG, isi: this.bacaPanel(m, this.lewat) });
    }
  }
}
