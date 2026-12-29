import { AdditiveBlending, BoxGeometry, CircleGeometry, Color, MathUtils, Mesh, MeshBasicMaterial, Object3D, Vector3, type WebGLRenderer } from 'three';
import { AVATAR_ID, type AvatarId } from '../../core/avatar';
import { LukisanSantai } from '../../grafis/barisan';
import { lentera, tirai } from '../../grafis/benda';
import { GudangModel } from '../../grafis/gudang';
import type { Kualitas } from '../../grafis/kualitas';
import { buatRenderer, halus } from '../../grafis/lukisan';
import { bahanToon, beriWarna, buatBentuk, pasang } from '../../grafis/toon';

/** Panggung kayu bertirai dengan lentera. Bagian atasnya untuk panel HTML, pemain berdiri di bawahnya. */

export type Sikap = 'pikir' | 'sudah' | 'benar' | 'sebagian' | 'salah' | 'diam';
export interface OrangPentas {
  id: string;
  nama: string;
  avatar: AvatarId;
  warna: string;
  sikap: Sikap;
  poin?: number | undefined;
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

export async function buatPanggung(wadah: HTMLElement, kualitas: Kualitas) {
  const gudang = new GudangModel();
  const [renderer] = await Promise.all([Promise.resolve().then(buatRenderer), gudang.muat(AVATAR_ID)]);
  return new Panggung(wadah, renderer, gudang, kualitas);
}
export type { Panggung };

const jarakOrang = (n: number) => (n <= 8 ? 1.85 : n <= 12 ? 1.55 : 1.32);
const kayu = (w: number, h: number, d: number, x: number, y: number, z: number, warna: string) => beriWarna(new BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed(), new Color(warna));

class Panggung extends LukisanSantai {
  orang: readonly OrangPentas[] = [];
  private balok: Object3D;
  private kain: Object3D[] = [];
  private gantung: { o: Object3D; sisi: number; tepi: number; tinggi: number }[] = [];
  private lebar = 0;
  private umur = this.diam ? LAMA_BUKA : 0;
  private lihat = new Vector3();

  constructor(wadah: HTMLElement, renderer: WebGLRenderer, gudang: GudangModel, kualitas: Kualitas) {
    super(wadah, renderer, gudang, kualitas, { akar: new Object3D(), langit: new Object3D(), waktu: { value: 0 }, tekstur: [] }, 16);
    this.adegan.background = new Color('#17343d');
    const papan = Array.from({ length: 48 }, (_, i) => kayu(0.96, 0.3, TEPI - BELAKANG, i - 23.5, -0.15, (TEPI + BELAKANG) / 2, i % 2 ? '#b87a43' : '#c98a4f'));
    const muka = [kayu(48, 5, 0.3, 0, -2.65, TEPI - 0.2, '#6e3f1f'), kayu(48, 0.16, 0.24, 0, -0.08, TEPI + 0.05, '#e8b53a')];
    this.balok = pasang(buatBentuk(Array.from({ length: 24 }, (_, i) => kayu(0.96, BALOK, 1.7, i - 11.5, BALOK / 2, -1.5, i % 2 ? '#96592f' : '#a66637'))));
    const latar = new Mesh(tirai(52, 17, 30, '#2f7180', '#235561').translate(-26, 0, BELAKANG), bahanToon);
    latar.receiveShadow = true;
    this.adegan.add(pasang(buatBentuk([...papan, ...muka])), this.balok, latar);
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

  private tempat(): Map<string, Vector3> {
    const n = this.orang.length;
    const depan = n <= SATU_BARIS ? n : Math.ceil(n / 2);
    const jarak = jarakOrang(n);
    return new Map(this.orang.map((o, i) => {
      const belakang = i >= depan;
      const isi = belakang ? n - depan : depan;
      return [o.id, new Vector3(((belakang ? i - depan : i) - (isi - 1) / 2) * jarak, belakang ? BALOK : 0, belakang ? -1.4 : 0.8)];
    }));
  }

  protected gambar(dt: number) {
    const { orang } = this;
    this.mulaiGambar(dt);
    this.umur += dt;
    const ramai = orang.length > SATU_BARIS;
    this.balok.visible = ramai;
    this.barisan.perbarui(orang.map((o) => ({
      ...o,
      sorak: o.sikap === 'benar' ? 1 : o.sikap === 'sebagian' ? 0.45 : 0,
      sedih: o.terputus || o.sikap === 'salah' || o.sikap === 'diam' ? 1 : 0,
      pikir: o.sikap === 'pikir' && !o.terputus ? 1 : 0,
      loncat: o.sikap === 'sudah',
    })), this.tempat(), this.waktu, dt);
    for (const o of orang) {
      const { x, y, z } = this.barisan.di(o.id);
      const belakang = z < -0.3;
      this.tulis(o.id, x, belakang ? y + 2.12 : -0.2, belakang ? z : TEPI + 0.1, (o.terputus || (ramai && o.sikap === 'sudah') ? '' : TANDA[o.sikap]) + o.nama, `${ramai ? 'rapat' : ''} ${o.terputus ? 'putus' : ''} ${o.sikap}`, o.warna);
      if (o.poin && !ramai) this.tulis(`${o.id}:poin`, x, y + 0.22, z + 0.7, `+${o.poin}`, 'tambah', o.warna);
    }
    this.arahkan(dt);
    this.selesaiGambar();
  }

  private arahkan(dt: number) {
    const n = this.orang.length;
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

    // Tirai dan lentera selalu menempel di tepi layar, berapa pun lebarnya.
    const buka = MathUtils.smootherstep(this.umur, 0.25, LAMA_BUKA);
    const separuh = (z: number) => (jauh - z) * setengah * aspek;
    const zTirai = TEPI + 0.7;
    this.kain.forEach((k, i) => {
      const tepi = separuh(zTirai) + 0.4;
      k.position.set((i ? 1 : -1) * tepi, -1.3, zTirai);
      k.scale.x = (MathUtils.lerp(tepi + 0.3, tepi * 0.15, buka) + Math.sin(this.waktu * 0.8 + i) * (this.diam ? 0 : 0.05)) / TIRAI;
    });
    const zLentera = zTirai + 0.8;
    this.gantung.forEach(({ o, sisi, tepi, tinggi: t }, i) => {
      const s = separuh(zLentera);
      o.position.set(sisi * s * (1 - tepi * 2), this.lihat.y - tinggi / 2 + tinggi * t * 1.05, zLentera);
      o.rotation.z = this.diam ? 0 : Math.sin(this.waktu * 1.1 + i * 1.9) * 0.05;
    });
  }
}
