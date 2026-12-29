import { DirectionalLight, Fog, HemisphereLight, MathUtils, NoToneMapping, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer, type Object3D } from 'three';
import { MATAHARI, WARNA_KABUT, type Dunia } from './alam';
import type { GudangModel, Tokoh } from './gudang';
import type { Kualitas } from './kualitas';
import { Cipratan, Konfeti } from './partikel';
import { buang } from './toon';

export const halus = (laju: number, dt: number) => 1 - Math.exp(-laju * dt);
/** Tinggi karakter dari telapak sampai ujung kepala, dalam meter. */
export const TINGGI_TOKOH = 1.75;

export const buatRenderer = () => new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });

/** Dasar adegan 3D satu kamera: dunia, cahaya, partikel, label nama, ukuran layar, dan pembersihan. */
export abstract class Lukisan {
  protected adegan = new Scene();
  protected kamera = new PerspectiveCamera(40, 1, 0.3, 1500);
  protected waktu = 0;
  protected readonly tinggi: boolean;
  protected readonly diam = matchMedia('(prefers-reduced-motion: reduce)').matches;
  protected cipratan: Cipratan;
  protected konfeti: Konfeti;
  private matahari = new DirectionalLight('#ffeac2', 2.35);
  private pengamat: ResizeObserver;
  private lapisan = document.createElement('div');
  private label = new Map<string, { el: HTMLElement; di: Vector3; isi: string; dipakai: boolean }>();
  private titik = new Vector3();

  /** `cakupan`: separuh lebar daerah yang punya bayangan. */
  constructor(protected wadah: HTMLElement, readonly renderer: WebGLRenderer, protected gudang: GudangModel, kualitas: Kualitas, protected dunia: Dunia, cakupan: number) {
    this.tinggi = kualitas === 'tinggi';
    renderer.toneMapping = NoToneMapping;
    renderer.shadowMap.enabled = this.tinggi;
    renderer.shadowMap.type = PCFShadowMap;
    this.lapisan.className = 'label-3d';
    this.lapisan.ariaHidden = 'true';
    wadah.append(renderer.domElement, this.lapisan);

    this.adegan.fog = new Fog(WARNA_KABUT, 150, 620);
    this.matahari.position.copy(MATAHARI).multiplyScalar(60);
    this.matahari.castShadow = this.tinggi;
    const { shadow } = this.matahari;
    shadow.mapSize.setScalar(2048);
    shadow.bias = -0.0006;
    shadow.normalBias = 0.05;
    Object.assign(shadow.camera, { left: -cakupan, right: cakupan, top: cakupan, bottom: -cakupan, near: 1, far: 120 });
    this.cipratan = new Cipratan(this.tinggi ? 260 : 70);
    this.konfeti = new Konfeti(this.tinggi ? 170 : 60);
    this.adegan.add(dunia.akar, new HemisphereLight('#a9c8ff', '#c79a78', 1.5), this.matahari, this.matahari.target, this.cipratan.mesh, this.konfeti.mesh);
    this.pengamat = new ResizeObserver(this.ukur);
    this.pengamat.observe(wadah);
    this.ukur();
  }

  /** Teks HTML yang menempel di satu titik dunia. Dipanggil tiap frame; yang tidak dipanggil lagi dihapus. */
  protected tulis(id: string, x: number, y: number, z: number, isi: string, kelas = '', warna = '') {
    let l = this.label.get(id);
    if (!l) {
      l = { el: document.createElement('span'), di: new Vector3(), isi: '', dipakai: true };
      this.lapisan.append(l.el);
      this.label.set(id, l);
    }
    l.dipakai = true;
    l.di.set(x, y, z);
    const tanda = `${kelas}|${warna}|${isi}`;
    if (tanda === l.isi) return;
    l.isi = tanda;
    l.el.textContent = isi;
    l.el.className = kelas;
    l.el.style.setProperty('--isi', warna);
  }

  protected mulaiGambar(dt: number) {
    this.waktu += dt;
    this.dunia.waktu.value = this.waktu;
    this.cipratan.perbarui(dt);
    for (const l of this.label.values()) l.dipakai = false;
  }

  protected selesaiGambar() {
    this.kamera.updateProjectionMatrix();
    this.kamera.updateMatrixWorld();
    this.dunia.langit.position.copy(this.kamera.position).setY(0);
    this.renderer.render(this.adegan, this.kamera);
    const { clientWidth: w, clientHeight: h } = this.wadah;
    for (const [id, l] of this.label) {
      if (!l.dipakai) {
        l.el.remove();
        this.label.delete(id);
        continue;
      }
      const p = this.titik.copy(l.di).project(this.kamera);
      l.el.style.transform = `translate(${(((p.x + 1) / 2) * w).toFixed(1)}px, ${(((1 - p.y) / 2) * h).toFixed(1)}px) translate(-50%, -50%)`;
    }
  }

  /** Dipakai alat ukur. */
  lukis() {
    this.renderer.render(this.adegan, this.kamera);
  }

  private ukur = () => {
    const { clientWidth: w, clientHeight: h } = this.wadah;
    if (!w || !h) return;
    const penuh = Math.min(devicePixelRatio, Math.sqrt((1920 * 1080) / (w * h)));
    this.renderer.setPixelRatio(penuh * (this.tinggi ? 1 : 0.7));
    this.renderer.setSize(w, h);
    this.kamera.aspect = w / h;
  };

  tutup() {
    this.pengamat.disconnect();
    buang(this.adegan);
    for (const t of this.dunia.tekstur) t.dispose();
    this.gudang.buang();
    this.matahari.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
    this.lapisan.remove();
  }
}

/** Gerak dasar karakter. `lari` dan `sorak` 0 sampai 1. */
export function gerakkanTokoh({ bagian }: Tokoh, waktu: number, { lari = 0, sorak = 0, sedih = 0 }: { lari?: number; sorak?: number; sedih?: number }) {
  const ayun = Math.sin(waktu * 13) * lari;
  bagian.kepala.rotation.set(sedih * 0.35 - sorak * 0.12 + Math.sin(waktu * 2) * 0.03, Math.sin(waktu * 0.9) * 0.12 * (1 - lari), Math.sin(waktu * 6) * 0.07 * sorak);
  for (const [tangan, s] of [[bagian.tanganKi, -1], [bagian.tanganKa, 1]] as const) {
    tangan.rotation.set(MathUtils.lerp(ayun * s * 0.9 + lari * 0.5, 2.7 + Math.sin(waktu * 11) * 0.15, sorak), 0, sorak * s * 0.4);
  }
}

export const hadapkan = (o: Object3D, tujuan: number, laju: number, dt: number) => {
  const beda = Math.atan2(Math.sin(tujuan - o.rotation.y), Math.cos(tujuan - o.rotation.y));
  o.rotation.y += beda * halus(laju, dt);
};
