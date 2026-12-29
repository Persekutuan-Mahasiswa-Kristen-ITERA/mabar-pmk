import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Euler, IcosahedronGeometry, ExtrudeGeometry, Matrix4, PlaneGeometry, Quaternion, Shape, SphereGeometry, TorusGeometry, Vector3,
} from 'three';
import { beriWarna, buatBentuk, type Bentuk } from './toon';

/** Benda pemandangan pesisir, dibangun dari bentuk dasar. Titik asalnya di tanah. */

type Titik = readonly [number, number, number];
const NOL: Titik = [0, 0, 0];

function taruh(g: BufferGeometry, warna: string, pos: Titik, putar: Titik = NOL, skala: Titik = [1, 1, 1]): BufferGeometry {
  g.applyMatrix4(new Matrix4().compose(new Vector3(...pos), new Quaternion().setFromEuler(new Euler(...putar)), new Vector3(...skala)));
  return beriWarna(g.index ? g.toNonIndexed() : g, new Color(warna));
}

/** Geser tiap titik, lalu hitung ulang normalnya. */
function ubah(g: BufferGeometry, f: (v: Vector3) => void): BufferGeometry {
  const p = g.getAttribute('position');
  const v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    f(v.fromBufferAttribute(p, i));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

const goyang = (v: Vector3, k: number) => Math.sin(v.x * 2.1 * k + 1.3) * Math.sin(v.y * 1.7 * k + 0.4) * Math.sin(v.z * 2.3 * k + 2.2);

const kotak = (w: number, h: number, d: number, warna: string, pos: Titik, putar?: Titik) => taruh(new BoxGeometry(w, h, d), warna, pos, putar);

export function palem(): Bentuk {
  const batang = ubah(new CylinderGeometry(0.17, 0.3, 6.4, 7, 9).translate(0, 3.2, 0), (v) => {
    const t = v.y / 6.4;
    const cincin = 1 + (Math.round(t * 9) % 2 ? 0.16 : -0.06);
    v.x = v.x * cincin + t * t * 1.3;
    v.z *= cincin;
  });
  const daun: BufferGeometry[] = [];
  for (let i = 0; i < 11; i++) {
    const atas = i >= 7;
    const a = (i / (atas ? 4 : 7)) * Math.PI * 2 + (atas ? 0.4 : 0);
    const panjang = atas ? 2.3 : 3.1;
    const g = ubah(new ConeGeometry(0.42, panjang, 4, 5).rotateY(Math.PI / 4).translate(0, panjang / 2, 0), (v) => {
      const t = v.y / panjang;
      const lebar = Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) * 1.25 + 0.12;
      const lipat = Math.abs(v.x) * 0.45;
      v.set(t * panjang * 0.95, (atas ? 1.5 : 0.95) * t - (atas ? 2.1 : 2.7) * t * t - lipat * lebar + v.z * 0.3, v.x * lebar * (1 / Math.max(0.35, 1 - t * 0.6)));
    });
    daun.push(taruh(g, atas ? '#8cc152' : i % 2 ? '#5fa046' : '#6fb04a', [1.3, 6.35, 0], [0, a, 0]));
  }
  const kurma = [0.5, 2.4, 4.4].map((a) => taruh(new IcosahedronGeometry(0.24, 1), '#c9702e', [1.3 + Math.cos(a) * 0.32, 6, Math.sin(a) * 0.32], NOL, [1, 1.3, 1]));
  return buatBentuk([taruh(batang, '#a9774a', NOL), ...daun, ...kurma]);
}

export function zaitun(): Bentuk {
  const batang = ubah(new CylinderGeometry(0.2, 0.42, 2.6, 7, 4).translate(0, 1.3, 0), (v) => { v.x += Math.sin(v.y * 1.6) * 0.25; });
  const gumpal = ([x, y, z]: Titik, r: number, warna: string) => taruh(ubah(new IcosahedronGeometry(r, 2), (v) => v.multiplyScalar(1 + goyang(v, 2.4 / r) * 0.28)), warna, [x, y, z], NOL, [1, 0.82, 1]);
  return buatBentuk([
    taruh(batang, '#8d6a4a', NOL),
    gumpal([0, 3.1, 0], 1.55, '#6f9a4a'), gumpal([1.2, 2.75, 0.4], 1.05, '#5f8c45'), gumpal([-1.15, 2.8, -0.3], 1.15, '#5f8c45'),
    gumpal([0.1, 2.7, -1.1], 1, '#5f8c45'), gumpal([0.25, 4, 0.1], 1.05, '#8db95a'),
  ]);
}

export function semak(): Bentuk {
  const g = (x: number, y: number, z: number, r: number, w: string) => taruh(ubah(new IcosahedronGeometry(r, 2), (v) => v.multiplyScalar(1 + goyang(v, 3) * 0.3)), w, [x, y, z], NOL, [1, 0.8, 1]);
  return buatBentuk([g(0, 0.4, 0, 0.75, '#78a94c'), g(0.65, 0.25, 0.2, 0.5, '#699a45'), g(-0.55, 0.3, -0.2, 0.55, '#8fbd58')]);
}

export function alang(): Bentuk {
  return buatBentuk(Array.from({ length: 9 }, (_, i) => {
    const [a, r] = [i * 2.4, 0.12 * Math.sqrt(i) + 0.05];
    const t = 1.2 + ((i * 7) % 5) * 0.22;
    return taruh(new ConeGeometry(0.075, t, 4).translate(0, t / 2, 0), i % 3 ? '#8fb257' : '#b9c766', [Math.cos(a) * r * 1.8, -0.1, Math.sin(a) * r * 1.8], [Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28]);
  }));
}

export function batu(): Bentuk {
  const g = (r: number, p: Titik, w: string, s: Titik) => taruh(ubah(new IcosahedronGeometry(r, 1), (v) => v.multiplyScalar(1 + goyang(v, 1.6) * 0.5)), w, p, [0.3, r * 5, 0.1], s);
  return buatBentuk([g(1.3, [0, 0.45, 0], '#c79a72', [1.2, 0.85, 1]), g(0.8, [1.3, 0.25, 0.5], '#b88a64', [1, 0.8, 1.1]), g(0.5, [-1.1, 0.15, 0.7], '#d6ac83', [1, 0.8, 1])]);
}

export function rumah(): Bentuk {
  const tembok = '#f0d6a8';
  return buatBentuk([
    kotak(6, 4, 5, tembok, [0, 2, 0]), kotak(6.5, 0.45, 5.5, '#d9b27c', [0, 4.15, 0]), kotak(3.4, 2.6, 3.4, '#f7e3bd', [-1, 5.6, 0.3]), kotak(3.8, 0.4, 3.8, '#d9b27c', [-1, 7, 0.3]),
    kotak(1.3, 2.3, 0.25, '#7c4a24', [0.9, 1.15, 2.55]), kotak(1.7, 0.3, 0.35, '#b87a43', [0.9, 2.45, 2.55]),
    kotak(1, 1, 0.2, '#5b7f94', [-1.6, 2.4, 2.52]), kotak(1.3, 0.2, 0.35, '#b87a43', [-1.6, 1.8, 2.55]), kotak(0.9, 0.9, 0.2, '#5b7f94', [-1, 5.7, 2.02]),
    kotak(0.2, 1, 1, '#5b7f94', [3.02, 2.4, 0]), kotak(0.2, 1, 1, '#5b7f94', [-3.02, 2.4, 0.5]),
    // Kain peneduh
    kotak(2.6, 0.14, 1.8, '#d8674a', [0.9, 2.95, 3.4], [0.28, 0, 0]), kotak(0.1, 2.6, 0.1, '#7c4a24', [-0.3, 1.3, 4.2]), kotak(0.1, 2.6, 0.1, '#7c4a24', [2.1, 1.3, 4.2]),
    ...[-2.4, -0.8, 0.8, 2.4].map((x) => kotak(0.2, 0.2, 0.7, '#7c4a24', [x, 3.6, 2.7])),
    taruh(new CylinderGeometry(0.32, 0.22, 0.8, 9), '#c8693a', [2.3, 0.4, 3]),
  ]);
}

export function tenda(): Bentuk {
  const kain = (warna: string, r: number, h: number, y: number) => taruh(ubah(new ConeGeometry(r, h, 8, 3).toNonIndexed(), (v) => { v.multiplyScalar(1 - Math.sin(((v.y + h / 2) / h) * Math.PI) * 0.12); }), warna, [0, y, 0]);
  return buatBentuk([kain('#e9c998', 3, 3.4, 1.7), kain('#b3563a', 1.05, 1.25, 2.85), taruh(new CylinderGeometry(0.07, 0.07, 1, 6), '#7c4a24', [0, 3.6, 0]), kotak(1, 1.7, 0.4, '#5e3719', [0, 0.8, 2.25], [-0.6, 0, 0])]);
}

/** Tiang gapura; kain benderanya dipasang adegan. */
export function tiangGapura(): Bentuk {
  const cincin = (y: number, r: number, h: number, w: string) => taruh(new CylinderGeometry(r, r * 1.05, h, 10), w, [0, y, 0]);
  return buatBentuk([
    cincin(0, 1.9, 3, '#c79a72'), cincin(1.6, 2.15, 0.4, '#e3bd8c'), cincin(5.6, 1.25, 7.6, '#ecca97'), cincin(4, 1.38, 0.35, '#d0a06c'), cincin(7.2, 1.38, 0.35, '#d0a06c'),
    cincin(9.6, 1.65, 0.6, '#e3bd8c'), taruh(new ConeGeometry(1.5, 1.9, 10), '#c8693a', [0, 10.85, 0]), taruh(new IcosahedronGeometry(0.35, 2), '#f4c64e', [0, 11.95, 0]),
  ]);
}

export function pelampung(): Bentuk {
  return buatBentuk([
    taruh(new IcosahedronGeometry(0.55, 2), '#fff6e2', [0, 0.1, 0], NOL, [1, 0.8, 1]), taruh(new CylinderGeometry(0.585, 0.585, 0.22, 14), '#d8503a', [0, 0.14, 0]),
    taruh(new CylinderGeometry(0.05, 0.05, 1.1, 5), '#7c4a24', [0, 0.9, 0]), taruh(new ConeGeometry(0.3, 0.75, 4), '#d8503a', [0.3, 1.2, 0], [0, 0, -Math.PI / 2], [1, 1, 0.2]),
  ]);
}

/** Bintang gemuk, garis tengahnya sekitar 2; mukanya di z. */
export function bintang(): Bentuk {
  const s = new Shape();
  for (let i = 0; i < 10; i++) {
    const [a, r] = [(i / 10) * Math.PI * 2 + Math.PI / 2, i % 2 ? 0.52 : 1];
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.12, bevelSegments: 2 }).translate(0, 0, -0.09);
  return buatBentuk([taruh(g, '#ffd23f', NOL)]);
}

/** Burung putih pembawa manna, kepalanya di -z. Sayapnya terpisah supaya bisa mengepak. */
export function burung(): Bentuk {
  return buatBentuk([
    taruh(new SphereGeometry(0.34, 14, 10), '#ffffff', NOL, [0.12, 0, 0], [0.9, 0.85, 1.5]), taruh(new SphereGeometry(0.23, 12, 10), '#ffffff', [0, 0.2, -0.55]),
    taruh(new ConeGeometry(0.08, 0.24, 6), '#f0913a', [0, 0.17, -0.83], [-Math.PI / 2, 0, 0]), taruh(new ConeGeometry(0.34, 0.65, 5), '#c9dcec', [0, 0.06, 0.72], [-Math.PI / 2, 0, 0], [1, 1, 0.25]),
    ...[-1, 1].map((s) => taruh(new CylinderGeometry(0.03, 0.03, 0.4, 5), '#f0913a', [s * 0.12, -0.38, 0.05])),
  ], [-1, 1].map((s) => taruh(new SphereGeometry(0.045, 8, 6), '#1d1a22', [s * 0.17, 0.26, -0.68])));
}

/** Satu sayap, pangkalnya di titik asal dan membentang ke +x. Bentuknya setangkup, jadi sisi lain cukup diputar. */
export function sayap(): Bentuk {
  return buatBentuk([
    taruh(new SphereGeometry(0.5, 12, 8), '#ffffff', [0.42, 0, 0], NOL, [1, 0.14, 0.62]), taruh(new SphereGeometry(0.4, 12, 8), '#a9c8e4', [0.9, 0, 0], NOL, [1, 0.13, 0.55]),
  ]);
}

export function batangKayu(): Bentuk {
  const g = ubah(new CylinderGeometry(0.75, 0.85, 4.4, 10, 5), (v) => v.multiplyScalar(1 + goyang(v, 1.4) * 0.1));
  return buatBentuk([
    taruh(g, '#8d5a33', [0, 0.25, 0], [0, 0, Math.PI / 2]), ...[-1, 1].map((s) => taruh(new CylinderGeometry(0.62, 0.62, 0.12, 10), '#e8bd84', [s * 2.22, 0.25, 0], [0, 0, Math.PI / 2])),
    ...[-1, 1].map((s) => taruh(new CylinderGeometry(0.3, 0.3, 0.14, 8), '#c08a52', [s * 2.28, 0.25, 0], [0, 0, Math.PI / 2])),
    taruh(new CylinderGeometry(0.16, 0.24, 1.1, 6), '#8d5a33', [0.7, 1.1, 0.15], [0.3, 0, -0.5]), taruh(new IcosahedronGeometry(0.36, 1), '#7fae4d', [0.98, 1.65, 0.3], NOL, [1, 0.6, 1]),
  ]);
}

/** Ombak besar selebar 2 satuan; depannya -z. Dilebarkan sesuai sungai. */
export function gulungan(): Bentuk {
  const s = new Shape();
  ([[2.6, -0.4], [1.3, 0.75], [0.5, 1.75], [-0.35, 2.35], [-1.15, 2.2], [-1.5, 1.65], [-0.95, 1.7], [-0.6, 1.2], [-0.55, 0.5], [-0.9, -0.4]] as const).forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  const badan = new ExtrudeGeometry(s, { depth: 2, bevelEnabled: false, steps: 1 }).translate(0, 0, -1).rotateY(-Math.PI / 2);
  const buih = Array.from({ length: 17 }, (_, i) => taruh(new IcosahedronGeometry(0.42 + (i % 3) * 0.1, 1), '#ffffff', [-1 + i / 8, 2.15 - (i % 2) * 0.2, -1 - (i % 3) * 0.12], NOL, [0.13, 1, 1]));
  // Goresan terang di punggungnya, supaya tidak terlihat seperti tembok.
  const punggung = Array.from({ length: 22 }, (_, i) => {
    const y = 0.25 + ((i * 7) % 5) * 0.3;
    return kotak(0.07 + (i % 4) * 0.03, 0.09, 0.09, i % 3 ? '#8fe0e0' : '#ffffff', [-0.95 + i * 0.09, y, y < 0.75 ? 2.6 - (y + 0.4) * 1.13 : 1.3 - (y - 0.75) * 0.8]);
  });
  return buatBentuk([taruh(badan, '#2fa7bd', NOL), ...buih], punggung);
}

/** Ikan besar yang menarik kapal; kepalanya di -z. */
export function ikanBesar(): Bentuk {
  const badan = ubah(new SphereGeometry(1, 20, 14), (v) => { v.set(v.x * 1.35 * (v.z > 0 ? 1 - v.z * 0.55 : 1), v.y * 1.05, v.z * 2.6); });
  return buatBentuk([
    taruh(badan, '#3f7fb8', NOL), taruh(new SphereGeometry(1, 18, 10), '#dff1f5', [0, -0.28, -0.25], NOL, [1.22, 0.86, 2.3]),
    ...[-1, 1].map((s) => taruh(new SphereGeometry(1, 10, 6), '#2f6799', [s * 0.75, 0.45, 3], [0, s * 0.7, 0], [0.85, 0.12, 0.45])),
    ...[-1, 1].map((s) => taruh(new SphereGeometry(1, 10, 6), '#2f6799', [s * 1.55, -0.2, -0.3], [0, s * 0.5, s * -0.5], [0.8, 0.1, 0.4])),
    ...[-1, 1].map((s) => taruh(new SphereGeometry(0.17, 10, 8), '#1d1a22', [s * 1.05, 0.3, -1.45])),
  ], [-1, 1].map((s) => taruh(new SphereGeometry(0.06, 8, 6), '#ffffff', [s * 1.16, 0.39, -1.53])));
}

/** Jala bulat dengan pelampung di pinggirnya. */
export function jala(): Bentuk {
  const tali = (panjang: number, letak: readonly [number, number, number], putar: number) => taruh(new CylinderGeometry(0.05, 0.05, panjang, 5), '#f3e3b6', letak, [0, putar, Math.PI / 2]);
  const garis = [-1.4, -0.7, 0, 0.7, 1.4].flatMap((d) => { const p = 2 * Math.sqrt(2.2 ** 2 - d * d); return [tali(p, [0, 0.16, d], 0), tali(p, [d, 0.16, 0], Math.PI / 2)]; });
  const apung = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return taruh(new SphereGeometry(0.27, 10, 8), i % 2 ? '#e2553f' : '#fff6e2', [Math.cos(a) * 2.2, 0.16, Math.sin(a) * 2.2]); });
  return buatBentuk([taruh(new TorusGeometry(2.2, 0.08, 6, 26), '#d9b877', [0, 0.16, 0], [Math.PI / 2, 0, 0]), ...garis, ...apung]);
}

export function semakKering(): Bentuk {
  return buatBentuk(Array.from({ length: 11 }, (_, i) => {
    const a = i * 2.4;
    const t = 0.55 + ((i * 7) % 5) * 0.13;
    return taruh(new ConeGeometry(0.07, t, 4).translate(0, t / 2, 0), i % 3 ? '#a98b4a' : '#8f9a4e', [Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12], [Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75]);
  }));
}

export function gentong(): Bentuk {
  const g = (x: number, z: number, s: number, w: string) => [
    taruh(new SphereGeometry(0.42 * s, 12, 9), w, [x, 0.42 * s, z], NOL, [1, 1.1, 1]), taruh(new CylinderGeometry(0.2 * s, 0.26 * s, 0.26 * s, 10), w, [x, 0.95 * s, z]), taruh(new CylinderGeometry(0.28 * s, 0.24 * s, 0.09 * s, 10), '#e3a06a', [x, 1.1 * s, z]),
  ];
  return buatBentuk([...g(0, 0, 1, '#c8693a'), ...g(0.85, 0.2, 0.75, '#b85a34')]);
}

export function apiUnggun(): Bentuk {
  const cincin = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return taruh(new IcosahedronGeometry(0.2, 1), '#a98263', [Math.cos(a) * 0.72, 0.12, Math.sin(a) * 0.72], NOL, [1, 0.75, 1]); });
  const kayu = [0, 1, 2].map((i) => taruh(new CylinderGeometry(0.09, 0.09, 1.1, 6), '#7c4a24', [0, 0.2, 0], [0, i * 1.05, Math.PI / 2 - 0.15]));
  const lidah = (x: number, z: number, h: number, r: number, w: string) => taruh(new ConeGeometry(r, h, 7), w, [x, 0.2 + h / 2, z]);
  return buatBentuk([...cincin, ...kayu, lidah(0, 0, 1, 0.34, '#f07a2a'), lidah(0.2, 0.1, 0.6, 0.2, '#f07a2a')], [lidah(0, 0.2, 0.55, 0.17, '#ffd964')]);
}

/** Tiang dengan kain panjang bergaris; kainnya menghadap +z. */
export function panji(warna: string): Bentuk {
  const kain = new Shape();
  ([[-0.5, 0], [0.5, 0], [0.5, -2], [0, -1.6], [-0.5, -2]] as const).forEach(([x, y], i) => (i ? kain.lineTo(x, y) : kain.moveTo(x, y)));
  return buatBentuk([
    taruh(new CylinderGeometry(0.07, 0.09, 4.4, 7), '#7c4a24', [0, 2.2, 0]), taruh(new CylinderGeometry(0.05, 0.05, 1.3, 6), '#7c4a24', [0, 4.1, 0.1], [0, 0, Math.PI / 2]), taruh(new IcosahedronGeometry(0.15, 1), '#f4c64e', [0, 4.5, 0]),
    taruh(new ExtrudeGeometry(kain, { depth: 0.05, bevelEnabled: false }), warna, [0, 4.05, 0.08]),
  ], [kotak(1, 0.16, 0.07, '#f4c64e', [0, 3.75, 0.11]), taruh(new CylinderGeometry(0.22, 0.22, 0.04, 14), '#fff6e2', [0, 3.2, 0.14], [Math.PI / 2, 0, 0])]);
}

/** Bakul gendong; punggung pemakainya di -z. Isinya bentuk tersendiri supaya bisa bertambah. */
export function bakul(): Bentuk {
  return buatBentuk([
    taruh(new CylinderGeometry(0.36, 0.25, 0.52, 12), '#b9793c', [0, 0.26, 0]), taruh(new TorusGeometry(0.36, 0.055, 6, 16), '#e0ab66', [0, 0.52, 0], [Math.PI / 2, 0, 0]),
    ...[0.14, 0.32].map((y) => taruh(new TorusGeometry(0.27 + y * 0.2, 0.03, 5, 16), '#e0ab66', [0, y, 0], [Math.PI / 2, 0, 0])),
  ]);
}

export function isiBakul(): Bentuk {
  const g = (x: number, y: number, z: number, r: number) => taruh(new IcosahedronGeometry(r, 1), '#fff6e2', [x, y, z], NOL, [1, 0.8, 1]);
  return buatBentuk([g(0, 0.06, 0, 0.27), g(0.16, 0.1, 0.1, 0.15), g(-0.17, 0.1, 0.04, 0.15), g(0.02, 0.16, -0.14, 0.15), g(0, 0.26, 0.04, 0.14)]);
}

/** Setumpuk kepingan manna. */
export function manna(emas: boolean): Bentuk {
  const [a, b, c] = emas ? ['#f4c02e', '#ffdb5c', '#fff3b0'] : ['#f3e2bd', '#fff8e6', '#ffffff'];
  const keping = (x: number, y: number, z: number, r: number, putar: Titik) => [
    taruh(new SphereGeometry(r, 14, 8), a, [x, y, z], putar, [1, 0.38, 1]), taruh(new SphereGeometry(r * 0.72, 12, 6), b, [x, y + r * 0.17, z], putar, [1, 0.3, 1]),
  ];
  return buatBentuk([...keping(0, 0.17, 0, 0.46, NOL), ...keping(0.24, 0.43, 0.12, 0.3, [0.25, 0, -0.3]), ...keping(-0.22, 0.41, -0.04, 0.26, [0, 0, 0.35])], [taruh(new SphereGeometry(0.09, 8, 6), c, [-0.14, 0.42, 0.32], NOL, [1.4, 0.6, 1])]);
}

/** Tembok batu pasir sepanjang 1 petak di sumbu x, setinggi `t`. Pilar menutup kedua ujungnya. */
export function tembok(panjang: number, t: number, tebal: number): Bentuk {
  const bata = Array.from({ length: 9 }, (_, i) => {
    const [baris, kolom] = [i % 3, Math.floor(i / 3)];
    const w = 0.42 + ((i * 5) % 3) * 0.13;
    return kotak(w, t * 0.2, tebal + 0.05, i % 2 ? '#d29a60' : '#f3d09a', [(kolom - 1) * panjang * 0.29 + (baris % 2 ? 0.3 : -0.15), t * (0.17 + baris * 0.27), 0]);
  });
  return buatBentuk([kotak(panjang, t, tebal, '#e4b57b', [0, t / 2, 0]), kotak(panjang, 0.16, tebal + 0.14, '#fbe3b4', [0, t + 0.02, 0])], bata);
}

/** Pilar di pertemuan tembok, dengan hiasan di puncaknya. */
export function pilar(t: number, lebar: number, hiasan: 'polos' | 'lentera' | 'pot'): Bentuk {
  const atas = t + 0.38;
  const puncak = hiasan === 'lentera' ? [
    kotak(0.44, 0.08, 0.44, '#7c4a24', [0, atas + 0.04, 0]), kotak(0.36, 0.42, 0.36, '#ffd964', [0, atas + 0.29, 0]), taruh(new ConeGeometry(0.2, 0.2, 4), '#7c4a24', [0, atas + 0.6, 0], [0, Math.PI / 4, 0]),
  ] : hiasan === 'pot' ? [
    taruh(new CylinderGeometry(0.24, 0.16, 0.28, 9), '#c8693a', [0, atas + 0.14, 0]), taruh(new IcosahedronGeometry(0.3, 1), '#6fa648', [0, atas + 0.42, 0], NOL, [1, 0.85, 1]), taruh(new IcosahedronGeometry(0.2, 1), '#8dbd58', [0.16, atas + 0.55, 0.08]),
  ] : [];
  return buatBentuk([
    kotak(lebar, t + 0.22, lebar, '#d9a469', [0, (t + 0.22) / 2, 0]), kotak(lebar + 0.16, 0.2, lebar + 0.16, '#fbe3b4', [0, t + 0.28, 0]), kotak(lebar + 0.12, 0.2, lebar + 0.12, '#c08a52', [0, 0.1, 0]), ...puncak,
  ]);
}

/** Bola besar milik satu tim, berjari-jari 1. Pitanya membuat gelindingnya terlihat. */
export function bolaTim(warna: string, pita: string): Bentuk {
  const cincin = (putar: Titik) => taruh(new TorusGeometry(0.965, 0.085, 7, 36), pita, NOL, putar);
  const kancing = ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const).map((p) => taruh(new SphereGeometry(0.24, 12, 8), '#f4c64e', [p[0] * 0.88, p[1] * 0.88, p[2] * 0.88]));
  return buatBentuk([taruh(new SphereGeometry(1, 28, 20), warna, NOL), cincin(NOL), cincin([Math.PI / 2, 0, 0]), cincin([0, Math.PI / 2, 0]), ...kancing]);
}

/** Lentera gantung; titik asalnya di ujung atas talinya, lenteranya `tali` meter di bawah. */
export function lentera(tali: number): Bentuk {
  const y = -tali;
  return buatBentuk([
    taruh(new CylinderGeometry(0.025, 0.025, tali, 5), '#5e3719', [0, y / 2, 0]), taruh(new ConeGeometry(0.42, 0.3, 6), '#7c4a24', [0, y - 0.1, 0]),
    taruh(new CylinderGeometry(0.3, 0.24, 0.62, 6), '#ffc94a', [0, y - 0.55, 0]), taruh(new CylinderGeometry(0.33, 0.33, 0.08, 6), '#7c4a24', [0, y - 0.26, 0]), taruh(new CylinderGeometry(0.29, 0.25, 0.1, 6), '#7c4a24', [0, y - 0.9, 0]),
    ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return taruh(new CylinderGeometry(0.022, 0.022, 0.64, 4), '#7c4a24', [Math.sin(a) * 0.28, y - 0.56, Math.cos(a) * 0.28]); }),
  ], [taruh(new SphereGeometry(0.13, 8, 6), '#fff3b0', [0, y - 0.6, 0.2], NOL, [1, 1.5, 0.5])]);
}

/** Kain tirai berlipat menghadap +z, dari x 0 sampai `lebar`, dengan pinggiran emas di bawah. */
export function tirai(lebar: number, tinggi: number, lipatan: number, terang: string, gelap: string): BufferGeometry {
  const g = ubah(new PlaneGeometry(lebar, tinggi, lipatan * 8, 2).translate(lebar / 2, tinggi / 2, 0), (v) => {
    // Baris tengahnya diturunkan jadi batas pinggiran emas.
    if (Math.abs(v.y - tinggi / 2) < 0.01) v.y = 0.4;
    v.z = Math.sin((v.x / lebar) * lipatan * Math.PI * 2) * 0.32 * (1.15 - (v.y / tinggi) * 0.3);
  }).toNonIndexed();
  const p = g.getAttribute('position');
  const [a, b, emas] = [terang, gelap, '#e8b53a'].map((w) => new Color(w));
  beriWarna(g, a!);
  const warna = g.getAttribute('color');
  // Warnanya per segitiga supaya batas lipatannya tegas.
  for (let i = 0; i < p.count; i += 3) {
    const [x, y] = [(p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, Math.min(p.getY(i), p.getY(i + 1), p.getY(i + 2))];
    const w = y < 0.01 ? emas! : Math.sin((x / lebar) * lipatan * Math.PI * 2 + 0.5) > -0.35 ? a! : b!;
    for (let k = i; k < i + 3; k++) warna.setXYZ(k, w.r, w.g, w.b);
  }
  return g;
}

/** Peti kayu untuk dipanjat, setinggi `t`. */
export function petiKayu(t: number): Bentuk {
  const [l, tebal] = [1.5, 0.14];
  return buatBentuk([
    kotak(l - 0.1, t - 0.04, l - 0.1, '#b87a43', [0, t / 2, 0]),
    ...[-1, 1].flatMap((s) => [kotak(tebal, t, 0.12, '#8d5a33', [s * (l - tebal) / 2, t / 2, l / 2 - 0.02]), kotak(l, tebal, 0.12, '#8d5a33', [0, t / 2 + (s * (t - tebal)) / 2, l / 2 - 0.02])]),
    kotak(l * 1.15, tebal, 0.08, '#96592f', [0, t / 2, l / 2 - 0.03], [0, 0, 0.75]),
  ]);
}

/** Dinding bengkel lukis di bidang `z`: jendela, rak berisi cat, dan lukisan. */
export function bengkel(z: number): Bentuk {
  const cat = ['#d8503a', '#f4c64e', '#2f9e5c', '#3c9cc0', '#fff6e2', '#8d5a9c'];
  const isi: BufferGeometry[] = [kotak(52, 17, 0.4, '#f0d6a8', [0, 7, z - 0.2]), kotak(52, 0.9, 0.5, '#a66637', [0, 0.45, z]), kotak(52, 0.16, 0.6, '#7c4a24', [0, 0.95, z])];
  for (const x of [-21, -14, -7, 0, 7, 14, 21]) isi.push(kotak(0.5, 17, 0.55, '#8d5a33', [x - 3.5, 7, z]));
  const jendela = (x: number, y: number) => [
    kotak(3.4, 3.4, 0.3, '#7c4a24', [x, y, z + 0.05]), kotak(3, 3, 0.34, '#9fdcec', [x, y, z + 0.06]), kotak(3, 0.9, 0.36, '#8db95a', [x, y - 1.05, z + 0.06]),
    kotak(0.16, 3, 0.42, '#7c4a24', [x, y, z + 0.06]), kotak(3, 0.16, 0.42, '#7c4a24', [x, y, z + 0.06]), kotak(3.8, 0.22, 0.6, '#a66637', [x, y - 1.75, z + 0.15]),
  ];
  const rak = (x: number, y: number) => [
    kotak(4.6, 0.16, 0.8, '#7c4a24', [x, y, z + 0.4]),
    ...Array.from({ length: 6 }, (_, i) => [
      taruh(new CylinderGeometry(0.25, 0.22, 0.5, 10), '#e9c998', [x - 1.85 + i * 0.74, y + 0.33, z + 0.45]), taruh(new CylinderGeometry(0.27, 0.27, 0.14, 10), cat[i]!, [x - 1.85 + i * 0.74, y + 0.62, z + 0.45]),
      ...(i % 3 ? [] : [0.12, -0.1].map((m) => taruh(new CylinderGeometry(0.035, 0.035, 0.8, 5), '#7c4a24', [x - 1.85 + i * 0.74 + m, y + 0.95, z + 0.45], [0, 0, -m * 2]))),
    ]).flat(),
  ];
  const lukisan = (x: number, y: number, a: string, b: string) => [
    kotak(2.2, 1.8, 0.2, '#e8b53a', [x, y, z + 0.1]), kotak(1.9, 1.5, 0.24, a, [x, y, z + 0.1]), kotak(1.9, 0.5, 0.26, b, [x, y - 0.5, z + 0.1]), taruh(new CylinderGeometry(0.26, 0.26, 0.28, 16), '#fff3b0', [x + 0.45, y + 0.3, z + 0.1], [Math.PI / 2, 0, 0]),
  ];
  isi.push(
    ...jendela(-14, 6), ...jendela(14, 6), ...jendela(-7, 8.5), ...jendela(7, 8.5), ...rak(7, 2.3), ...rak(-7, 2.3), ...rak(14, 2.3), ...rak(0, 2.3),
    ...lukisan(-14, 2.6, '#f2a553', '#3c9cc0'), ...lukisan(0, 5.6, '#9fdcec', '#6fa648'),
  );
  return buatBentuk(isi);
}

/** Lidah api setinggi 1 meter; digoyang oleh adegan. */
export function lidahApi(): Bentuk {
  const lidah = (x: number, z: number, h: number, r: number, w: string) => taruh(new ConeGeometry(r, h, 8), w, [x, h / 2, z]);
  return buatBentuk([lidah(0, 0, 1, 0.36, '#f07a2a'), lidah(0.26, 0.08, 0.62, 0.2, '#f07a2a'), lidah(-0.24, 0.1, 0.55, 0.19, '#f07a2a')], [lidah(0, 0.24, 0.62, 0.2, '#ffd964'), lidah(0.02, 0.36, 0.34, 0.1, '#fff3b0')]);
}

/** Tunggul kayu untuk duduk, setinggi `t`. */
export function tunggul(t: number): Bentuk {
  return buatBentuk([taruh(new CylinderGeometry(0.52, 0.6, t, 11), '#8d5a33', [0, t / 2, 0]), taruh(new CylinderGeometry(0.46, 0.46, 0.05, 11), '#e8bd84', [0, t + 0.01, 0])], [taruh(new CylinderGeometry(0.26, 0.26, 0.03, 11), '#c08a52', [0, t + 0.035, 0])]);
}
