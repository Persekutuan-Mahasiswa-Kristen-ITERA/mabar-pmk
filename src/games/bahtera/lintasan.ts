/** Lintasan sungai: murni angka, dipakai simulasi, peta kecil, dan adegan 3D. Satuan meter, maju ke arah -z. */

const TITIK: readonly (readonly [number, number])[] = [
  [0, 0], [0, -80], [35, -160], [75, -225], [70, -300], [5, -350], [-60, -400], [-85, -475], [-45, -545], [20, -590],
  [35, -660], [-5, -730], [-20, -810], [0, -900], [0, -1020], [0, -1140],
];
const JARAK_SAMPEL = 2;

export interface Sampel {
  x: number;
  z: number;
  /** Arah hilir, panjangnya 1. */
  tx: number;
  tz: number;
  /** Dari tengah sungai ke tepi. */
  lebar: number;
}

const lembut = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function lengkung(p: readonly number[], t: number) {
  const [a, b, c, d] = p as [number, number, number, number];
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
}

function buatSampel(): Sampel[] {
  const halus: [number, number][] = [];
  for (let i = 0; i < TITIK.length - 1; i++) {
    const p = [TITIK[Math.max(0, i - 1)]!, TITIK[i]!, TITIK[i + 1]!, TITIK[Math.min(TITIK.length - 1, i + 2)]!];
    for (let k = 0; k < 60; k++) halus.push([lengkung(p.map((q) => q[0]), k / 60), lengkung(p.map((q) => q[1]), k / 60)]);
  }
  const rata: [number, number][] = [halus[0]!];
  let sisa = JARAK_SAMPEL;
  for (let i = 1; i < halus.length; i++) {
    let [x, z] = halus[i - 1]!;
    const [xb, zb] = halus[i]!;
    let d = Math.hypot(xb - x, zb - z);
    while (d >= sisa) {
      x += ((xb - x) * sisa) / d;
      z += ((zb - z) * sisa) / d;
      d -= sisa;
      sisa = JARAK_SAMPEL;
      rata.push([x, z]);
    }
    sisa -= d;
  }
  return rata.map(([x, z], i) => {
    const [ax, az] = rata[Math.max(0, i - 1)]!;
    const [bx, bz] = rata[Math.min(rata.length - 1, i + 1)]!;
    const n = Math.hypot(bx - ax, bz - az);
    const s = i * JARAK_SAMPEL;
    // Melebar di garis mulai, sedikit bernapas di tengah, lalu membuka ke laut setelah finis.
    const lebar = 14 + 5 * (1 - lembut(30, 110, s)) + 2.5 * Math.sin(s / 47) + 75 * lembut(1090, 1230, s);
    return { x, z, tx: (bx - ax) / n, tz: (bz - az) / n, lebar };
  });
}

export const SAMPEL: readonly Sampel[] = buatSampel();
export const MULAI = 24;
export const FINIS = 1070;

const batas = (i: number) => Math.min(SAMPEL.length - 1, Math.max(0, i));

/** Titik di tengah sungai, `s` meter dari hulu. */
export function di(s: number): Sampel {
  const k = s / JARAK_SAMPEL;
  const a = SAMPEL[batas(Math.floor(k))]!;
  const b = SAMPEL[batas(Math.floor(k) + 1)]!;
  const t = Math.min(1, Math.max(0, k - Math.floor(k)));
  const campur = (p: number, q: number) => p + (q - p) * t;
  return { x: campur(a.x, b.x), z: campur(a.z, b.z), tx: campur(a.tx, b.tx), tz: campur(a.tz, b.tz), lebar: campur(a.lebar, b.lebar) };
}

/** Letak sebuah titik terhadap sungai. `s` lama membatasi pencarian supaya tidak melompat ke kelokan sebelah. */
export function cari(x: number, z: number, sLama?: number): { s: number; samping: number; sampel: Sampel } {
  const tengah = sLama === undefined ? 0 : Math.round(sLama / JARAK_SAMPEL);
  const [dari, sampai] = sLama === undefined ? [0, SAMPEL.length - 1] : [batas(tengah - 12), batas(tengah + 12)];
  let terbaik = dari;
  let jarak = Infinity;
  for (let i = dari; i <= sampai; i++) {
    const p = SAMPEL[i]!;
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < jarak) [terbaik, jarak] = [i, d];
  }
  const p = SAMPEL[terbaik]!;
  const [dx, dz] = [x - p.x, z - p.z];
  // Kanan dari arah hilir: (-tz, tx).
  return { s: terbaik * JARAK_SAMPEL + dx * p.tx + dz * p.tz, samping: dx * -p.tz + dz * p.tx, sampel: p };
}

/** Letak menyamping ditulis sebagai pecahan: -1 tepi kiri, 1 tepi kanan. */
export function letak(s: number, pecahan: number) {
  const p = di(s);
  const samping = pecahan * (p.lebar - 3);
  return { x: p.x - p.tz * samping, z: p.z + p.tx * samping, samping };
}

const benda = (s: number, pecahan: number, r: number) => ({ s, r, ...letak(s, pecahan) });
export const BATU = ([
  [190, -0.35, 2.2], [238, 0.45, 2], [335, 0.12, 2.4], [372, -0.55, 1.9], [470, 0.5, 2.3], [520, -0.2, 2], [612, 0.05, 2.4],
  [650, 0.6, 2], [745, -0.5, 2.3], [792, 0.25, 2.1], [880, -0.1, 2.3], [925, 0.5, 2], [1000, -0.4, 2.2],
] as const).map(([s, p, r]) => benda(s, p, r));

/** Batang kayu hanyut bolak-balik menyeberangi sungai. */
export const BATANG = [{ s: 305, fase: 0 }, { s: 585, fase: 2 }, { s: 850, fase: 4 }, { s: 1030, fase: 1 }] as const;
export const JARI_BATANG = 1.8;
export const letakBatang = (b: (typeof BATANG)[number], waktu: number) => letak(b.s, 0.6 * Math.sin(waktu * 0.45 + b.fase));

/** Arus cepat: lewat di atasnya menambah laju. */
export const ARUS = ([[150, 0.45], [395, 0.4], [545, 0.5], [680, -0.45], [815, 0.55], [905, -0.5]] as const).map(([s, pecahan]) => ({ s, pecahan, panjang: 26, lebar: 3.2 }));

export const PETI = [118, 270, 430, 560, 705, 830, 965].flatMap((s) => [-0.6, 0, 0.6].map((p) => benda(s, p, 2.8)));
