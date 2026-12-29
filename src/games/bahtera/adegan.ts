import {
  BufferAttribute, BufferGeometry, DirectionalLight, DoubleSide, DynamicDrawUsage, Fog, HemisphereLight, IcosahedronGeometry,
  InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, NoToneMapping, Object3D, PCFShadowMap, PerspectiveCamera, Scene, ShaderMaterial, Vector3, WebGLRenderer,
} from 'three';
import type { AvatarId } from '../../core/avatar';
import type { Kualitas } from '../../grafis/kualitas';
import { bahanGaris, buang } from '../../grafis/toon';
import { GudangModel, tanpaBayangan, type Tokoh } from './awak';
import { buatDunia, MATAHARI, WARNA_KABUT, type Dunia } from './dunia';
import { BendaLepas, GarisAngin, Konfeti, kubah, pitaArus, pusaran } from './efek';
import type { Kapal as JenisKapal } from './kapal';
import { LAMA_GOYAH, SKALA, type Arena, type Bahtera, type Peristiwa } from './simulasi';
import { WARNA_TIM } from './warna';

/** Adegan 3D Balap Bahtera. Hanya membaca hasil simulasi, tidak pernah mengubahnya. */

export interface AwakBahtera {
  nakhoda: { id: string; avatar: AvatarId } | null;
  pendayung: { id: string; avatar: AvatarId }[];
}
export interface Bingkai {
  arena: Arena;
  /** Detik sejak mulai. */
  waktu: number;
  /** Detik menuju mulai; negatif kalau sudah mulai. */
  menujuMulai: number;
  ketuk(id: string): number;
  /** Nomor tim pemenang, terisi setelah balapan selesai. */
  menang: number | null;
}

/** x, z, dan hadap kursi pendayung. Lebih dari ini tidak muat, jadi hanya disebut jumlahnya. */
const KURSI = [-1.25, -0.25, 0.75].flatMap((y) => [[-0.68, -y, 1], [0.68, -y, -1]] as const);
export const KURSI_MAKS = KURSI.length;
const JEJAK = 46;
const halus = (laju: number, dt: number) => 1 - Math.exp(-laju * dt);
const tenang = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Buih di belakang bahtera: pita yang melebar mengikuti jalurnya. */
class Jejak {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  private titik: { x: number; z: number; nx: number; nz: number; kuat: number }[] = [];
  private posisi = new BufferAttribute(new Float32Array(JEJAK * 6), 3).setUsage(DynamicDrawUsage);
  private uv = new BufferAttribute(new Float32Array(JEJAK * 6), 3).setUsage(DynamicDrawUsage);

  constructor(waktu: { value: number }) {
    const g = new BufferGeometry();
    g.setAttribute('position', this.posisi);
    g.setAttribute('jejak', this.uv);
    g.setIndex(Array.from({ length: JEJAK - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
    this.mesh = new Mesh(g, new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uWaktu: waktu },
      vertexShader: 'attribute vec3 jejak; varying vec3 vJejak; varying vec2 vDunia; void main() { vJejak = jejak; vDunia = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */`
        varying vec3 vJejak; varying vec2 vDunia; uniform float uWaktu;
        float acak(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float derau(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(acak(i), acak(i + vec2(1, 0)), f.x), mix(acak(i + vec2(0, 1)), acak(i + 1.0), f.x), f.y); }
        void main() {
          float usia = vJejak.y, sisi = abs(vJejak.x);
          float n = derau(vDunia * 1.5 + uWaktu * 0.2) * 0.65 + derau(vDunia * 3.7) * 0.35;
          float tepi = smoothstep(0.55, 0.95, sisi) * (1.0 - smoothstep(0.97, 1.0, sisi));
          float tengah = (1.0 - smoothstep(0.0, 0.75, sisi)) * (1.0 - usia * 1.7);
          float isi = max(tepi * 1.15, tengah) * vJejak.z * (1.0 - usia * 0.75);
          if (isi < n * 0.95) discard;
          gl_FragColor = vec4(isi > n * 1.35 ? vec3(1.0, 0.99, 0.95) : vec3(0.72, 0.94, 0.90), 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
  }

  perbarui(b: Bahtera) {
    const [sx, sz] = [Math.sin(b.arah), -Math.cos(b.arah)];
    const kini = { x: b.x + sx, z: b.z + sz, nx: -sz, nz: sx, kuat: Math.min(1, Math.hypot(b.vx, b.vz) / 9) };
    const lama = this.titik[1];
    if (!lama || Math.hypot(lama.x - kini.x, lama.z - kini.z) > 0.8) this.titik.unshift(kini);
    this.titik[0] = kini;
    this.titik.length = Math.min(this.titik.length, JEJAK);
    for (let i = 0; i < JEJAK; i++) {
      const p = this.titik[Math.min(i, this.titik.length - 1)]!;
      const u = i / (JEJAK - 1);
      const lebar = 1.3 + u * 4.4;
      for (const [k, s] of [[0, -1], [1, 1]] as const) {
        this.posisi.setXYZ(i * 2 + k, p.x + p.nx * lebar * s, 0.05, p.z + p.nz * lebar * s);
        this.uv.setXYZ(i * 2 + k, s, u, p.kuat);
      }
    }
    this.posisi.needsUpdate = this.uv.needsUpdate = true;
  }
}

/** Butir air bergaya kartun: bola putih kecil yang terlempar lalu mengecil. */
class Cipratan {
  readonly mesh: InstancedMesh;
  private butir: { p: Vector3; v: Vector3; umur: number; lama: number; besar: number }[] = [];
  private alat = new Object3D();

  constructor(private maks: number) {
    this.mesh = new InstancedMesh(new IcosahedronGeometry(1, 1), new MeshBasicMaterial({ color: '#fdfdf6' }), maks);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
  }

  sembur(x: number, y: number, z: number, vx: number, vy: number, vz: number, besar: number) {
    if (this.butir.length >= this.maks) return;
    this.butir.push({ p: new Vector3(x, y, z), v: new Vector3(vx, vy, vz), umur: 0, lama: 0.45 + Math.random() * 0.35, besar });
  }

  perbarui(dt: number) {
    this.butir = this.butir.filter((b) => (b.umur += dt) < b.lama && b.p.y > -0.3);
    this.butir.forEach((b, i) => {
      b.v.y -= 13 * dt;
      b.p.addScaledVector(b.v, dt);
      this.alat.position.copy(b.p);
      this.alat.scale.setScalar(b.besar * Math.sin(Math.min(1, (b.umur / b.lama) * 1.2 + 0.25) * Math.PI));
      this.alat.updateMatrix();
      this.mesh.setMatrixAt(i, this.alat.matrix);
    });
    this.mesh.count = this.butir.length;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

interface Kapal {
  jenis: JenisKapal | null;
  akar: Object3D;
  goyang: Object3D;
  bendera: Object3D;
  kemudi: Object3D;
  nakhoda: Tokoh | null;
  kursi: { id: string; tokoh: Tokoh; dayung: Object3D; sisi: number; fase: number }[];
  jejak: Jejak;
  kamera: PerspectiveCamera;
  arahKamera: number;
  dorong: number;
  guncang: number;
  /** Garis tepi awak dan bahtera, dimatikan di layar yang melihatnya dari jauh. */
  garis: Object3D[];
  awak: Object3D[];
  pelindung: Object3D;
  angin: GarisAngin;
}

export async function buatAdegan(wadah: HTMLElement, jumlah: number, kualitas: Kualitas) {
  const gudang = new GudangModel();
  const [renderer] = await Promise.all([
    Promise.resolve().then(() => new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })),
    gudang.muat(),
    document.fonts.load("800 92px 'Oxanium Variable'"),
  ]);
  return new Adegan(wadah, renderer, gudang, jumlah, kualitas);
}
export type { Adegan };

class Adegan {
  private adegan = new Scene();
  private dunia: Dunia;
  private matahari = new DirectionalLight('#ffeac2', 2.35);
  private kapal: Kapal[];
  private cipratan: Cipratan;
  private pengamat: ResizeObserver;
  private waktu = 0;
  private tandaAwak = '';
  private lepas: BendaLepas;
  private konfeti: Konfeti;
  private sejakMenang = 0;
  /** Hanya layar pemenang yang tampil, memenuhi layar. */
  private sorot: number | null = null;
  private tinggi: boolean;
  private diam = tenang();

  constructor(private wadah: HTMLElement, readonly renderer: WebGLRenderer, private gudang: GudangModel, jumlah: number, kualitas: Kualitas) {
    this.tinggi = kualitas === 'tinggi';
    this.dunia = buatDunia(!this.tinggi || jumlah > 2);
    renderer.toneMapping = NoToneMapping;
    renderer.shadowMap.enabled = this.tinggi;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.setScissorTest(true);
    renderer.info.autoReset = false;
    wadah.append(renderer.domElement);

    this.adegan.fog = new Fog(WARNA_KABUT, 150, 620);
    this.adegan.add(this.dunia.akar, new HemisphereLight('#a9c8ff', '#c79a78', 1.5), this.matahari, this.matahari.target);
    const { shadow } = this.matahari;
    this.matahari.castShadow = this.tinggi;
    // Tiga atau empat layar berarti bayangannya juga dihitung sebanyak itu.
    shadow.mapSize.setScalar(jumlah > 2 ? 1024 : 2048);
    shadow.bias = -0.0006;
    shadow.normalBias = 0.05;
    Object.assign(shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 1, far: 170 });

    this.cipratan = new Cipratan(this.tinggi ? 260 : 70);
    this.lepas = new BendaLepas(jumlah);
    this.konfeti = new Konfeti(this.tinggi ? 170 : 60);
    this.adegan.add(this.cipratan.mesh, this.konfeti.mesh, this.lepas.akar, pitaArus(this.dunia.waktu), pusaran(this.dunia.waktu));
    this.kapal = Array.from({ length: jumlah }, () => this.buatKapal());
    this.pengamat = new ResizeObserver(this.ukur);
    this.pengamat.observe(wadah);
    this.ukur();
  }

  private buatKapal(): Kapal {
    const [akar, goyang] = [new Object3D(), new Object3D()];
    akar.scale.setScalar(SKALA);
    const [pelindung, angin] = [kubah(), new GarisAngin()];
    akar.add(goyang, pelindung, angin.mesh);
    const jejak = new Jejak(this.dunia.waktu);
    this.adegan.add(akar, jejak.mesh);
    return { jenis: null, akar, goyang, bendera: new Object3D(), kemudi: new Object3D(), nakhoda: null, kursi: [], jejak, kamera: new PerspectiveCamera(60, 1, 0.3, 1500), arahKamera: 0, dorong: 0, guncang: 0, garis: [], awak: [], pelindung, angin };
  }

  /** Kapal bisa berganti selama nakhoda masih memilih. */
  private aturKapal(k: Kapal, t: number, jenis: JenisKapal) {
    if (k.jenis === jenis) return;
    k.jenis = jenis;
    k.goyang.remove(...k.goyang.children.filter((o) => o.userData.kapal));
    const [lambung, bendera, kemudi] = ['lambung', 'bendera', 'kemudi'].map((b) => this.gudang.ambil(jenis, b, WARNA_TIM[t]!.kain)) as [Object3D, Object3D, Object3D];
    for (const o of [lambung, bendera, kemudi]) o.userData.kapal = true;
    k.goyang.add(lambung, bendera, kemudi);
    Object.assign(k, { bendera, kemudi });
    this.kumpulkanGaris(k);
  }

  private kumpulkanGaris(k: Kapal) {
    k.garis = [];
    k.goyang.traverse((o) => { if (o instanceof Mesh && o.material === bahanGaris) k.garis.push(o); });
  }

  aturAwak(awak: readonly AwakBahtera[]) {
    const tanda = JSON.stringify(awak);
    if (tanda === this.tandaAwak) return;
    this.tandaAwak = tanda;
    awak.forEach((a, t) => {
      const k = this.kapal[t]!;
      const warna = WARNA_TIM[t]!.kain;
      k.goyang.remove(...(k.nakhoda ? [k.nakhoda.akar] : []), ...k.kursi.flatMap((x) => [x.tokoh.akar, x.dayung]));
      k.nakhoda = a.nakhoda && this.gudang.tokoh(a.nakhoda.avatar, warna);
      if (k.nakhoda) {
        k.nakhoda.akar.position.set(0, 0.94, 2.95);
        k.nakhoda.akar.scale.setScalar(1.12);
        k.goyang.add(k.nakhoda.akar);
      }
      k.kursi = a.pendayung.slice(0, KURSI_MAKS).map(({ id, avatar }, i) => {
        const [x, z, sisi] = KURSI[i]!;
        const tokoh = this.gudang.tokoh(avatar, warna);
        tokoh.akar.position.set(x, 0.42, z);
        // Pendayung menghadap buritan, jadi wajahnya terlihat dari kamera.
        tokoh.akar.rotation.y = Math.PI;
        const dayung = this.gudang.ambil('bahtera', 'dayung', warna);
        dayung.position.set(-sisi * 1.5, 1.12, z + 0.35);
        dayung.scale.x = -sisi;
        tanpaBayangan(dayung);
        k.goyang.add(tokoh.akar, dayung);
        return { id, tokoh, dayung, sisi, fase: i * 0.12 };
      });
      k.awak = [...(k.nakhoda ? [k.nakhoda.akar] : []), ...k.kursi.flatMap((x) => [x.tokoh.akar, x.dayung])];
      this.kumpulkanGaris(k);
    });
  }

  peristiwa(daftar: readonly Peristiwa[]) {
    for (const p of daftar) {
      if (p.jenis === 'terhempas' || p.jenis === 'terjala') this.kapal[p.tim]!.guncang = 1;
      if ('keras' in p && p.keras >= 1.2) this.kapal[p.tim]!.guncang = Math.min(1, p.keras / 7);
    }
  }

  gambar(b: Bingkai, dt: number) {
    this.waktu += dt;
    this.dunia.waktu.value = this.waktu;
    this.kapal.forEach((k, t) => this.gerakkan(k, b.arena.bahtera[t]!, b, t, dt));
    this.lepas.perbarui(b.arena, this.waktu, b.waktu);
    this.sorot = b.menang;
    this.sejakMenang = b.menang === null ? 0 : this.sejakMenang + dt;
    const juara = b.arena.bahtera[b.menang ?? 0]!;
    this.konfeti.perbarui(juara.x, juara.z, this.diam ? 0 : this.sejakMenang);
    this.cipratan.perbarui(dt);
    this.lukis();
  }

  private gerakkan(k: Kapal, b: Bahtera, bingkai: Bingkai, t: number, dt: number) {
    this.aturKapal(k, t, b.kapal);
    const w = this.waktu + t * 1.7;
    const laju = Math.hypot(b.vx, b.vz);
    const [mx, mz] = [Math.sin(b.arah), -Math.cos(b.arah)];
    k.akar.position.set(b.x, 0.04 + Math.sin(w * 1.7) * 0.07, b.z);
    k.akar.rotation.y = -b.arah;
    k.guncang *= Math.exp(-5 * dt);
    // Terhempas ombak: terpelanting satu putaran, lalu kembali lurus.
    const putaran = b.goyah > 0 && !this.diam ? (b.goyah / LAMA_GOYAH) ** 2 * Math.PI * 2 : 0;
    k.pelindung.visible = b.pelindung > 0 && (b.pelindung > 2 || Math.sin(this.waktu * 18) > 0);
    k.angin.perbarui(this.waktu, b.angin > 0);
    k.goyang.rotation.set(Math.sin(w * 1.35) * 0.018 + laju * 0.0032, putaran, Math.sin(w * 1.1) * 0.022 - b.setir * Math.min(1, laju / 9) * 0.13 + Math.sin(this.waktu * 34) * k.guncang * 0.05);
    k.bendera.rotation.y = -Math.PI / 2 + Math.sin(w * 5.2) * 0.22 + b.setir * 0.3;
    k.kemudi.rotation.y = -b.setir * 0.5;
    const menang = bingkai.menang === t;
    const lompat = menang ? Math.abs(Math.sin(this.waktu * 6)) : 0;

    if (k.nakhoda) {
      const { akar, bagian } = k.nakhoda;
      akar.position.y = 0.94 + lompat * 0.35;
      akar.rotation.set(0, -b.setir * 0.35, -b.setir * 0.16);
      bagian.kepala.rotation.set(Math.sin(w * 2) * 0.03, -b.setir * 0.4, 0);
      for (const [tangan, s] of [[bagian.tanganKi, -1], [bagian.tanganKa, 1]] as const) tangan.rotation.set(menang ? 2.7 : 0.75 + b.setir * s * 0.25, 0, menang ? s * 0.4 : 0);
    }
    for (const p of k.kursi) {
      const tenaga = bingkai.ketuk(p.id);
      p.fase += dt * (0.35 + tenaga * 1.9);
      const ayun = Math.sin(p.fase * Math.PI * 2);
      const angkat = Math.cos(p.fase * Math.PI * 2);
      const luas = 0.25 + tenaga * 0.75;
      p.dayung.rotation.set(0, -ayun * 0.55 * luas * -p.sisi, angkat * 0.16 * luas * -p.sisi);
      const { akar, bagian } = p.tokoh;
      akar.position.y = 0.42 + lompat * 0.35;
      akar.rotation.x = menang ? 0 : -ayun * 0.24 * luas;
      bagian.kepala.rotation.set(ayun * 0.1 * luas, 0, 0);
      for (const [tangan, s] of [[bagian.tanganKi, -1], [bagian.tanganKa, 1]] as const) tangan.rotation.set(menang ? 2.7 : 0.95 - ayun * 0.5 * luas, 0, menang ? s * 0.4 : 0);
      // Dayung masuk air: ciprat.
      if (angkat < -0.6 && Math.random() < tenaga * dt * 26) {
        const samping = -p.sisi * 3.4 * SKALA;
        const maju = -p.tokoh.akar.position.z * SKALA;
        this.cipratan.sembur(b.x - mz * samping + mx * maju, 0.1, b.z + mx * samping + mz * maju, -mx * 2 + rentang(1), 2.2 + Math.random() * 1.6, -mz * 2 + rentang(1), 0.08 + Math.random() * 0.1);
      }
    }
    k.jejak.perbarui(b);
    // Air tersibak di haluan, dan lebih banyak saat menabrak.
    const banyak = Math.max(0, laju - 6) * dt * 7 + k.guncang * dt * 60;
    for (let i = 0; i < banyak || (i === 0 && Math.random() < banyak); i++) {
      const s = Math.random() < 0.5 ? -1 : 1;
      const [depan, samping] = [(2.4 + Math.random()) * SKALA, s * 1.25 * SKALA];
      this.cipratan.sembur(b.x + mx * depan - mz * samping, 0.15, b.z + mz * depan + mx * samping, b.vx * 0.55 - mz * s * 2.4 + rentang(1), 1.6 + Math.random() * 2, b.vz * 0.55 + mx * s * 2.4 + rentang(1), 0.07 + Math.random() * 0.13);
      if (i > 12) break;
    }
    this.arahkan(k, b, bingkai, dt);
  }

  private arahkan(k: Kapal, b: Bahtera, { menujuMulai, menang }: Bingkai, dt: number) {
    const tenaga = b.tenaga;
    k.dorong += (tenaga + (b.angin > 0 ? 1.4 : 0) - k.dorong) * halus(2.5, dt);
    // Kamera menyusul haluan sedikit terlambat, jadi belokannya terasa.
    const beda = Math.atan2(Math.sin(b.arah - k.arahKamera), Math.cos(b.arah - k.arahKamera));
    k.arahKamera += beda * (Math.abs(beda) > 1.5 ? 1 : halus(3.2, dt));
    // Pembuka: dari depan supaya wajah semua awak terlihat, lalu berputar ke belakang.
    const buka = this.diam ? 0 : MathUtils.smoothstep(menujuMulai, 0.6, 5.2);
    const akhir = menang !== null || b.finis !== null;
    const putar = akhir ? Math.PI * 0.82 + (this.diam ? 0 : Math.sin(this.waktu * 0.35) * 0.35) : buka * Math.PI * 0.86;
    const a = k.arahKamera + putar;
    const dekat = Math.max(buka, akhir ? 1 : 0);
    const jauh = MathUtils.lerp(8.2 + k.dorong * 0.7, 6.8, dekat);
    const tinggi = MathUtils.lerp(4.7, 2.6, dekat);
    const [mx, mz] = [Math.sin(a), -Math.cos(a)];
    const goncang = this.diam ? 0 : k.guncang * 0.16;
    k.kamera.position.set(b.x - mx * jauh + rentang(goncang), tinggi + rentang(goncang), b.z - mz * jauh);
    const lihat = MathUtils.lerp(7.5, 0, dekat);
    k.kamera.lookAt(b.x + mx * lihat, MathUtils.lerp(0.9, menang === null ? 1.1 : 0.1, dekat), b.z + mz * lihat);
    if (!this.diam) k.kamera.rotateZ(-b.setir * 0.035 * (1 - dekat));
    k.kamera.fov = 58 + (this.diam ? 0 : k.dorong * 9 * (1 - dekat));
  }

  /** Letak tiap layar, dari kiri atas, dalam pecahan 0–1. */
  static bagi(jumlah: number): [number, number, number, number][] {
    if (jumlah === 1) return [[0, 0, 1, 1]];
    if (jumlah === 2) return [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]];
    return Array.from({ length: jumlah }, (_, i) => [(i % 2) / 2, Math.floor(i / 2) / 2, 0.5, 0.5]);
  }

  private lukis() {
    const { clientWidth: w, clientHeight: h } = this.wadah;
    this.renderer.info.reset();
    const tampil = this.sorot === null ? this.kapal : [this.kapal[this.sorot]!];
    Adegan.bagi(tampil.length).forEach(([x, y, lebar, tinggi], t) => {
      const k = tampil[t]!;
      const kotak = [x * w, (1 - y - tinggi) * h, lebar * w, tinggi * h] as const;
      this.renderer.setViewport(...kotak);
      this.renderer.setScissor(...kotak);
      k.kamera.aspect = (lebar * w) / (tinggi * h);
      // Papan hasil ada di kanan, jadi bahtera juara digeser ke kiri.
      if (this.sorot === null) k.kamera.clearViewOffset();
      else k.kamera.setViewOffset(w, h, w * 0.2, 0, w, h);
      k.kamera.updateProjectionMatrix();
      this.dunia.langit.position.copy(k.kamera.position).setY(0);
      // Bayangan hanya dihitung di sekitar bahtera layar ini, dibulatkan supaya tepinya tidak berkedip.
      const bulat = (n: number) => Math.round(n / 2) * 2;
      this.matahari.target.position.set(bulat(k.akar.position.x + Math.sin(k.arahKamera) * 20), 0, bulat(k.akar.position.z - Math.cos(k.arahKamera) * 20));
      this.matahari.position.copy(this.matahari.target.position).addScaledVector(MATAHARI, 85);
      for (const lain of this.kapal) {
        const jauh = lain.akar.position.distanceTo(k.kamera.position);
        for (const o of lain.garis) o.visible = jauh < 45;
        for (const o of lain.awak) o.visible = jauh < 130;
      }
      this.renderer.render(this.adegan, k.kamera);
    });
  }

  private ukur = () => {
    const { clientWidth: w, clientHeight: h } = this.wadah;
    if (!w || !h) return;
    const penuh = Math.min(devicePixelRatio, Math.sqrt((1920 * 1080) / (w * h)));
    // Yang mahal adalah piksel pemandangannya; di layar yang kecil-kecil, selisih ini nyaris tidak terlihat.
    this.renderer.setPixelRatio(penuh * (!this.tinggi ? 0.7 : this.kapal.length > 2 ? 0.85 : 1));
    this.renderer.setSize(w, h);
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
  }
}

const rentang = (n: number) => (Math.random() - 0.5) * 2 * n;
