import { bunyikan, suara } from '../../host/suara';
import type { Kualitas } from '../../grafis/kualitas';
import type { PropsHost } from '../tipe';
import type { Adegan } from './adegan';
import type { StateBahtera } from './logika';
import type { Item } from './item';
import { bukaArena, langkah, TENAGA_SENDIRI, urutkan, type Arena, type Kemudi, type Peristiwa } from './simulasi';

/** Putaran balapan di laptop: baca HP, majukan simulasi, gambar. Tanpa adegan 3D pun balapannya tetap jalan. */

type Masukan = Pick<PropsHost<StateBahtera>, 'state' | 'pemain' | 'gerak' | 'lapor' | 'jeda'>;
export interface Kabar {
  bahtera: { x: number; z: number; s: number; posisi: number; tenaga: number; finis: number | null; item: Item | null; kabut: boolean }[];
  /** Gambar terus tersendat, sebaiknya pindah ke kualitas rendah. */
  tersendat: boolean;
}

const JEDA_KABAR = 100;
const JEDA_LAPOR = 500;
/** Pendayung di jalur cadangan hanya mengirim tiap 2 detik. */
const BASI_KETUK = 5_000;
const FPS_KURANG = 35;
const LAMA_KURANG = 5;

function bunyi(p: Peristiwa) {
  if ('keras' in p) { if (p.keras > 2.5) bunyikan('bentur'); }
  else if (p.jenis === 'pakai') bunyikan(p.item);
  else if (p.jenis === 'cahaya') bunyikan('ambil');
  else if (p.jenis === 'arus') bunyikan('angin');
  // Kabutnya sudah berbunyi saat dipakai.
  else if (p.jenis !== 'terkabut') bunyikan(p.jenis);
}

const muatAdegan = () => import('./adegan');
export const siapkanBahtera = () => void muatAdegan().catch(() => {});

export class Balapan {
  private arena: Arena = bukaArena([]);
  private ronde = '';
  private kapal = '';
  private bingkai = 0;
  private detak = 0;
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
    // Tab yang disembunyikan tidak mendapat frame, padahal waktunya tetap jalan.
    this.detak = window.setInterval(() => document.hidden && this.jalan(), 250);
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
    clearInterval(this.detak);
    suara.aturAir(null);
    this.lepasAdegan();
  }

  private ketuk = (id: string) => Math.max(0, -(this.masukan().gerak(id, BASI_KETUK)?.y ?? 0));

  private kemudi({ state, pemain, gerak }: Masukan): Kemudi[] {
    return state.tim.map((anggota, t) => {
      const pendayung = anggota.filter((id) => id !== state.nakhoda[t] && pemain.some((p) => p.id === id && p.terputusSejak === null));
      const tenaga = pendayung.length ? pendayung.reduce((n, id) => n + this.ketuk(id), 0) / pendayung.length : TENAGA_SENDIRI;
      // Tombol item menumpang arah setir: y ke atas. Arahnya sudah dinormalkan, jadi x dikembalikan dulu.
      const arah = gerak(state.nakhoda[t]!);
      const tekan = arah !== null && arah.y < -0.5;
      // Selama tertahan, item yang baru didapat langsung terpakai: orang menekan-nekan sambil mendekati bintang.
      const x = arah && (tekan ? arah.x / -arah.y : arah.x);
      // Geseran kecil berarti belokan yang jauh lebih kecil, jadi menyetir lurus tidak perlu presisi.
      return { setir: x && Math.sign(x) * Math.abs(x) ** 1.5, tenaga, pakai: tekan };
    });
  }

  private putar = () => {
    this.bingkai = requestAnimationFrame(this.putar);
    this.jalan();
  };

  private jalan() {
    const kini = performance.now();
    const nyata = (kini - this.terakhir) / 1000;
    this.terakhir = kini;
    const dt = Math.min(document.hidden ? 1.5 : 0.1, Math.max(0, nyata));
    const m = this.masukan();
    const { state } = m;
    const ronde = `${state.sesi}:${state.indeks}`;
    // Selama memilih kapal, state di logika yang menentukan.
    const kapal = state.laporan.map((b) => b.kapal).join();
    if (ronde !== this.ronde || kapal !== this.kapal) {
      this.ronde = ronde;
      this.kapal = kapal;
      this.arena = bukaArena(state.laporan.map((b) => ({ ...b })));
    }
    const waktu = (Date.now() - state.mulaiPada) / 1000;
    const jalan = state.tahap === 'hasil' || (state.langkah !== 'pilih' && state.langkah !== 'siap' && !m.jeda);
    if (jalan) {
      const kemudi = this.kemudi(m);
      const belum = this.arena.bahtera.filter((b) => b.finis === null).length;
      const ulang = Math.ceil(dt / 0.02);
      let itemBerubah = false;
      for (let i = 0; i < ulang; i++) {
        const terjadi = langkah(this.arena, i ? kemudi.map((k) => ({ ...k, pakai: false })) : kemudi, waktu, dt / ulang);
        this.adegan?.peristiwa(terjadi);
        terjadi.forEach(bunyi);
        itemBerubah ||= terjadi.some((p) => p.jenis === 'pakai' || p.jenis === 'cahaya');
      }
      const finis = this.arena.bahtera.filter((b) => b.finis === null).length < belum;
      if (finis) bunyikan('finis');
      if (state.tahap === 'ronde' && (finis || itemBerubah || kini - this.laporPada > JEDA_LAPOR)) {
        this.laporPada = kini;
        m.lapor(ronde, this.arena.bahtera.map((b) => ({ ...b })));
      }
    }
    const cepat = Math.max(0, ...this.arena.bahtera.map((b) => Math.hypot(b.vx, b.vz)));
    suara.aturAir(m.jeda ? null : 0.35 + Math.min(1, cepat / 20) * 0.65);
    if (this.adegan && !document.hidden) this.lukis(m, dt, waktu);
    if (this.adegan && !document.hidden) this.ukurFps(nyata);
    if (kini - this.kabarPada > JEDA_KABAR) {
      this.kabarPada = kini;
      const urutan = urutkan(this.arena.bahtera);
      this.kabari({
        tersendat: this.kurang > LAMA_KURANG,
        bahtera: this.arena.bahtera.map((b, t) => ({ x: b.x, z: b.z, s: b.s, posisi: urutan.indexOf(t) + 1, tenaga: b.tenaga, finis: b.finis, item: b.item, kabut: b.kabut > 0 })),
      });
    }
  }

  private lukis({ state, pemain }: Masukan, dt: number, waktu: number) {
    const orang = (id: string) => pemain.filter((p) => p.id === id).map(({ avatar }) => ({ id, avatar }));
    this.adegan!.aturAwak(state.tim.map((anggota, t) => ({
      nakhoda: orang(state.nakhoda[t]!)[0] ?? null,
      pendayung: anggota.filter((id) => id !== state.nakhoda[t]).flatMap(orang),
    })));
    const menang = state.tahap === 'hasil' ? state.hasil.findIndex((h) => h.urutan === 1) : null;
    this.adegan!.gambar({ arena: this.arena, waktu, menujuMulai: state.langkah === 'pilih' ? 99 : state.langkah === 'siap' ? (state.mulaiPada - Date.now()) / 1000 : -1, ketuk: this.ketuk, menang }, dt);
    this.catatan.gambar++;
  }

  private ukurFps(dt: number) {
    if (dt <= 0 || dt > 0.5) return;
    this.rataan += (dt - this.rataan) * 0.04;
    this.kurang = this.rataan > 1 / FPS_KURANG ? this.kurang + dt : 0;
  }
}
