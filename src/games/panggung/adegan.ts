import { AdditiveBlending, BoxGeometry, CircleGeometry, Color, MathUtils, Mesh, MeshBasicMaterial, Object3D, Vector3, type WebGLRenderer } from 'three';
import { AVATAR_ID, type AvatarId } from '../../core/avatar';
import { LukisanSantai } from '../../grafis/barisan';
import { bengkel, lentera, petiKayu, tirai } from '../../grafis/benda';
import { GudangModel } from '../../grafis/gudang';
import type { Kualitas } from '../../grafis/kualitas';
import { buatRenderer, halus } from '../../grafis/lukisan';
import { bahanToon, beriWarna, buatBentuk, pasang } from '../../grafis/toon';

/** Tempat game yang isinya panel HTML: panelnya di atas, pemain berdiri di lantai kayu di bawahnya. */

export type Sikap = 'pikir' | 'sudah' | 'benar' | 'sebagian' | 'salah' | 'diam';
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
  /** Pengganti tanda bawaan di depan nama. */
  tanda?: string | undefined;
  terputus: boolean;
}

const TANDA: Record<Sikap, string> = { pikir: '', sudah: '✓ ', benar: '✓ ', sebagian: '', salah: '✕ ', diam: '' };
const SATU_BARIS = 16;
/** Barisan belakang berdiri di atas balok kayu. */
const BALOK = 1;
const TEPI = 2;
const BELAKANG = -5;
const TIRAI = 10;
const LAMA_BUKA = 1.4;
/** Letak lentera: jarak dari tepi layar (pecahan), dan tinggi relatif tinggi layar. */
const LENTERA = [[0.02, 1, 2.2], [0.052, 1, 4.6], [0.024, 1, 7]] as const;

const TEMPAT = { panggung: () => PanggungTirai, bengkel: () => Bengkel };
export type Tempat = keyof typeof TEMPAT;

export async function buatPentas(tempat: Tempat, wadah: HTMLElement, kualitas: Kualitas): Promise<Pentas> {
  const gudang = new GudangModel();
  const [renderer] = await Promise.all([Promise.resolve().then(buatRenderer), gudang.muat(AVATAR_ID)]);
  return new (TEMPAT[tempat]())(wadah, renderer, gudang, kualitas);
}

const jarakOrang = (n: number) => (n <= 8 ? 1.85 : n <= 12 ? 1.55 : 1.32);
const kayu = (w: number, h: number, d: number, x: number, y: number, z: number, warna: string) => beriWarna(new BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed(), new Color(warna));

/** Ukuran pandangan bingkai ini, untuk benda yang menempel di tepi layar. */
interface Pandangan {
  jauh: number;
  /** Tinggi layar dalam meter, di z = 0. */
  tinggi: number;
  separuhLebar(z: number): number;
}

/** Lantai kayu, barisan pemain, dan kameranya. Turunannya mengisi latar. */
export abstract class Pentas extends LukisanSantai {
  orang: readonly OrangPentas[] = [];
  private balok: Object3D;
  private lebar = 0;
  protected umur = 0;
  protected lihat = new Vector3();

  constructor(wadah: HTMLElement, renderer: WebGLRenderer, gudang: GudangModel, kualitas: Kualitas) {
    super(wadah, renderer, gudang, kualitas, { akar: new Object3D(), langit: new Object3D(), waktu: { value: 0 }, tekstur: [] }, 16);
    this.adegan.background = new Color('#17343d');
    const papan = Array.from({ length: 48 }, (_, i) => kayu(0.96, 0.3, TEPI - BELAKANG, i - 23.5, -0.15, (TEPI + BELAKANG) / 2, i % 2 ? '#b87a43' : '#c98a4f'));
    const muka = [kayu(48, 5, 0.3, 0, -2.65, TEPI - 0.2, '#6e3f1f'), kayu(48, 0.16, 0.24, 0, -0.08, TEPI + 0.05, '#e8b53a')];
    this.balok = pasang(buatBentuk(Array.from({ length: 24 }, (_, i) => kayu(0.96, BALOK, 1.7, i - 11.5, BALOK / 2, -1.5, i % 2 ? '#96592f' : '#a66637'))));
    this.adegan.add(pasang(buatBentuk([...papan, ...muka])), this.balok);
  }

  /** Letak khusus, di luar barisan. */
  protected khusus(_o: OrangPentas): Vector3 | null { return null; }

  private tempat(baris: readonly OrangPentas[]): Map<string, Vector3> {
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
    const ramai = baris.length > SATU_BARIS;
    this.balok.visible = ramai;
    this.barisan.perbarui(orang.map((o) => ({
      ...o,
      sorak: o.sikap === 'benar' ? 1 : o.sikap === 'sebagian' ? 0.45 : 0,
      sedih: o.terputus || o.sikap === 'salah' || o.sikap === 'diam' ? 1 : 0,
      pikir: o.sikap === 'pikir' && !o.terputus ? 1 : 0,
      loncat: o.sikap === 'sudah',
    })), letak, this.waktu, dt);
    for (const o of orang) {
      const { x, y, z } = this.barisan.di(o.id);
      if (this.khusus(o)) {
        this.tulis(o.id, x, y - 0.3, z + 0.9, o.nama, `${o.terputus ? 'putus' : ''} sudah pelukis`, o.warna);
        continue;
      }
      const belakang = z < -0.3;
      this.tulis(o.id, x, belakang ? y + 2.12 : -0.2, belakang ? z : TEPI + 0.1, (o.tanda ?? (o.terputus || (ramai && o.sikap === 'sudah') ? '' : TANDA[o.sikap])) + o.nama, `${baris.length > 12 ? 'rapat' : ''} ${o.terputus ? 'putus' : ''} ${o.sikap}`, o.warna);
      if (o.papan) this.tulis(`${o.id}:papan`, x, y + (belakang ? 0.95 : 0.5), z + 0.7, o.papan, 'papan-tebak', o.warna);
      else if (o.poin && !ramai) this.tulis(`${o.id}:poin`, x, y + 0.22, z + 0.7, `+${o.poin}`, 'tambah', o.warna);
    }
    this.selesaiGambar();
  }

  /** Dipanggil sebelum pemainnya diletakkan. */
  protected abstract hias(p: Pandangan): void;

  private arahkan(n: number, dt: number) {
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

class PanggungTirai extends Pentas {
  private kain: Object3D[] = [];
  private gantung: { o: Object3D; sisi: number; tepi: number; tinggi: number }[] = [];

  constructor(wadah: HTMLElement, renderer: WebGLRenderer, gudang: GudangModel, kualitas: Kualitas) {
    super(wadah, renderer, gudang, kualitas);
    const latar = new Mesh(tirai(52, 17, 30, '#2f7180', '#235561').translate(-26, 0, BELAKANG), bahanToon);
    latar.receiveShadow = true;
    this.adegan.add(latar);
    for (const sisi of [-1, 1]) {
      const kain = new Object3D();
      const g = tirai(TIRAI, 17, 9, '#c94f36', '#9c3527');
      // Kanan memakai kain yang sama, digeser supaya engselnya tetap di tepi luar.
      if (sisi > 0) g.translate(-TIRAI, 0, 0);
      const m = new Mesh(g, bahanToon);
      kain.add(m);
      this.kain.push(kain);
      this.adegan.add(kain);
      for (const [tepi, tinggi, tali] of LENTERA) {
        const o = pasang(lentera(tali), false);
        const sinar = new Mesh(new CircleGeometry(0.95, 28), new MeshBasicMaterial({ color: '#ffb84a', transparent: true, opacity: 0.13, blending: AdditiveBlending, depthWrite: false }));
        const inti = new Mesh(new CircleGeometry(0.62, 28), sinar.material);
        sinar.position.set(0, -tali - 0.55, 0.36);
        inti.position.set(0, -tali - 0.55, 0.38);
        o.add(sinar, inti);
        o.scale.setScalar(0.72);
        this.gantung.push({ o, sisi, tepi, tinggi });
        this.adegan.add(o);
      }
    }
  }

  protected hias({ tinggi, separuhLebar }: Pandangan) {
    // Tirai dan lentera selalu menempel di tepi layar, berapa pun lebarnya.
    const buka = this.diam ? 1 : MathUtils.smootherstep(this.umur, 0.25, LAMA_BUKA);
    const zTirai = TEPI + 0.7;
    this.kain.forEach((k, i) => {
      const tepi = separuhLebar(zTirai) + 0.4;
      k.position.set((i ? 1 : -1) * tepi, -1.3, zTirai);
      k.scale.x = (MathUtils.lerp(tepi + 0.3, tepi * 0.15, buka) + Math.sin(this.waktu * 0.8 + i) * (this.diam ? 0 : 0.05)) / TIRAI;
    });
    const zLentera = zTirai + 0.8;
    this.gantung.forEach(({ o, sisi, tepi, tinggi: t }, i) => {
      const s = separuhLebar(zLentera);
      o.position.set(sisi * s * (1 - tepi * 2), this.lihat.y - tinggi / 2 + tinggi * t * 1.05, zLentera);
      o.rotation.z = this.diam ? 0 : Math.sin(this.waktu * 1.1 + i * 1.9) * 0.05;
    });
  }
}

/** Bengkel lukis: kertasnya HTML, penyangganya 3D dan mengikuti letak kertas itu di layar. */
class Bengkel extends Pentas {
  private papan: Object3D;
  private kaki: Object3D[];
  private peti: Object3D;
  private tempatPelukis = new Vector3(-6, 1.7, -0.6);
  private sinar = new Vector3();

  constructor(wadah: HTMLElement, renderer: WebGLRenderer, gudang: GudangModel, kualitas: Kualitas) {
    super(wadah, renderer, gudang, kualitas);
    this.adegan.background = new Color('#e4b57b');
    this.adegan.add(pasang(bengkel(BELAKANG)));
    this.papan = pasang(buatBentuk([kayu(1, 1, 0.12, 0, 0, 0, '#8d5a33')]));
    this.kaki = [-1, 0, 1].map(() => pasang(buatBentuk([kayu(0.2, 1, 0.16, 0, 0.5, 0, '#a66637')])));
    this.peti = pasang(petiKayu(1.7));
    this.adegan.add(this.papan, ...this.kaki, this.peti);
  }

  protected override khusus(o: OrangPentas) {
    return o.pelukis ? this.tempatPelukis : null;
  }

  /** Titik di bidang z tertentu yang terlihat di pecahan layar itu. */
  private diDunia(x: number, y: number, z: number): Vector3 {
    const { sinar } = this;
    sinar.set(x * 2 - 1, 1 - y * 2, 0.5).unproject(this.kamera).sub(this.kamera.position);
    return sinar.multiplyScalar((z - this.kamera.position.z) / sinar.z).add(this.kamera.position);
  }

  protected hias() {
    const kertas = this.wadah.parentElement?.querySelector('.kertas')?.getBoundingClientRect();
    const w = this.wadah.getBoundingClientRect();
    if (!kertas || !w.width || !w.height) return;
    this.kamera.updateProjectionMatrix();
    this.kamera.updateMatrixWorld();
    const Z = -2.4;
    const atas = this.diDunia((kertas.left - w.left) / w.width, (kertas.top - w.top) / w.height, Z).clone();
    const bawah = this.diDunia((kertas.right - w.left) / w.width, (kertas.bottom - w.top) / w.height, Z);
    const [lebar, tinggi, x, y] = [bawah.x - atas.x, atas.y - bawah.y, (atas.x + bawah.x) / 2, (atas.y + bawah.y) / 2];
    this.papan.position.set(x, y, Z);
    this.papan.scale.set(lebar + 0.34, tinggi + 0.34, 1);
    this.kaki.forEach((k, i) => {
      // Dua kaki depan membuka ke bawah, satu di belakang; ujungnya bertemu di atas kertas.
      const sisi = i - 1;
      k.position.set(x + sisi * lebar * 0.5, 0, Z - (sisi ? 0.15 : 0.8));
      k.scale.y = atas.y + 0.7;
      k.rotation.z = sisi * 0.07;
    });
    this.tempatPelukis.set(x - lebar / 2 - 1.15, 1.7, -1.5);
    this.peti.position.set(this.tempatPelukis.x, 0, this.tempatPelukis.z);
  }
}
