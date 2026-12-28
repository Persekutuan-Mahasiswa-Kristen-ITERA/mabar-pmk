import { bunyikan } from '../../host/suara';
import type { Kualitas } from '../../grafis/kualitas';
import type { PropsHost } from '../tipe';
import type { Adegan } from './adegan';
import type { StateBahtera } from './logika';
import { langkah, TENAGA_SENDIRI, urutkan, type Bahtera, type Kemudi } from './simulasi';

/** Putaran balapan di laptop: baca HP, majukan simulasi, gambar. Tanpa adegan 3D pun balapannya tetap jalan. */

type Masukan = Pick<PropsHost<StateBahtera>, 'state' | 'pemain' | 'gerak' | 'lapor' | 'jeda'>;
export interface Kabar {
  bahtera: { x: number; z: number; s: number; posisi: number; tenaga: number; finis: number | null }[];
  /** Gambar terus tersendat, sebaiknya pindah ke kualitas rendah. */
  tersendat: boolean;
}

const JEDA_KABAR = 100;
const JEDA_LAPOR = 500;
/** Pendayung di jalur cadangan hanya mengirim tiap 2 detik. */
const BASI_KETUK = 5_000;
const FPS_KURANG = 35;
const LAMA_KURANG = 5;

const muatAdegan = () => import('./adegan');
export const siapkanBahtera = () => void muatAdegan().catch(() => {});

export class Balapan {
  private bahtera: Bahtera[] = [];
  private ronde = '';
  private bingkai = 0;
  private terakhir = performance.now();
  private kabarPada = 0;
  private laporPada = 0;
  private kurang = 0;
  private rataan = 1 / 60;
  private adegan: Adegan | null = null;
  private versi = 0;
  readonly catatan = { gambar: 0 };

  constructor(private masukan: () => Masukan, private kabari: (k: Kabar) => void) {
    this.bingkai = requestAnimationFrame(this.putar);
  }

  /** Menolak kalau WebGL atau modelnya gagal dimuat. */
  async pasangAdegan(wadah: HTMLElement, kualitas: Kualitas) {
    const versi = ++this.versi;
    this.lepasAdegan();
    const { buatAdegan } = await muatAdegan();
    if (versi !== this.versi) return;
    const adegan = await buatAdegan(wadah, this.masukan().state.tim.length, kualitas);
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
    this.lepasAdegan();
  }

  private ketuk = (id: string) => Math.max(0, -(this.masukan().gerak(id, BASI_KETUK)?.y ?? 0));

  private kemudi({ state, pemain, gerak }: Masukan): Kemudi[] {
    return state.tim.map((anggota, t) => {
      const pendayung = anggota.filter((id) => id !== state.nakhoda[t] && pemain.some((p) => p.id === id && p.terputusSejak === null));
      const tenaga = pendayung.length ? pendayung.reduce((n, id) => n + this.ketuk(id), 0) / pendayung.length : TENAGA_SENDIRI;
      return { setir: gerak(state.nakhoda[t]!)?.x ?? null, tenaga };
    });
  }

  private putar = (kini: number) => {
    this.bingkai = requestAnimationFrame(this.putar);
    const nyata = (kini - this.terakhir) / 1000;
    this.terakhir = kini;
    const dt = Math.min(0.1, Math.max(0, nyata));
    const m = this.masukan();
    const { state } = m;
    const ronde = `${state.sesi}:${state.indeks}`;
    if (ronde !== this.ronde) {
      this.ronde = ronde;
      this.bahtera = state.laporan.map((b) => ({ ...b }));
    }
    const jalan = state.tahap === 'hasil' || (state.langkah !== 'siap' && !m.jeda);
    if (jalan) {
      const kemudi = this.kemudi(m);
      const waktu = (Date.now() - state.mulaiPada) / 1000;
      const belum = this.bahtera.filter((b) => b.finis === null).length;
      const ulang = Math.ceil(dt / 0.02);
      for (let i = 0; i < ulang; i++) {
        const benturan = langkah(this.bahtera, kemudi, waktu, dt / ulang);
        this.adegan?.benturan(benturan);
        if (benturan.some((b) => b.keras > 2.5)) bunyikan('bentur');
      }
      const finis = this.bahtera.filter((b) => b.finis === null).length < belum;
      if (finis) bunyikan('ambil');
      if (state.tahap === 'ronde' && (finis || kini - this.laporPada > JEDA_LAPOR)) {
        this.laporPada = kini;
        m.lapor(ronde, this.bahtera.map((b) => ({ ...b })));
      }
    }
    if (this.adegan) this.lukis(m, dt);
    if (this.adegan && !document.hidden) this.ukurFps(nyata);
    if (kini - this.kabarPada > JEDA_KABAR) {
      this.kabarPada = kini;
      const urutan = urutkan(this.bahtera);
      this.kabari({
        tersendat: this.kurang > LAMA_KURANG,
        bahtera: this.bahtera.map((b, t) => ({ x: b.x, z: b.z, s: b.s, posisi: urutan.indexOf(t) + 1, tenaga: b.tenaga, finis: b.finis })),
      });
    }
  };

  private lukis({ state, pemain }: Masukan, dt: number) {
    const orang = (id: string) => pemain.filter((p) => p.id === id).map(({ avatar }) => ({ id, avatar }));
    this.adegan!.aturAwak(state.tim.map((anggota, t) => ({
      nakhoda: orang(state.nakhoda[t]!)[0] ?? null,
      pendayung: anggota.filter((id) => id !== state.nakhoda[t]).flatMap(orang),
    })));
    const menang = state.tahap === 'hasil' ? state.hasil.findIndex((h) => h.urutan === 1) : null;
    this.adegan!.gambar({ bahtera: this.bahtera, menujuMulai: state.langkah === 'siap' ? (state.mulaiPada - Date.now()) / 1000 : -1, ketuk: this.ketuk, menang }, dt);
    this.catatan.gambar++;
  }

  private ukurFps(dt: number) {
    if (dt <= 0 || dt > 0.5) return;
    this.rataan += (dt - this.rataan) * 0.04;
    this.kurang = this.rataan > 1 / FPS_KURANG ? this.kurang + dt : 0;
  }
}
