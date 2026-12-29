import { Vector3, type Scene, type WebGLRenderer } from 'three';
import type { AvatarId } from '../core/avatar';
import type { Dunia } from './alam';
import type { GudangModel, Tokoh } from './gudang';
import type { Kualitas } from './kualitas';
import { gerakkanTokoh, hadapkan, halus, Lukisan } from './lukisan';
import { rentang, type Cipratan } from './partikel';
import { buang } from './toon';

/** Adegan tempat para pemain hanya berdiri dan bereaksi: lobby, podium, dan panggung kuis. */

export interface OrangBerdiri {
  id: string;
  avatar: AvatarId;
  warna: string;
  /** 0 sampai 1. Mulai 0,3 ikut melompat-lompat. */
  sorak?: number;
  sedih?: number;
  pikir?: number;
  /** Melompat sekali saat berubah jadi true. */
  loncat?: boolean;
  /** Putaran badan; bawaannya menghadap kamera. */
  hadap?: number | undefined;
}

interface Hadirin {
  avatar: AvatarId;
  warna: string;
  tokoh: Tokoh;
  umur: number;
  di: Vector3;
  sorak: number;
  sedih: number;
  pikir: number;
  loncat: boolean;
  /** Detik sejak lompatan terakhir. */
  sejak: number;
}
const LAMA_LONCAT = 0.42;

export class Barisan {
  private hadirin = new Map<string, Hadirin>();

  constructor(private adegan: Scene, private gudang: GudangModel, private cipratan: Cipratan, private diam: boolean) {}

  /** `letak` harus memuat semua `orang`. */
  perbarui(orang: readonly OrangBerdiri[], letak: ReadonlyMap<string, Vector3>, waktu: number, dt: number) {
    for (const [id, h] of this.hadirin) {
      const o = orang.find((x) => x.id === id);
      if (o && o.avatar === h.avatar && o.warna === h.warna) continue;
      this.adegan.remove(h.tokoh.akar);
      this.hadirin.delete(id);
    }
    orang.forEach((o, i) => {
      let h = this.hadirin.get(o.id);
      const tuju = letak.get(o.id)!;
      if (!h) {
        h = { avatar: o.avatar, warna: o.warna, tokoh: this.gudang.tokoh(o.avatar, o.warna), umur: this.diam ? 9 : 0, di: tuju.clone(), sorak: 0, sedih: 0, pikir: 0, loncat: !!o.loncat, sejak: 9 };
        h.tokoh.akar.rotation.y = o.hadap ?? Math.PI;
        this.adegan.add(h.tokoh.akar);
        this.hadirin.set(o.id, h);
      }
      const sebelum = h.umur;
      h.umur += dt;
      h.sejak = o.loncat && !h.loncat ? 0 : h.sejak + dt;
      h.loncat = !!o.loncat;
      h.di.lerp(tuju, halus(6, dt));
      const ganti = this.diam ? 1 : halus(9, dt);
      h.sorak += ((h.umur < 1.3 ? 1 : o.sorak ?? 0) - h.sorak) * ganti;
      h.sedih += ((o.sedih ?? 0) - h.sedih) * ganti;
      h.pikir += ((h.umur < 1.3 ? 0 : o.pikir ?? 0) - h.pikir) * ganti;
      // Datang dengan melompat turun, lalu mendarat empuk.
      const jatuh = Math.max(0, 1 - h.umur / 0.55);
      if (sebelum < 0.55 && h.umur >= 0.55) for (let k = 0; k < 8; k++) this.cipratan.sembur(h.di.x + rentang(0.4), h.di.y + 0.1, h.di.z + 0.3, rentang(2), 1.5 + Math.random(), rentang(2), 0.05 + Math.random() * 0.05);
      const w = waktu + i * 1.7;
      const empuk = h.umur > 0.55 ? Math.exp(-(h.umur - 0.55) * 7) * Math.cos((h.umur - 0.55) * 16) * 0.22 : 0;
      const sorak = o.sorak ?? 0;
      const lompat = this.diam ? 0 : (sorak >= 0.3 ? Math.abs(Math.sin(waktu * 5.5 + i)) * 0.35 * sorak : 0) + (h.sejak < LAMA_LONCAT ? Math.sin((h.sejak / LAMA_LONCAT) * Math.PI) * 0.45 : 0);
      const { akar } = h.tokoh;
      akar.position.set(h.di.x, h.di.y + jatuh * jatuh * 5 + lompat, h.di.z);
      akar.scale.set(1 + empuk * 0.6, 1 - empuk + Math.sin(w * 2.2) * 0.012, 1 + empuk * 0.6);
      hadapkan(akar, o.hadap ?? Math.PI, 8, dt);
      gerakkanTokoh(h.tokoh, w, h);
    });
  }

  /** Letak sebenarnya, yang masih bergeser ke tujuannya. */
  di = (id: string) => this.hadirin.get(id)!.di;

  buang() {
    for (const h of this.hadirin.values()) buang(h.tokoh.akar);
  }
}

/** Bisa lama terbuka: 30 fps cukup dan laptop tetap dingin. */
const JEDA = 1000 / 32;
const FPS_KURANG = 20;
const LAMA_KURANG = 5;

/** Lukisan yang memutar dirinya sendiri, tidak lewat simulasi. */
export abstract class LukisanSantai extends Lukisan {
  /** Dipanggil sekali kalau gambarnya terus tersendat. */
  tersendat: (() => void) | null = null;
  protected barisan: Barisan;
  private bingkai = 0;
  private terakhir = performance.now();
  private rataan = JEDA / 1000;
  private kurang = 0;

  constructor(wadah: HTMLElement, renderer: WebGLRenderer, gudang: GudangModel, kualitas: Kualitas, dunia: Dunia, cakupan: number) {
    super(wadah, renderer, gudang, kualitas, dunia, cakupan);
    this.barisan = new Barisan(this.adegan, gudang, this.cipratan, this.diam);
    this.bingkai = requestAnimationFrame(this.putar);
  }

  protected abstract gambar(dt: number): void;

  private putar = () => {
    this.bingkai = requestAnimationFrame(this.putar);
    const kini = performance.now();
    if (kini - this.terakhir < JEDA) return;
    const nyata = (kini - this.terakhir) / 1000;
    this.terakhir = kini;
    this.gambar(Math.min(nyata, 0.1));
    // Jeda panjang berarti tabnya disembunyikan, bukan laptopnya lambat.
    if (nyata > 0.5) return;
    this.rataan += (nyata - this.rataan) * 0.06;
    this.kurang = this.rataan > 1 / FPS_KURANG ? this.kurang + nyata : 0;
    if (this.kurang > LAMA_KURANG) {
      this.tersendat?.();
      this.tersendat = null;
    }
  };

  override tutup() {
    cancelAnimationFrame(this.bingkai);
    this.barisan.buang();
    super.tutup();
  }
}
