import { BoxGeometry, Color, CylinderGeometry, MathUtils, Object3D, Vector3, type WebGLRenderer } from 'three';
import { AVATAR_ID, type AvatarId } from '../core/avatar';
import { GudangModel, type Tokoh } from '../grafis/gudang';
import type { Kualitas } from '../grafis/kualitas';
import { buatRenderer, gerakkanTokoh, halus, Lukisan } from '../grafis/lukisan';
import { rentang } from '../grafis/partikel';
import { buatTeluk } from '../grafis/teluk';
import { beriWarna, buang, buatBentuk, pasang } from '../grafis/toon';

/** Undakan batu di tepi teluk, tempat para pemain berkumpul: lobby dan podium. */

export interface OrangDermaga {
  id: string;
  nama: string;
  avatar: AvatarId;
  warna: string;
  /** Tulisan tambahan di label, misalnya skor. */
  tanda?: string;
  terputus?: boolean;
  master?: boolean;
  sorak?: boolean;
  /** `tempat` 0 di tengah, 1 di kiri, 2 di kanan. Tingginya ikut `posisi`, jadi yang seri sama tinggi. Kosong: berdiri di undakan. */
  podium?: { tempat: number; posisi: number };
}
export interface IsiDermaga {
  orang: readonly OrangDermaga[];
  /** Bagian kiri layar yang ditutup panel, 0 sampai 1. */
  tutupKiri: number;
  pesta: boolean;
}

const UNDAK = { tinggi: 2.05, dalam: 1.5, dasar: 0.7 };
const JUMLAH_UNDAK = 5;
const TEMPAT = [0, -2.5, 2.5];
const TINGKAT = [[2.1, '#e8b53a'], [1.5, '#d5cdbd'], [1.05, '#c98148']] as const;
/** Lobby bisa lama terbuka: 30 fps cukup dan laptop tetap dingin. */
const JEDA = 1000 / 32;

export async function buatDermaga(wadah: HTMLElement, kualitas: Kualitas) {
  const gudang = new GudangModel();
  const [renderer] = await Promise.all([Promise.resolve().then(buatRenderer), gudang.muat(AVATAR_ID)]);
  return new Dermaga(wadah, renderer, gudang, kualitas);
}
export type { Dermaga };

interface Hadirin {
  avatar: AvatarId;
  warna: string;
  tokoh: Tokoh;
  umur: number;
  di: Vector3;
}

const jarakOrang = (n: number) => (n <= 4 ? 2.5 : n <= 10 ? 2.3 : 1.95);
export const perBaris = (n: number) => (n <= 4 ? 4 : n <= 10 ? 5 : 6);

class Dermaga extends Lukisan {
  isi: IsiDermaga = { orang: [], tutupKiri: 0, pesta: false };
  private hadirin = new Map<string, Hadirin>();
  private bingkai = 0;
  private terakhir = performance.now();
  private undak = new Object3D();
  private tingkat: Object3D[] = [];
  /** Tiga tempat kali tiga tinggi; hanya yang terpakai yang terlihat. */
  private podium: Object3D[][] = [];
  private jauh = 0;
  private lihat = new Vector3();
  private lama = 0;

  constructor(wadah: HTMLElement, renderer: WebGLRenderer, gudang: GudangModel, kualitas: Kualitas) {
    super(wadah, renderer, gudang, kualitas, buatTeluk(kualitas === 'rendah'), 12);
    const batu = (w: number, h: number, d: number, x: number, y: number, z: number, warna: string) => beriWarna(new BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed(), new Color(warna));
    const bagian = [batu(15, 1.2, 3.2, 0, 0.1, 2.35, '#c08a50')];
    for (let i = 0; i < JUMLAH_UNDAK; i++) {
      const tingkat = [];
      const y = UNDAK.dasar + i * UNDAK.tinggi;
      const lebar = 12.4;
      for (let k = 0; k < 4; k++) tingkat.push(batu(lebar / 4 - 0.05, y + 0.6, UNDAK.dalam, (k - 1.5) * (lebar / 4), (y - 0.6) / 2, -i * UNDAK.dalam, (k + i) % 2 ? '#d9a968' : '#cf9d5c'));
      this.tingkat.push(pasang(buatBentuk(tingkat)));
    }
    for (const s of [-1, 1]) {
      bagian.push(batu(1.2, 8, 1.2, s * 7, 2.2, -3.4, '#c65a35'), batu(1.5, 0.4, 1.5, s * 7, 6.3, -3.4, '#e8b53a'));
      bagian.push(batu(0.9, 2, 0.9, s * 6.9, 1, 0.6, '#c65a35'), batu(1.15, 0.3, 1.15, s * 6.9, 2.1, 0.6, '#e8b53a'));
    }
    this.undak.add(pasang(buatBentuk(bagian)), ...this.tingkat);
    this.podium = TEMPAT.map((x) => TINGKAT.map(([y, warna]) => pasang(buatBentuk([beriWarna(new CylinderGeometry(1.12, 1.2, y, 24).translate(x, y / 2 + 0.7, 2.2).toNonIndexed(), new Color(warna))]))));
    this.adegan.add(this.undak, ...this.podium.flat());
    this.bingkai = requestAnimationFrame(this.putar);
  }

  private putar = () => {
    this.bingkai = requestAnimationFrame(this.putar);
    const kini = performance.now();
    if (kini - this.terakhir < JEDA) return;
    const dt = Math.min((kini - this.terakhir) / 1000, 0.1);
    this.terakhir = kini;
    this.gambar(dt);
  };

  private tempat(orang: readonly OrangDermaga[]): Map<string, Vector3> {
    const letak = new Map<string, Vector3>();
    const berdiri = orang.filter((o) => !o.podium);
    const n = perBaris(berdiri.length);
    berdiri.forEach((o, i) => {
      const baris = Math.floor(i / n);
      const isi = Math.min(n, berdiri.length - baris * n);
      letak.set(o.id, new Vector3(((i % n) - (isi - 1) / 2) * jarakOrang(berdiri.length), UNDAK.dasar + baris * UNDAK.tinggi, -baris * UNDAK.dalam + 0.1));
    });
    for (const o of orang) {
      if (!o.podium) continue;
      letak.set(o.id, new Vector3(TEMPAT[o.podium.tempat]!, TINGKAT[o.podium.posisi - 1]![0] + 0.7, 2.2));
    }
    return letak;
  }

  private gambar(dt: number) {
    const { orang, tutupKiri, pesta } = this.isi;
    this.mulaiGambar(dt);
    this.lama = pesta ? this.lama + dt : 0;
    const adaPodium = orang.some((o) => o.podium);
    this.podium.forEach((baris, tempat) => baris.forEach((p, t) => { p.visible = orang.some((o) => o.podium?.tempat === tempat && o.podium.posisi === t + 1); }));
    const letak = this.tempat(orang);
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
        h = { avatar: o.avatar, warna: o.warna, tokoh: this.gudang.tokoh(o.avatar, o.warna), umur: this.diam ? 9 : 0, di: tuju.clone() };
        h.tokoh.akar.rotation.y = Math.PI;
        this.adegan.add(h.tokoh.akar);
        this.hadirin.set(o.id, h);
      }
      const sebelum = h.umur;
      h.umur += dt;
      h.di.lerp(tuju, halus(6, dt));
      // Datang dengan melompat turun, lalu mendarat empuk.
      const jatuh = Math.max(0, 1 - h.umur / 0.55);
      if (sebelum < 0.55 && h.umur >= 0.55) for (let k = 0; k < 8; k++) this.cipratan.sembur(h.di.x + rentang(0.4), h.di.y + 0.1, h.di.z + 0.3, rentang(2), 1.5 + Math.random(), rentang(2), 0.05 + Math.random() * 0.05);
      const w = this.waktu + i * 1.7;
      const empuk = h.umur > 0.55 ? Math.exp(-(h.umur - 0.55) * 7) * Math.cos((h.umur - 0.55) * 16) * 0.22 : 0;
      const lompat = o.sorak && !this.diam ? Math.abs(Math.sin(this.waktu * 5.5 + i)) * 0.35 : 0;
      const { akar } = h.tokoh;
      akar.position.set(h.di.x, h.di.y + jatuh * jatuh * 5 + lompat, h.di.z);
      akar.scale.set(1 + empuk * 0.6, 1 - empuk + Math.sin(w * 2.2) * 0.012, 1 + empuk * 0.6);
      gerakkanTokoh(h.tokoh, w, { sorak: o.sorak || h.umur < 1.3 ? 1 : 0, sedih: o.terputus ? 1 : 0 });
      const depan = o.podium ? 1.22 : UNDAK.dalam / 2;
      this.tulis(o.id, h.di.x, h.di.y - (o.podium ? 0.45 : 0.32), h.di.z + depan, `${o.podium ? `${o.podium.posisi}. ` : ''}${o.nama}${o.tanda ? ` · ${o.tanda}` : ''}`, `${o.terputus ? 'putus' : ''} ${o.master ? 'master' : ''} ${o.podium ? 'besar' : ''}`, o.warna);
    });
    this.arahkan(orang, adaPodium, tutupKiri, dt);
    this.konfeti.perbarui(0, 1, this.diam ? 0 : this.lama);
    this.selesaiGambar();
  }

  /** Label tidak boleh lebih lebar dari jarak antarorang. */
  private batasiLabel(jauh: number, setengah: number, jarak: number) {
    const meter = this.wadah.clientHeight / (2 * setengah * jauh);
    this.wadah.style.setProperty('--lebar-label', `${Math.round(meter * jarak * 0.98)}px`);
  }

  private arahkan(orang: readonly OrangDermaga[], adaPodium: boolean, tutup: number, dt: number) {
    const berdiri = orang.filter((o) => !o.podium).length;
    const baris = Math.max(1, Math.ceil(berdiri / perBaris(berdiri)));
    // Undakan yang kosong disembunyikan supaya kampungnya kelihatan.
    this.tingkat.forEach((t, i) => { t.visible = i < Math.max(2, baris); });
    const lebar = adaPodium ? 8.4 : perBaris(berdiri) * jarakOrang(berdiri) + 1;
    const tinggi = (adaPodium ? 6.6 : 2.7) + (baris - 1) * UNDAK.tinggi * (adaPodium ? 0.4 : 1);
    const setengah = Math.tan(MathUtils.degToRad(this.kamera.fov / 2));
    const { clientWidth: w, clientHeight: h } = this.wadah;
    const jauh = Math.max(tinggi / 2 / setengah, lebar / 2 / (setengah * (w / h) * (1 - tutup))) * 1.12 + 1.5;
    const y = (adaPodium ? -0.7 : 0.3) + tinggi / 2;
    const cepat = this.jauh === 0 || this.diam ? 1 : halus(2.2, dt);
    this.jauh += (jauh - this.jauh) * cepat;
    this.lihat.y += (y - this.lihat.y) * cepat;
    if (!adaPodium) this.batasiLabel(this.jauh + 1, setengah, jarakOrang(berdiri));
    const a = this.diam ? 0 : Math.sin(this.waktu * 0.16) * 0.07;
    this.kamera.position.set(Math.sin(a) * this.jauh, this.lihat.y + this.jauh * 0.13, Math.cos(a) * this.jauh);
    this.kamera.lookAt(this.lihat);
    this.kamera.setViewOffset(w, h, (-w * tutup) / 2, 0, w, h);
  }

  override tutup() {
    cancelAnimationFrame(this.bingkai);
    for (const h of this.hadirin.values()) buang(h.tokoh.akar);
    super.tutup();
  }
}
