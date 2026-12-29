/** Susunan duduk mengelilingi api unggun, terbuka ke arah kamera. Murni, supaya bisa dites. */

export interface Kursi {
  x: number;
  y: number;
  z: number;
  /** Baris luar, lebih tinggi supaya tidak tertutup yang di depannya. */
  luar: boolean;
}
export interface Lingkaran {
  kursi: Kursi[];
  /** Jarak terjauh dari pusat ke samping dan ke belakang. */
  a: number;
  b: number;
}

export const SATU_LINGKAR = 13;
/** Setengah bukaan busur, dihitung dari titik terjauh dari kamera. */
const BUKA = 1.5;
/** Kamera melihat dari depan, jadi jarak ke belakang terlihat lebih pendek. */
const PENDEK = 0.45;
const terlihat = (p: { x: number; z: number }, q: { x: number; z: number }) => Math.hypot(p.x - q.x, (p.z - q.z) * PENDEK);
const NAIK = 0.75;
export const jarakDuduk = (n: number) => (n <= 8 ? 1.9 : n <= SATU_LINGKAR ? 1.6 : 1.4);

/** Titik berjarak sama di sepanjang busur elips. */
function busur(n: number, a: number, b: number): { x: number; z: number }[] {
  const LANGKAH = 240;
  const titik = Array.from({ length: LANGKAH + 1 }, (_, i) => {
    const t = -BUKA + (i / LANGKAH) * BUKA * 2;
    return { x: Math.sin(t) * a, z: -Math.cos(t) * b };
  });
  const panjang = [0];
  for (let i = 1; i <= LANGKAH; i++) panjang.push(panjang[i - 1]! + terlihat(titik[i]!, titik[i - 1]!));
  return Array.from({ length: n }, (_, k) => {
    const tuju = n === 1 ? panjang[LANGKAH]! / 2 : (k / (n - 1)) * panjang[LANGKAH]!;
    return titik[Math.max(0, panjang.findIndex((p) => p >= tuju - 1e-6))]!;
  });
}

function lebarUntuk(n: number, jarak: number, b: number, awal: number): number {
  for (let a = awal; ; a += 0.1) {
    if (n < 3) return a;
    const [p, q] = busur(n, a, b);
    if (terlihat(p!, q!) >= jarak) return a;
  }
}

export function susunLingkaran(n: number): Lingkaran {
  const jarak = jarakDuduk(n);
  const dalam = n <= SATU_LINGKAR ? n : Math.floor(n * 0.43);
  const b = n <= 5 ? 1.9 : n <= SATU_LINGKAR ? 2.4 : 2;
  const a = lebarUntuk(dalam, jarak, b, 3.1);
  const kursi: Kursi[] = busur(dalam, a, b).map((p) => ({ ...p, y: 0, luar: false }));
  if (n === dalam) return { kursi, a, b };
  const bLuar = b + 2.3;
  const aLuar = lebarUntuk(n - dalam, jarak, bLuar, a + 1.9);
  return { kursi: [...kursi, ...busur(n - dalam, aLuar, bLuar).map((p) => ({ ...p, y: NAIK, luar: true }))], a: aLuar, b: bLuar };
}
