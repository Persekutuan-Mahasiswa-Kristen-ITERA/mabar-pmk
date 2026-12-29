import { AdditiveBlending, CircleGeometry, Color, MathUtils, Mesh, MeshBasicMaterial, Object3D, Vector3, type WebGLRenderer } from 'three';
import { AVATAR_ID } from '../../core/avatar';
import { bengkel, lentera, petiKayu, tirai } from '../../grafis/benda';
import { GudangModel } from '../../grafis/gudang';
import type { Kualitas } from '../../grafis/kualitas';
import { buatRenderer } from '../../grafis/lukisan';
import { bahanToon, buatBentuk, pasang } from '../../grafis/toon';
import { ApiUnggun } from './api';
import { BELAKANG, kayu, Pentas, TEPI, type OrangPentas, type Pandangan } from './pentas';

const TIRAI = 10;
const LAMA_BUKA = 1.4;
/** Letak lentera: jarak dari tepi layar (pecahan), dan tinggi relatif tinggi layar. */
const LENTERA = [[0.02, 1, 2.2], [0.052, 1, 4.6], [0.024, 1, 7]] as const;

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

const TEMPAT = { panggung: PanggungTirai, bengkel: Bengkel, api: ApiUnggun };
export type Tempat = keyof typeof TEMPAT;

export async function buatPentas(tempat: Tempat, wadah: HTMLElement, kualitas: Kualitas): Promise<Pentas> {
  const gudang = new GudangModel();
  const [renderer] = await Promise.all([Promise.resolve().then(buatRenderer), gudang.muat(AVATAR_ID)]);
  return new TEMPAT[tempat](wadah, renderer, gudang, kualitas);
}
