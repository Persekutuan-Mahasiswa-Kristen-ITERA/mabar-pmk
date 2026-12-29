import {
  BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, ShaderMaterial,
  SphereGeometry, type IUniform,
} from 'three';
import { batangKayu, gulungan, ikanBesar, jala, peti } from '../../grafis/benda';
import { pasang } from '../../grafis/toon';
import { ARUS, BATANG, di, letak, letakBatang, PETI, PUSARAN } from './lintasan';
import { SKALA, type Arena } from './simulasi';

/** Benda dan efek yang bergerak selama balapan. */

const alat = new Object3D();
const hadap = (s: number) => { const p = di(s); return Math.atan2(-p.tx, -p.tz); };

/** Panah bergerak di permukaan air: lewat sini lebih cepat. */
export function pitaArus(uWaktu: IUniform<number>) {
  const m = new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uWaktu },
    vertexShader: 'attribute vec2 arus; varying vec2 vArus; void main() { vArus = arus; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      varying vec2 vArus; uniform float uWaktu;
      void main() {
        float panah = fract(vArus.y / 4.4 + abs(vArus.x) * 0.55 - uWaktu * 2.1);
        float pinggir = step(0.9, abs(vArus.x));
        float ujung = smoothstep(0.0, 3.0, vArus.y) * smoothstep(26.0, 23.0, vArus.y);
        if (ujung < 0.5) discard;
        bool terang = panah < 0.34 && abs(vArus.x) < 0.8;
        gl_FragColor = terang ? vec4(1.0, 0.95, 0.62, 1.0) : pinggir > 0.5 ? vec4(1.0, 1.0, 0.96, 0.95) : vec4(0.35, 0.90, 0.86, 0.6);
        #include <colorspace_fragment>
      }`,
  });
  const akar = new Object3D();
  for (const a of ARUS) {
    const [titik, arus, indeks]: [number[], number[], number[]] = [[], [], []];
    for (let i = 0; i <= 13; i++) {
      const p = di(a.s + i * 2);
      const l = letak(a.s + i * 2, a.pecahan);
      for (const x of [-1, 0, 1]) {
        titik.push(l.x - p.tz * a.lebar * x, 0.07, l.z + p.tx * a.lebar * x);
        arus.push(x, i * 2);
      }
      if (i < 13) for (const k of [0, 1]) { const n = i * 3 + k; indeks.push(n, n + 1, n + 3, n + 1, n + 4, n + 3); }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(titik), 3));
    g.setAttribute('arus', new BufferAttribute(new Float32Array(arus), 2));
    g.setIndex(indeks);
    m.side = DoubleSide;
    const mesh = new Mesh(g, m);
    mesh.renderOrder = 4;
    akar.add(mesh);
  }
  return akar;
}

/** Pusaran air: lengan spiral yang berputar ke tengah. */
export function pusaran(uWaktu: IUniform<number>) {
  const m = new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uWaktu },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      varying vec2 vP; uniform float uWaktu;
      void main() {
        float r = length(vP); if (r > 1.0) discard;
        float lengan = fract(atan(vP.y, vP.x) / 6.2831853 * 3.0 + log(r + 0.08) * 1.5 + uWaktu * 0.9);
        vec3 w = mix(vec3(0.03, 0.22, 0.36), vec3(0.09, 0.50, 0.60), smoothstep(0.1, 0.8, r));
        if (lengan < 0.2 + r * 0.12) w = vec3(0.93, 1.0, 0.98);
        if (r < 0.13) w = vec3(0.02, 0.12, 0.22);
        gl_FragColor = vec4(w, r > 0.9 ? 0.6 : 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const akar = new Object3D();
  for (const p of PUSARAN) {
    const mesh = new Mesh(new CircleGeometry(1, 40).rotateX(-Math.PI / 2), m);
    mesh.position.set(p.x, 0.06, p.z);
    mesh.scale.setScalar(p.r + 0.6);
    mesh.renderOrder = 4;
    akar.add(mesh);
  }
  return akar;
}

/** Peti, batang hanyut, jala, tali kail, ikan besar, dan ombak kiriman. */
export class BendaLepas {
  readonly akar = new Object3D();
  private peti: Object3D[];
  private batang: Object3D[];
  private ombak: Object3D[] = [];
  private bentukOmbak = gulungan();
  private jala: Object3D[];
  private ikan: Object3D[];
  private tali: Mesh[];

  constructor(jumlah: number) {
    const [bentukPeti, bentukBatang, bentukJala, bentukIkan] = [peti(), batangKayu(), jala(), ikanBesar()];
    this.jala = Array.from({ length: 10 }, () => pasang(bentukJala, false));
    this.ikan = Array.from({ length: jumlah }, () => pasang(bentukIkan));
    const [silinder, coklat] = [new CylinderGeometry(0.07, 0.07, 1, 6).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: '#4a2a14' })];
    this.tali = Array.from({ length: jumlah }, () => new Mesh(silinder, coklat));
    this.peti = PETI.map((p) => { const o = pasang(bentukPeti); o.position.set(p.x, 0, p.z); return o; });
    this.batang = BATANG.map(() => pasang(bentukBatang));
    this.akar.add(...this.peti, ...this.batang, ...this.jala, ...this.ikan, ...this.tali);
  }

  perbarui(arena: Arena, waktu: number, balapan: number) {
    this.peti.forEach((o, i) => {
      // 0: belum pernah diambil, jadi sudah terlihat sejak hitung mundur.
      const lama = arena.peti[i] === 0 ? 1 : balapan - arena.peti[i]!;
      o.visible = lama >= 0;
      o.scale.setScalar(1.15 * Math.min(1, lama * 3));
      o.position.y = 0.15 + Math.sin(waktu * 2.2 + i) * 0.14;
      o.rotation.set(Math.sin(waktu * 1.6 + i) * 0.07, waktu * 0.7 + i, Math.cos(waktu * 1.9 + i) * 0.07);
    });
    this.batang.forEach((o, i) => {
      const b = BATANG[i]!;
      const l = letakBatang(b, balapan);
      o.position.set(l.x, Math.sin(waktu * 1.8 + i) * 0.1, l.z);
      o.rotation.set(Math.sin(waktu * 0.9 + i) * 0.35, hadap(b.s) + Math.sin(waktu * 0.5 + i) * 0.3, 0);
    });
    this.jala.forEach((o, i) => {
      const j = arena.jala[i];
      o.visible = j !== undefined;
      if (j) o.position.set(j.x, 0.05 + Math.sin(waktu * 2 + i) * 0.06, j.z);
    });
    arena.bahtera.forEach((b, t) => {
      const [ikan, tali] = [this.ikan[t]!, this.tali[t]!];
      const [mx, mz] = [Math.sin(b.arah), -Math.cos(b.arah)];
      ikan.visible = b.ikan > 0;
      if (ikan.visible) {
        const lompat = Math.sin(waktu * 7);
        ikan.position.set(b.x + mx * 7.5, 0.55 + lompat * 0.6, b.z + mz * 7.5);
        ikan.rotation.set(Math.cos(waktu * 7) * 0.25, -b.arah, 0, 'YXZ');
        ikan.scale.setScalar(1.25 * Math.min(1, b.ikan * 2));
      }
      // Tali dari haluan ke yang dikait, atau ke ikan yang menarik.
      const sasaran = b.ikan > 0 ? ikan.position : b.kail > 0 ? arena.bahtera[b.kailKe] : undefined;
      tali.visible = sasaran !== undefined;
      if (!sasaran) return;
      const [ax, az] = [b.x + mx * 3 * SKALA, b.z + mz * 3 * SKALA];
      tali.position.set((ax + sasaran.x) / 2, 1, (az + sasaran.z) / 2);
      tali.scale.set(1, 1, Math.hypot(sasaran.x - ax, sasaran.z - az));
      tali.rotation.y = Math.atan2(sasaran.x - ax, sasaran.z - az);
    });
    while (this.ombak.length < arena.ombak.length) {
      const o = pasang(this.bentukOmbak);
      this.ombak.push(o);
      this.akar.add(o);
    }
    this.ombak.forEach((o, i) => {
      const g = arena.ombak[i];
      o.visible = g !== undefined;
      if (!g) return;
      const p = di(g.s);
      const tinggi = Math.min(1, (g.s - (g.sampai - 107)) / 9, (g.sampai - g.s) / 12);
      o.position.set(p.x, 0, p.z);
      o.rotation.y = hadap(g.s);
      o.scale.set(p.lebar - 0.5, Math.max(0.05, tinggi) * 0.95, 1.1);
    });
  }
}

/** Kubah pelindung: hanya pinggirnya yang terlihat, jadi awaknya tidak tertutup. */
export function kubah() {
  const m = new Mesh(new SphereGeometry(1, 28, 18), new ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vN; varying vec3 vP; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vP = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: /* glsl */`
      varying vec3 vN; varying vec3 vP;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vP)));
        gl_FragColor = f > 0.82 ? vec4(1.0, 1.0, 0.92, 0.95) : f > 0.62 ? vec4(1.0, 0.86, 0.42, 0.5) : vec4(1.0, 0.92, 0.6, 0.13);
        #include <colorspace_fragment>
      }`,
  }));
  m.scale.set(3.3, 3.5, 5.3);
  m.position.y = 0.6;
  m.renderOrder = 5;
  m.visible = false;
  return m;
}

/** Garis angin yang menyusul bahtera dari belakang. */
export class GarisAngin {
  readonly mesh = new InstancedMesh(new BoxGeometry(0.07, 0.07, 1), new MeshBasicMaterial({ color: '#ffffff' }), 22);

  constructor() {
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  perbarui(waktu: number, nyala: boolean) {
    this.mesh.visible = nyala;
    if (!nyala) return;
    for (let i = 0; i < 22; i++) {
      const t = (waktu * 2.4 + i * 0.137) % 1;
      const a = i * 2.4;
      alat.position.set(Math.cos(a) * (2.6 + (i % 4) * 0.7), 1.6 + Math.sin(a) * 1.7, 9 - t * 22);
      alat.scale.set(1, 1, 2.5 * Math.sin(t * Math.PI));
      alat.rotation.set(0, 0, 0);
      alat.updateMatrix();
      this.mesh.setMatrixAt(i, alat.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

const WARNA_KONFETI = ['#f4c64e', '#d8452f', '#2f9e5c', '#fff6e2', '#3c9cc0'].map((w) => new Color(w));

export class Konfeti {
  readonly mesh: InstancedMesh;

  constructor(private jumlah: number) {
    this.mesh = new InstancedMesh(new PlaneGeometry(0.2, 0.32), new MeshBasicMaterial({ side: DoubleSide }), jumlah);
    for (let i = 0; i < jumlah; i++) this.mesh.setColorAt(i, WARNA_KONFETI[i % 5]!);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  /** `lama`: detik sejak mulai turun. */
  perbarui(x: number, z: number, lama: number) {
    this.mesh.visible = lama > 0;
    for (let i = 0; i < this.jumlah && lama > 0; i++) {
      const acak = (n: number) => { const v = Math.sin(i * n) * 43758.5; return v - Math.floor(v); };
      const umur = lama * (0.9 + acak(1.3) * 0.7) - acak(7.7) * 2.5;
      const y = 9 - ((((umur * 2.4) % 9.5) + 9.5) % 9.5);
      alat.position.set(x + (acak(12.9) - 0.5) * 15 + Math.sin(umur * 2 + i) * 0.5, umur < 0 ? -50 : y, z + (acak(78.2) - 0.5) * 15);
      alat.rotation.set(umur * 3 + i, umur * 2.2, i);
      alat.scale.setScalar(1);
      alat.updateMatrix();
      this.mesh.setMatrixAt(i, alat.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
