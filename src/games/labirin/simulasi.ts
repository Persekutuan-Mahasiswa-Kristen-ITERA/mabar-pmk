import type { Arah } from '../../core/gerak';
import { acakBenih } from '../gerak/acak';

export const UKURAN = 9;
export const JARI = 0.27;
/** Petak per detik kalau semua anggota menarik ke arah yang sama. */
export const LAJU = 3.4;

/** Garis dinding dalam satuan petak. */
export type Dinding = readonly [x1: number, y1: number, x2: number, y2: number];

export interface Labirin {
  dinding: Dinding[];
  /** Langkah terpendek dari tiap petak ke tujuan. */
  jauh: number[];
}

const nomor = (x: number, y: number) => y * UKURAN + x;
const ARAH = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

/** Labirin tanpa jalan buntu tertutup: setiap petak pasti tersambung ke tujuan. */
export function buatLabirin(benih: number): Labirin {
  const acak = acakBenih(benih);
  const buka = new Set<string>();
  const kunci = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const pernah = new Set([0]);
  const jejak: [number, number][] = [[0, 0]];
  while (jejak.length) {
    const [x, y] = jejak.at(-1)!;
    const calon = ARAH.map(([dx, dy]) => [x + dx, y + dy] as [number, number])
      .filter(([a, b]) => a >= 0 && b >= 0 && a < UKURAN && b < UKURAN && !pernah.has(nomor(a, b)));
    const lanjut = calon[Math.floor(acak() * calon.length)];
    if (!lanjut) {
      jejak.pop();
      continue;
    }
    pernah.add(nomor(...lanjut));
    buka.add(kunci(nomor(x, y), nomor(...lanjut)));
    jejak.push(lanjut);
  }
  // Beberapa dinding dibuka lagi supaya ada jalan pilihan.
  for (let i = 0; i < 8; i++) {
    const x = Math.floor(acak() * (UKURAN - 1));
    const y = Math.floor(acak() * (UKURAN - 1));
    buka.add(acak() < 0.5 ? kunci(nomor(x, y), nomor(x + 1, y)) : kunci(nomor(x, y), nomor(x, y + 1)));
  }

  const dinding: Dinding[] = [[0, 0, UKURAN, 0], [0, UKURAN, UKURAN, UKURAN], [0, 0, 0, UKURAN], [UKURAN, 0, UKURAN, UKURAN]];
  for (let y = 0; y < UKURAN; y++) {
    for (let x = 0; x < UKURAN; x++) {
      if (x + 1 < UKURAN && !buka.has(kunci(nomor(x, y), nomor(x + 1, y)))) dinding.push([x + 1, y, x + 1, y + 1]);
      if (y + 1 < UKURAN && !buka.has(kunci(nomor(x, y), nomor(x, y + 1)))) dinding.push([x, y + 1, x + 1, y + 1]);
    }
  }

  const jauh = Array<number>(UKURAN * UKURAN).fill(Infinity);
  const antre = [nomor(UKURAN - 1, UKURAN - 1)];
  jauh[antre[0]!] = 0;
  for (const kini of antre) {
    const [x, y] = [kini % UKURAN, Math.floor(kini / UKURAN)];
    for (const [dx, dy] of ARAH) {
      const [a, b] = [x + dx, y + dy];
      if (a < 0 || b < 0 || a >= UKURAN || b >= UKURAN) continue;
      const n = nomor(a, b);
      if (jauh[n] !== Infinity || !buka.has(kunci(kini, n))) continue;
      jauh[n] = jauh[kini]! + 1;
      antre.push(n);
    }
  }
  return { dinding, jauh };
}

export const petak = (x: number, y: number) => {
  const di = (n: number) => Math.min(UKURAN - 1, Math.max(0, Math.floor(n)));
  return nomor(di(x), di(y));
};

export const sampaiTujuan = ([x, y]: readonly [number, number]) => Math.hypot(x - (UKURAN - 0.5), y - (UKURAN - 0.5)) < 0.45;

/** Rata-rata tarikan semua anggota yang tersambung: arah yang berlawanan saling meniadakan. */
export function arahTim(anggota: readonly string[], arah: (id: string) => Arah | null): Arah {
  // Tidak `map(arah)`: nomor urutnya akan terbaca sebagai batas basi milik `gerak`.
  const semua = anggota.map((id) => arah(id)).filter((a) => a !== null);
  const n = Math.max(1, semua.length);
  return { x: semua.reduce((s, a) => s + a.x, 0) / n, y: semua.reduce((s, a) => s + a.y, 0) / n };
}

/** Dorong keluar titik berjari-jari `jari` yang menyentuh dinding. */
export function tahanDinding(x: number, y: number, jari: number, { dinding }: Labirin): [number, number] {
  // Dua putaran, supaya bola yang menyentuh dua dinding di sudut tetap di dalam.
  for (let ulang = 0; ulang < 2; ulang++) {
    for (const [x1, y1, x2, y2] of dinding) {
      const px = Math.min(x2, Math.max(x1, x));
      const py = Math.min(y2, Math.max(y1, y));
      const [dx, dy] = [x - px, y - py];
      const d = Math.hypot(dx, dy);
      if (d >= jari || d === 0) continue;
      x = px + (dx / d) * jari;
      y = py + (dy / d) * jari;
    }
  }
  return [x, y];
}

export const majuBola = ([x, y]: readonly [number, number], arah: Arah, dt: number, l: Labirin) =>
  tahanDinding(x + arah.x * LAJU * dt, y + arah.y * LAJU * dt, JARI, l);
