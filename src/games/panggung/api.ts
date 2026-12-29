import { CircleGeometry, Color, CylinderGeometry, InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, Object3D, PointLight, SphereGeometry, Vector3, type WebGLRenderer } from 'three';
import { acakTetap, letak } from '../../grafis/alam';
import { apiUnggun, batu, lidahApi, palem, semak, tenda, tunggul } from '../../grafis/benda';
import type { GudangModel } from '../../grafis/gudang';
import type { Kualitas } from '../../grafis/kualitas';
import { halus } from '../../grafis/lukisan';
import { bahanSinar, rentang } from '../../grafis/partikel';
import { buatToon, pasang, pasangBanyak } from '../../grafis/toon';
import { jarakDuduk, SATU_LINGKAR, susunLingkaran, type Lingkaran } from './lingkaran';
import { Pentas, type OrangPentas } from './pentas';

/** Api unggun malam hari: pemain duduk melingkar, dan yang sedang bicara disorot. */

const MIRING = 0.42;
const [SIN, COS] = [Math.sin(MIRING), Math.cos(MIRING)];
/** Tinggi tunggul; yang duduk sedikit terbenam supaya kakinya tidak kelihatan. */
const TUNGGUL = 0.42;
const DUDUK = TUNGGUL - 0.16;
/** Bagian bawah layar yang tidak ditutup panel. */
const BAWAH = 0.47;
const MAKS = 30;
const datar = (jari: number, y: number, warna: number) => {
  const m = new Mesh(new CircleGeometry(jari, 48).rotateX(-Math.PI / 2), buatToon(warna));
  m.position.y = y;
  m.receiveShadow = true;
  return m;
};

export class ApiUnggun extends Pentas {
  protected override muatSebaris = SATU_LINGKAR;
  private susunan: Lingkaran = { kursi: [], a: 3, b: 2 };
  private kursi = new Map<string, Lingkaran['kursi'][number]>();
  private tunggul: Object3D[] = [];
  private api = pasang(lidahApi(), false);
  private nyala = new PointLight('#ff9a3c', 24, 26, 1.5);
  private sorot: InstancedMesh;
  private bintang: MeshBasicMaterial;

  constructor(wadah: HTMLElement, renderer: WebGLRenderer, gudang: GudangModel, kualitas: Kualitas) {
    super(wadah, renderer, gudang, kualitas);
    this.adegan.background = new Color('#1b2a57');
    this.adegan.fog = null;
    this.matahari.color.set('#9db4ff');
    this.matahari.intensity = 1.25;
    this.langitan.color.set('#6f86d6');
    this.langitan.groundColor.set('#5a3a3a');
    this.langitan.intensity = 1.35;
    (this.cipratan.mesh.material as MeshBasicMaterial).color.set('#ffb84a');

    const unggun = pasang(apiUnggun(), false);
    unggun.scale.setScalar(1.25);
    this.api.position.y = 0.3;
    this.nyala.position.set(0, 1.5, 0.3);
    const kursi = tunggul(TUNGGUL);
    for (let i = 0; i < MAKS; i++) this.tunggul.push(pasang(kursi));
    this.sorot = new InstancedMesh(new CylinderGeometry(0.75, 0.95, 1, 24, 1, true).translate(0, 0.5, 0), bahanSinar(this.dunia.waktu), 1);
    this.sorot.setColorAt(0, new Color('#ffe08a').multiplyScalar(0.3));
    this.sorot.frustumCulled = false;
    this.bintang = new MeshBasicMaterial({ color: '#fff6d8' });
    this.adegan.add(unggun, this.api, this.nyala, this.sorot, ...this.tunggul, ...this.langitMalam(), this.kampung());
  }

  protected override bangunLantai() {
    // Lingkaran cahaya di pasir bertingkat tegas, seperti warna lainnya.
    this.adegan.add(datar(90, -0.03, 0x7b6350), datar(9.5, -0.02, 0x96745a), datar(6, -0.01, 0xb98a5c), datar(3, 0, 0xe0a562));
  }

  private langitMalam(): Object3D[] {
    const acak = acakTetap(5);
    const bintang = new InstancedMesh(new CircleGeometry(0.13, 6), this.bintang, 150);
    const alat = new Object3D();
    for (let i = 0; i < 150; i++) {
      alat.position.set((acak() - 0.5) * 150, 2 + acak() * 45, -62);
      alat.scale.setScalar(0.5 + acak() * 1.3);
      alat.updateMatrix();
      bintang.setMatrixAt(i, alat.matrix);
    }
    const bulan = new Mesh(new CircleGeometry(3.4, 40), new MeshBasicMaterial({ color: '#fff0c2' }));
    bulan.position.set(-31, 13, -61);
    const lingkar = new Mesh(new CircleGeometry(4.8, 40), new MeshBasicMaterial({ color: '#33457f' }));
    lingkar.position.set(-31, 13, -61.5);
    const bukit = ([[-34, 26, 9, '#24386a'], [4, 34, 8, '#2b4175'], [38, 28, 11, '#24386a']] as const).map(([x, w, h, warna], i) => {
      const m = new Mesh(new SphereGeometry(1, 28, 14), new MeshBasicMaterial({ color: warna }));
      m.position.set(x, -9, -52 - i);
      m.scale.set(w, h + 4, 3);
      return m;
    });
    return [bintang, lingkar, bulan, ...bukit];
  }

  private kampung(): Object3D {
    const acak = acakTetap(17);
    const akar = new Object3D();
    akar.add(
      pasangBanyak(tenda(), [letak(-12.5, 0, -11, 0.7, 1), letak(-5, 0, -15, 0.25, 1.05), letak(6, 0, -14.5, -0.3, 1), letak(13.5, 0, -10.5, -0.8, 1.05)]),
      pasangBanyak(palem(), [letak(-17, 0, -9, 1, 1.1), letak(-9, 0, -17, 2.2, 1.2), letak(1, 0, -20, 4, 1.15), letak(10.5, 0, -18, 0.3, 1.2), letak(18.5, 0, -10, 3, 1.05)]),
      pasangBanyak(semak(), Array.from({ length: 14 }, (_, i) => letak((i - 6.5) * 3 + rentangTetap(acak), 0, -11 - acak() * 6, acak() * 6, 0.8 + acak() * 0.5))),
      pasangBanyak(batu(), [letak(-15, 0, -5, 1, 0.8), letak(15.5, 0, -5.5, 3, 0.9)]),
    );
    return akar;
  }

  protected override tempat(baris: readonly OrangPentas[]) {
    if (this.susunan.kursi.length !== baris.length) this.susunan = susunLingkaran(baris.length);
    const { kursi } = this.susunan;
    this.kursi.clear();
    this.tunggul.forEach((t, i) => {
      const k = kursi[i];
      t.visible = !!k;
      if (k) t.position.set(k.x, k.y, k.z);
    });
    return new Map(baris.map((o, i) => {
      const k = kursi[i]!;
      this.kursi.set(o.id, k);
      return [o.id, new Vector3(k.x, k.y + (o.sorot ? TUNGGUL : DUDUK), k.z)];
    }));
  }

  protected override diBelakang(id: string) { return !!this.kursi.get(id)?.luar; }
  protected override kakiLabel(y: number, z: number): readonly [number, number] { return [Math.max(0, y - TUNGGUL), z + 0.85]; }
  /** Setengah ke api, setengah ke kamera, supaya mukanya tetap kelihatan. */
  protected override hadap({ x, z }: Vector3) {
    const jauh = Math.hypot(x, z) || 1;
    return Math.atan2((x / jauh) * 0.8, z / jauh * 0.8 - 1.15);
  }

  protected override arahkan(n: number, dt: number) {
    const { clientWidth: w, clientHeight: h } = this.wadah;
    if (!w || !h) return;
    const { a, b } = this.susunan;
    const dua = this.susunan.kursi.some((k) => k.luar);
    const setengah = Math.tan(MathUtils.degToRad(this.kamera.fov / 2));
    const bawah = -1.75 * SIN - 0.25;
    // Dua baris: sisakan tempat untuk nama di atas kepala baris belakang.
    const atas = (dua ? 4.2 : 2.5) * COS + b * SIN;
    const tuju = Math.max(7.8, (atas - bawah) / BAWAH, (a * 2 + 2.6) / (w / h));
    this.lebar += (tuju - this.lebar) * (this.lebar === 0 || this.diam ? 1 : halus(2.5, dt));
    const jauh = this.lebar / 2 / setengah;
    this.lihat.set(0, (bawah - 0.15 + this.lebar / 2) / COS, 0);
    const goyang = this.diam ? 0 : Math.sin(this.waktu * 0.17) * 0.5;
    this.kamera.position.set(goyang, this.lihat.y + jauh * SIN, jauh * COS);
    this.kamera.lookAt(this.lihat);
    this.wadah.style.setProperty('--lebar-label', `${Math.round((h / this.lebar) * jarakDuduk(n) * 1.02)}px`);
    this.hias();
  }

  protected hias() {
    const t = this.waktu;
    const k = this.diam ? 0 : 1;
    this.api.scale.set(1.5 + Math.sin(t * 9) * 0.08 * k, 1.55 + (Math.sin(t * 7) * 0.16 + Math.sin(t * 13) * 0.1) * k, 1.5);
    this.api.rotation.y = Math.sin(t * 1.7) * 0.3 * k;
    this.nyala.intensity = 24 + (Math.sin(t * 8) * 2 + Math.sin(t * 13.7) * 1.6) * k;
    if (k && Math.random() < 0.12) this.cipratan.sembur(rentang(0.3), 1.2, 0.2, rentang(0.8), 5 + Math.random() * 2, rentang(0.5), 0.05);
    const bicara = this.orang.find((o) => o.sorot);
    const kursi = bicara && this.kursi.get(bicara.id);
    this.sorot.visible = !!kursi;
    if (kursi) this.sorot.position.set(kursi.x, kursi.y, kursi.z);
    this.sorot.scale.y = 6;
  }
}

const rentangTetap = (acak: () => number) => (acak() - 0.5) * 2;
