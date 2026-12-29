import {
  BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, RingGeometry, ShaderMaterial,
  SphereGeometry, type IUniform,
} from 'three';
import { batangKayu, bintang, gulungan, ikanBesar, jala } from '../../grafis/benda';
import { bahanSinar } from '../../grafis/partikel';
import { bahanGaris, bahanToon, pasang } from '../../grafis/toon';
import { ARUS, BATANG, di, letak, letakBatang, CAHAYA, PUSARAN } from './lintasan';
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
        float panah = fract(vArus.y / 4.4 + abs(vArus.x) * 0.55 - uWaktu * 3.4);
        float pinggir = step(0.9, abs(vArus.x));
        float ujung = smoothstep(0.0, 3.0, vArus.y) * smoothstep(26.0, 23.0, vArus.y);
        if (ujung < 0.5) discard;
        bool terang = panah < 0.34 && abs(vArus.x) < 0.8;
        gl_FragColor = terang ? vec4(1.0, 0.86, 0.22, 1.0) : pinggir > 0.5 ? vec4(1.0, 1.0, 0.96, 1.0) : vec4(0.20, 0.95, 0.95, 0.85);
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

/** Bintang di dalam gelembung cahaya, melayang di atas air: jelas untuk diambil, bukan dihindari. */
class BintangItem {
  readonly mesh: InstancedMesh[];

  constructor(uWaktu: IUniform<number>) {
    const { isi, garis } = bintang();
    const n = CAHAYA.length;
    const gelembung = new ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 vN; varying vec3 vP; void main() { vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vN = normalMatrix * mat3(instanceMatrix) * normal; vP = -p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: /* glsl */`
        varying vec3 vN; varying vec3 vP;
        void main() {
          float f = 1.0 - abs(dot(normalize(vN), normalize(vP)));
          gl_FragColor = f > 0.74 ? vec4(1.0, 1.0, 0.86, 0.95) : f > 0.5 ? vec4(1.0, 0.90, 0.45, 0.5) : vec4(1.0, 0.93, 0.55, 0.26);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = [
      new InstancedMesh(isi, bahanToon, n), new InstancedMesh(garis, bahanGaris, n), new InstancedMesh(new SphereGeometry(1.45, 24, 16), gelembung, n),
      new InstancedMesh(new CylinderGeometry(1, 1.35, 1, 20, 1, true).translate(0, 0.5, 0), bahanSinar(uWaktu), n),
      new InstancedMesh(new RingGeometry(0.8, 1, 32).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.9, depthWrite: false }), n),
    ];
    const emas = new Color(0.95, 0.68, 0.16);
    for (let i = 0; i < n; i++) this.mesh[3]!.setColorAt(i, emas);
    this.mesh.forEach((m, i) => { m.frustumCulled = false; m.renderOrder = i < 2 ? 0 : 5; });
  }

  perbarui(kembali: readonly number[], waktu: number, balapan: number) {
    CAHAYA.forEach((p, i) => {
      // 0: belum pernah diambil, jadi sudah terlihat sejak hitung mundur.
      const lama = kembali[i] === 0 ? 1 : balapan - kembali[i]!;
      const besar = lama < 0 ? 0 : Math.max(0.001, Math.min(1, lama * 3));
      const y = 1.75 + Math.sin(waktu * 2.2 + i) * 0.16;
      const pasang = (m: InstancedMesh, tinggi: number, putar: number, x: number, sy = x) => {
        alat.position.set(p.x, tinggi, p.z);
        alat.rotation.set(0, putar, 0);
        alat.scale.set(x * besar, sy * besar, x * besar);
        alat.updateMatrix();
        m.setMatrixAt(i, alat.matrix);
      };
      const [isi, garis, gelembung, sinar, cincin] = this.mesh as [InstancedMesh, InstancedMesh, InstancedMesh, InstancedMesh, InstancedMesh];
      for (const m of [isi, garis]) pasang(m, y, waktu * 1.6 + i, 0.92);
      pasang(gelembung, y, 0, 1 + Math.sin(waktu * 3.1 + i) * 0.04);
      pasang(sinar, 0.05, 0, 1, 7);
      pasang(cincin, 0.09, 0, 1.7 + Math.sin(waktu * 3.1 + i) * 0.2);
    });
    for (const m of this.mesh) m.instanceMatrix.needsUpdate = true;
  }
}

/** Bintang item, batang hanyut, jala, tali kail, ikan besar, dan ombak kiriman. */
export class BendaLepas {
  readonly akar = new Object3D();
  private cahaya: BintangItem;
  private batang: Object3D[];
  private ombak: Object3D[] = [];
  private bentukOmbak = gulungan();
  private jala: Object3D[];
  private ikan: Object3D[];
  private tali: Mesh[];

  constructor(jumlah: number, uWaktu: IUniform<number>) {
    const [bentukBatang, bentukJala, bentukIkan] = [batangKayu(), jala(), ikanBesar()];
    this.jala = Array.from({ length: 10 }, () => pasang(bentukJala, false));
    this.ikan = Array.from({ length: jumlah }, () => pasang(bentukIkan));
    const [silinder, coklat] = [new CylinderGeometry(0.07, 0.07, 1, 6).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: '#4a2a14' })];
    this.tali = Array.from({ length: jumlah }, () => new Mesh(silinder, coklat));
    this.cahaya = new BintangItem(uWaktu);
    this.batang = BATANG.map(() => pasang(bentukBatang));
    this.akar.add(...this.cahaya.mesh, ...this.batang, ...this.jala, ...this.ikan, ...this.tali);
  }

  perbarui(arena: Arena, waktu: number, balapan: number) {
    this.cahaya.perbarui(arena.cahaya, waktu, balapan);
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
