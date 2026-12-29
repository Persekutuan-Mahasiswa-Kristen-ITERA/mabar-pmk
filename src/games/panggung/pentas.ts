import { BoxGeometry, Color, MathUtils, Object3D, Vector3, type WebGLRenderer } from 'three';
import type { AvatarId } from '../../core/avatar';
import { LukisanSantai } from '../../grafis/barisan';
import type { GudangModel } from '../../grafis/gudang';
import type { Kualitas } from '../../grafis/kualitas';
import { halus } from '../../grafis/lukisan';
import { beriWarna, buatBentuk, pasang } from '../../grafis/toon';

/** Dasar tempat game yang isinya panel HTML: panelnya di atas, pemain berdiri di bawahnya. */

export type Sikap = 'pikir' | 'sudah' | 'benar' | 'sebagian' | 'salah' | 'diam' | 'tunggu';
export interface OrangPentas {
  id: string;
  nama: string;
  avatar: AvatarId;
  warna: string;
  sikap: Sikap;
  poin?: number | undefined;
  /** Tulisan di papan yang dipegang, misalnya angka tebakan. */
  papan?: string | undefined;
  /** Berdiri di samping kertas, hanya di bengkel. */
  pelukis?: boolean;
  /** Disorot lampu, hanya di api unggun: yang sedang bicara, atau pengibul saat dibuka. */
  sorot?: boolean;
  /** Pengganti tanda bawaan di depan nama. */
  tanda?: string | undefined;
  terputus: boolean;
}

const TANDA: Record<Sikap, string> = { pikir: '', sudah: '✓ ', benar: '✓ ', sebagian: '', salah: '✕ ', diam: '', tunggu: '' };
export const SATU_BARIS = 16;
/** Barisan belakang berdiri di atas balok kayu. */
const BALOK = 1;
export const TEPI = 2;
export const BELAKANG = -5;

const jarakOrang = (n: number) => (n <= 8 ? 1.85 : n <= 12 ? 1.55 : 1.32);
export const kayu = (w: number, h: number, d: number, x: number, y: number, z: number, warna: string) => beriWarna(new BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed(), new Color(warna));

/** Ukuran pandangan bingkai ini, untuk benda yang menempel di tepi layar. */
export interface Pandangan {
  jauh: number;
  /** Tinggi layar dalam meter, di z = 0. */
  tinggi: number;
  separuhLebar(z: number): number;
}

/** Lantai kayu, barisan pemain, dan kameranya. Turunannya mengisi latar. */
export abstract class Pentas extends LukisanSantai {
  orang: readonly OrangPentas[] = [];
  /** Hanya terlihat kalau barisannya dua. */
  protected balok = new Object3D();
  protected lebar = 0;
  protected umur = 0;
  protected lihat = new Vector3();

  constructor(wadah: HTMLElement, renderer: WebGLRenderer, gudang: GudangModel, kualitas: Kualitas) {
    super(wadah, renderer, gudang, kualitas, { akar: new Object3D(), langit: new Object3D(), waktu: { value: 0 }, tekstur: [] }, 16);
    this.adegan.background = new Color('#17343d');
    this.bangunLantai();
    this.adegan.add(this.balok);
  }

  protected bangunLantai() {
    const papan = Array.from({ length: 48 }, (_, i) => kayu(0.96, 0.3, TEPI - BELAKANG, i - 23.5, -0.15, (TEPI + BELAKANG) / 2, i % 2 ? '#b87a43' : '#c98a4f'));
    const muka = [kayu(48, 5, 0.3, 0, -2.65, TEPI - 0.2, '#6e3f1f'), kayu(48, 0.16, 0.24, 0, -0.08, TEPI + 0.05, '#e8b53a')];
    this.balok.add(pasang(buatBentuk(Array.from({ length: 24 }, (_, i) => kayu(0.96, BALOK, 1.7, i - 11.5, BALOK / 2, -1.5, i % 2 ? '#96592f' : '#a66637')))));
    this.adegan.add(pasang(buatBentuk([...papan, ...muka])));
  }

  /** Letak khusus, di luar barisan. */
  protected khusus(_o: OrangPentas): Vector3 | null { return null; }

  protected tempat(baris: readonly OrangPentas[]): Map<string, Vector3> {
    const n = baris.length;
    const depan = n <= SATU_BARIS ? n : Math.ceil(n / 2);
    const jarak = jarakOrang(n);
    return new Map(baris.map((o, i) => {
      const belakang = i >= depan;
      const isi = belakang ? n - depan : depan;
      return [o.id, new Vector3(((belakang ? i - depan : i) - (isi - 1) / 2) * jarak, belakang ? BALOK : 0, belakang ? -1.4 : 0.8)];
    }));
  }

  protected gambar(dt: number) {
    const { orang } = this;
    this.mulaiGambar(dt);
    this.umur += dt;
    const baris = orang.filter((o) => !this.khusus(o));
    this.arahkan(baris.length, dt);
    const letak = this.tempat(baris);
    for (const o of orang) if (!letak.has(o.id)) letak.set(o.id, this.khusus(o)!);
    const ramai = baris.length > this.muatSebaris;
    this.balok.visible = ramai;
    this.barisan.perbarui(orang.map((o) => ({
      ...o,
      sorak: o.sikap === 'benar' ? 1 : o.sikap === 'sebagian' ? 0.45 : 0,
      sedih: o.terputus || o.sikap === 'salah' || o.sikap === 'diam' ? 1 : 0,
      pikir: o.sikap === 'pikir' && !o.terputus ? 1 : 0,
      loncat: o.sikap === 'sudah' || !!o.sorot,
      hadap: this.hadap(letak.get(o.id)!),
    })), letak, this.waktu, dt);
    for (const o of orang) {
      const { x, y, z } = this.barisan.di(o.id);
      if (this.khusus(o)) {
        this.tulis(o.id, x, y - 0.3, z + 0.9, o.nama, `${o.terputus ? 'putus' : ''} sudah pelukis`, o.warna);
        continue;
      }
      const belakang = this.diBelakang(o.id, z);
      this.tulis(o.id, x, belakang ? y + 2.12 : this.kakiLabel(y, z)[0], belakang ? z : this.kakiLabel(y, z)[1], (o.tanda ?? (o.terputus || ramai ? '' : TANDA[o.sikap])) + o.nama, `${baris.length > 12 ? 'rapat' : ''} ${o.terputus ? 'putus' : ''} ${o.sikap} ${o.sorot ? 'sorot' : ''}`, o.warna);
      if (o.papan) this.tulis(`${o.id}:papan`, x, y + (belakang ? 0.95 : 0.5), z + 0.7, o.papan, 'papan-tebak', o.warna);
      else if (o.poin && !ramai) this.tulis(`${o.id}:poin`, x, y + 0.22, z + 0.7, `+${o.poin}`, 'tambah', o.warna);
    }
    this.selesaiGambar();
  }

  /** Di atas jumlah ini barisannya dua: tanda dan angka poin dibuang, warnanya sudah cukup. */
  protected muatSebaris = SATU_BARIS;
  protected diBelakang(_id: string, z: number) { return z < -0.3; }
  /** Tinggi dan z label nama untuk yang di depan. */
  protected kakiLabel(_y: number, _z: number): readonly [number, number] { return [-0.2, TEPI + 0.1]; }
  /** Arah hadap karakter; kosong berarti ke kamera. */
  protected hadap(_di: Vector3): number | undefined { return undefined; }

  /** Dipanggil sebelum pemainnya diletakkan. */
  protected abstract hias(p: Pandangan): void;

  protected arahkan(n: number, dt: number) {
    const { clientWidth: w, clientHeight: h } = this.wadah;
    if (!w || !h) return;
    const aspek = w / h;
    const setengah = Math.tan(MathUtils.degToRad(this.kamera.fov / 2));
    const kolom = n <= SATU_BARIS ? n : Math.ceil(n / 2);
    const tuju = Math.max(n > SATU_BARIS ? 13 : 9.2, (kolom * jarakOrang(n) + 2.4) / aspek);
    this.lebar += (tuju - this.lebar) * (this.lebar === 0 || this.diam ? 1 : halus(2.5, dt));
    const tinggi = this.lebar;
    const jauh = tinggi / 2 / setengah;
    const goyang = this.diam ? 0 : Math.sin(this.waktu * 0.2) * 0.35;
    this.lihat.set(0, tinggi / 2 - 1.3, 0);
    this.kamera.position.set(goyang, this.lihat.y + jauh * 0.06, jauh);
    this.kamera.lookAt(this.lihat);
    // Label tidak boleh lebih lebar dari jarak antarorang.
    this.wadah.style.setProperty('--lebar-label', `${Math.round((h / tinggi) * jarakOrang(n) * 1.02)}px`);
    this.hias({ jauh, tinggi, separuhLebar: (z) => (jauh - z) * setengah * aspek });
  }
}
