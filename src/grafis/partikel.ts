import { AdditiveBlending, Color, DoubleSide, IcosahedronGeometry, InstancedMesh, MeshBasicMaterial, Object3D, PlaneGeometry, ShaderMaterial, Vector3, type IUniform } from 'three';

const alat = new Object3D();
export const rentang = (n: number) => (Math.random() - 0.5) * 2 * n;

/** Butir bergaya kartun (air, debu, kilau): bola kecil yang terlempar lalu mengecil. */
export class Cipratan {
  readonly mesh: InstancedMesh;
  private butir: { p: Vector3; v: Vector3; umur: number; lama: number; besar: number }[] = [];

  constructor(private maks: number, warna = '#fdfdf6') {
    this.mesh = new InstancedMesh(new IcosahedronGeometry(1, 1), new MeshBasicMaterial({ color: warna }), maks);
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
      alat.position.copy(b.p);
      alat.scale.setScalar(b.besar * Math.sin(Math.min(1, (b.umur / b.lama) * 1.2 + 0.25) * Math.PI));
      alat.updateMatrix();
      this.mesh.setMatrixAt(i, alat.matrix);
    });
    this.mesh.count = this.butir.length;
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

/** Tiang cahaya bergaris untuk `InstancedMesh` berwarna; tingginya 0 sampai 1, memudar ke atas. */
export const bahanSinar = (uWaktu: IUniform<number>) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uWaktu },
  vertexShader: 'varying float vY; varying vec3 vW; varying float vA; void main() { vY = position.y; vA = atan(position.x, position.z); vW = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
  fragmentShader: 'varying float vY; varying vec3 vW; varying float vA; uniform float uWaktu; void main() { float garis = step(0.1, sin(vA * 4.0 + uWaktu * 1.5)); gl_FragColor = vec4(vW * (1.0 - vY) * (0.55 + 0.45 * garis), 1.0); }',
});
