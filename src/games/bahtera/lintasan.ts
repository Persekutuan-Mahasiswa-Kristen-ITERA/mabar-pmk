/** Sirkuit sungai yang tertutup: murni angka, dipakai simulasi, peta kecil, dan adegan 3D. Satuan meter.
 * `s` terus bertambah melewati satu putaran, jadi tim yang lebih jauh selalu punya `s` lebih besar. */

const TITIK: readonly (readonly [number, number])[] = [
  [0, 0], [0, -75], [12, -145], [70, -185], [130, -150], [158, -80], [222, -48], [238, 25], [185, 75], [115, 52], [55, 92], [8, 66],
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

const putar = (i: number, n: number) => ((i % n) + n) % n;

function buatSampel(): Sampel[] {
  const n = TITIK.length;
  const halus: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const p = [-1, 0, 1, 2].map((k) => TITIK[putar(i + k, n)]!);
    for (let k = 0; k < (i < n ? 60 : 1); k++) halus.push([lengkung(p.map((q) => q[0]), k / 60), lengkung(p.map((q) => q[1]), k / 60)]);
  }
  const jauh = [0];
  for (let i = 1; i < halus.length; i++) jauh.push(jauh[i - 1]! + Math.hypot(halus[i]![0] - halus[i - 1]![0], halus[i]![1] - halus[i - 1]![1]));
  // Dibagi rata supaya sampel terakhir bersambung tepat dengan yang pertama.
  const jumlah = Math.round(jauh.at(-1)! / JARAK_SAMPEL);
  let k = 0;
  const rata = Array.from({ length: jumlah }, (_, i): [number, number] => {
    const mau = (i * jauh.at(-1)!) / jumlah;
    while (jauh[k + 1]! < mau) k++;
    const t = (mau - jauh[k]!) / (jauh[k + 1]! - jauh[k]!);
    const [a, b] = [halus[k]!, halus[k + 1]!];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  });
  return rata.map(([x, z], i) => {
    const [ax, az] = rata[putar(i - 1, jumlah)]!;
    const [bx, bz] = rata[putar(i + 1, jumlah)]!;
    const panjang = Math.hypot(bx - ax, bz - az);
    // Lebih lebar di garis mulai, menyempit dan melebar tiga kali per putaran.
    const s = i * JARAK_SAMPEL;
    const lebar = 18 + 3 * (1 - lembut(40, 100, Math.min(s, jumlah * JARAK_SAMPEL - s))) + 2.5 * Math.sin((i / jumlah) * Math.PI * 6);
    return { x, z, tx: (bx - ax) / panjang, tz: (bz - az) / panjang, lebar };
  });
}

export const SAMPEL: readonly Sampel[] = buatSampel();
export const PANJANG = SAMPEL.length * JARAK_SAMPEL;
export const PUTARAN = 3;
export const MULAI = 24;
/** Garis mulai, sekaligus garis finis. */
export const GARIS = 34;
export const FINIS = GARIS + PUTARAN * PANJANG;
export const putaranKe = (s: number) => Math.min(PUTARAN, Math.max(1, Math.floor((s - GARIS) / PANJANG) + 1));
/** Selisih letak di sirkuit, positif kalau `a` ada di depan `b`. Putarannya tidak dihitung. */
export const beda = (a: number, b: number) => putar(a - b + PANJANG / 2, PANJANG) - PANJANG / 2;

const sampel = (i: number) => SAMPEL[putar(i, SAMPEL.length)]!;

/** Titik di tengah sungai, `s` meter dari awal. */
export function di(s: number): Sampel {
  const k = s / JARAK_SAMPEL;
  const [a, b] = [sampel(Math.floor(k)), sampel(Math.floor(k) + 1)];
  const t = k - Math.floor(k);
  const campur = (p: number, q: number) => p + (q - p) * t;
  return { x: campur(a.x, b.x), z: campur(a.z, b.z), tx: campur(a.tx, b.tx), tz: campur(a.tz, b.tz), lebar: campur(a.lebar, b.lebar) };
}

/** Letak sebuah titik terhadap sungai. `s` lama membatasi pencarian supaya tidak melompat ke kelokan sebelah. */
export function cari(x: number, z: number, sLama?: number): { s: number; samping: number; sampel: Sampel } {
  const tengah = sLama === undefined ? 0 : Math.round(sLama / JARAK_SAMPEL);
  const [dari, sampai] = sLama === undefined ? [0, SAMPEL.length - 1] : [tengah - 12, tengah + 12];
  let terbaik = dari;
  let jarak = Infinity;
  for (let i = dari; i <= sampai; i++) {
    const p = sampel(i);
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < jarak) [terbaik, jarak] = [i, d];
  }
  const p = sampel(terbaik);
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
  [95, -0.5, 2.2], [104, 0.4, 1.8], [168, 0.05, 2.4], [205, -0.6, 2], [214, 0.55, 2.2], [262, -0.1, 2], [318, 0.5, 2.4], [326, -0.45, 1.9],
  [372, 0.1, 2.3], [430, -0.55, 2.2], [441, 0.3, 1.9], [492, -0.05, 2.4], [548, 0.6, 2], [556, -0.4, 2.2], [612, 0.15, 2.1], [664, -0.6, 2.3],
  [672, 0.35, 1.9], [728, -0.1, 2.3], [790, 0.5, 2.1], [800, -0.45, 2],
] as const).map(([s, p, r]) => benda(s, p, r));

/** Batang kayu hanyut bolak-balik menyeberangi sungai. */
export const BATANG = [{ s: 140, fase: 0 }, { s: 290, fase: 2 }, { s: 405, fase: 4 }, { s: 520, fase: 1 }, { s: 700, fase: 3 }, { s: 812, fase: 5 }] as const;
export const JARI_BATANG = 1.8;
export const letakBatang = (b: (typeof BATANG)[number], waktu: number) => letak(b.s, 0.7 * Math.sin(waktu * 0.45 + b.fase));

/** Pusaran menarik bahtera ke tengahnya dan memperlambat. */
export const PUSARAN = ([[236, 0.35], [462, 0.45], [640, -0.4], [762, -0.35]] as const).map(([s, p]) => benda(s, p, 5));

/** Arus cepat: lewat di atasnya menambah laju. */
export const ARUS = ([[176, 0.62], [340, 0.5], [576, 0.6], [806, 0.6]] as const).map(([s, pecahan]) => ({ s, pecahan, panjang: 26, lebar: 3.4 }));

export const CAHAYA = [76, 190, 306, 416, 534, 654, 776].flatMap((s) => [-0.7, -0.25, 0.25, 0.7].map((p) => benda(s, p, 2.4)));
