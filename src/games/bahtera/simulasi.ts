import type { Item } from './item';
import { ARUS, BATANG, BATU, cari, di, FINIS, JARI_BATANG, letakBatang, MULAI, PETI } from './lintasan';

/** Gerak bahtera, rintangan, dan item. Murni: tidak tahu soal layar, pemain, atau jaringan. */

export interface Bahtera {
  x: number;
  z: number;
  /** Haluan dalam radian: 0 ke -z, positif ke kanan. */
  arah: number;
  vx: number;
  vz: number;
  /** Sudah sejauh apa di sepanjang sungai. */
  s: number;
  /** Setir yang sudah dihaluskan, -1 sampai 1. */
  setir: number;
  /** Tenaga yang sudah dihaluskan, 0 sampai 1. */
  tenaga: number;
  item: Item | null;
  /** Sisa detik tiap keadaan. */
  angin: number;
  goyah: number;
  pelindung: number;
  /** Detik sejak mulai, null kalau belum finis. */
  finis: number | null;
}

export interface Ombak {
  dari: number;
  s: number;
  sampai: number;
  kena: number[];
}

export interface Arena {
  bahtera: Bahtera[];
  /** Detik saat tiap peti muncul lagi. */
  peti: number[];
  ombak: Ombak[];
}

export interface Kemudi {
  /** null: nakhodanya tidak memberi kabar, bahtera mengikuti arus. */
  setir: number | null;
  tenaga: number;
  /** Tombol item baru saja ditekan. */
  pakai?: boolean;
}

export const LAJU_DASAR = 8;
export const LAJU_TENAGA = 8.5;
const LAJU_ANGIN = 8;
const LAJU_ARUS = 5;
export const LAMA_ANGIN = 2.5;
export const LAMA_GOYAH = 1.6;
export const LAMA_PELINDUNG = 12;
const LAJU_OMBAK = 30;
const JANGKAUAN_OMBAK = 110;
const PETI_KEMBALI = 4;
/** Nakhoda sendirian tidak punya pengetuk, jadi diberi tenaga sedang. */
export const TENAGA_SENDIRI = 0.55;
const BELOK = 1;
/** Sedikit bantuan mengikuti sungai, supaya pemain baru tidak terus menempel di tepi. */
const BANTUAN = 0.55;
const SIMPANG_MAKS = 1.15;
const BADAN = 1.9;
const JARI = 2.6;

const lunak = (laju: number, dt: number) => 1 - Math.exp(-laju * dt);
const jepit = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
export const selisihSudut = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const sudutHilir = (p: { tx: number; tz: number }) => Math.atan2(p.tx, -p.tz);

export function siapkan(jumlah: number): Bahtera[] {
  return Array.from({ length: jumlah }, (_, i) => {
    const p = di(MULAI);
    const geser = (i - (jumlah - 1) / 2) * 8.5;
    return {
      x: p.x - p.tz * geser, z: p.z + p.tx * geser, arah: sudutHilir(p), vx: 0, vz: 0, s: MULAI, setir: 0, tenaga: 0,
      item: null, angin: 0, goyah: 0, pelindung: 0, finis: null,
    };
  });
}

export const bukaArena = (bahtera: Bahtera[]): Arena => ({ bahtera, peti: PETI.map(() => 0), ombak: [] });

export type Peristiwa =
  | { tim: number; jenis: 'tepi' | 'bahtera' | 'batu'; keras: number }
  | { tim: number; jenis: 'peti'; item: Item }
  | { tim: number; jenis: 'pakai'; item: Item }
  | { tim: number; jenis: 'terhempas' | 'tangkis' };

/** Yang tertinggal lebih sering mendapat angin, yang memimpin lebih sering mendapat pelindung. */
export function undi(posisi: number, jumlah: number, acak: number): Item {
  const belakang = jumlah > 1 ? (posisi - 1) / (jumlah - 1) : 0.5;
  const angin = 0.25 + 0.3 * belakang;
  const ombak = 0.1 + 0.28 * belakang;
  return acak < angin ? 'angin' : acak < angin + ombak ? 'ombak' : 'pelindung';
}

/** Tanpa nakhoda: ke tengah sungai, sambil menghindari batu di depan. */
function pandu(b: Bahtera, samping: number, hilir: number) {
  let sasaran = 0;
  for (const r of BATU) if (r.s > b.s && r.s < b.s + 34 && Math.abs(r.samping) < 6) sasaran = r.samping > 0 ? r.samping - 7 : r.samping + 7;
  return jepit(selisihSudut(hilir - jepit((samping - sasaran) / 12, -0.5, 0.5), b.arah) * 1.6, -0.8, 0.8);
}

/** Maju satu langkah kecil. Mengubah isi `arena`, dan mengembalikan yang baru terjadi. */
export function langkah(arena: Arena, kemudi: readonly Kemudi[], waktu: number, dt: number, acak: () => number = Math.random): Peristiwa[] {
  const { bahtera: semua } = arena;
  const peristiwa: Peristiwa[] = [];

  semua.forEach((b, i) => {
    const selesai = b.finis !== null;
    const { setir, tenaga, pakai } = kemudi[i] ?? { setir: null, tenaga: 0 };
    if (pakai && b.item && !selesai) {
      if (b.item === 'angin') b.angin = LAMA_ANGIN;
      else if (b.item === 'pelindung') b.pelindung = LAMA_PELINDUNG;
      else arena.ombak.push({ dari: i, s: b.s + 3, sampai: b.s + JANGKAUAN_OMBAK, kena: [i] });
      peristiwa.push({ tim: i, jenis: 'pakai', item: b.item });
      b.item = null;
    }
    for (const k of ['angin', 'goyah', 'pelindung'] as const) b[k] = Math.max(0, b[k] - dt);

    const letak = cari(b.x, b.z, b.s);
    const hilir = sudutHilir(di(b.s + 14));
    b.setir += ((setir === null || selesai ? pandu(b, letak.samping, hilir) : jepit(setir, -1, 1)) - b.setir) * lunak(7, dt);
    b.tenaga += ((selesai ? 0 : jepit(tenaga, 0, 1)) - b.tenaga) * lunak(2.2, dt);

    b.arah += (b.setir * BELOK + jepit(selisihSudut(hilir, b.arah), -1, 1) * BANTUAN) * dt;
    b.arah = hilir + jepit(selisihSudut(b.arah, hilir), -SIMPANG_MAKS, SIMPANG_MAKS);
    const deras = ARUS.some((a) => letak.s > a.s && letak.s < a.s + a.panjang && Math.abs(letak.samping - a.pecahan * (letak.sampel.lebar - 3)) < a.lebar);
    const dorong = (b.angin > 0 ? LAJU_ANGIN : 0) + (deras ? LAJU_ARUS : 0);
    const laju = selesai ? 4 : (LAJU_DASAR + LAJU_TENAGA * b.tenaga + dorong) * (b.goyah > 0 ? 0.35 : 1);
    // Badannya sedikit meluncur ke luar saat berbelok.
    const k = lunak(selesai ? 0.6 : dorong > 0 ? 3 : 1.9, dt);
    b.vx += (Math.sin(b.arah) * laju - b.vx) * k;
    b.vz += (-Math.cos(b.arah) * laju - b.vz) * k;
    b.x += b.vx * dt;
    b.z += b.vz * dt;
  });

  for (let i = 0; i < semua.length; i++) {
    for (let j = i + 1; j < semua.length; j++) {
      const [a, b] = [semua[i]!, semua[j]!];
      const [dx, dz] = [b.x - a.x, b.z - a.z];
      const d = Math.hypot(dx, dz) || 0.001;
      if (d >= JARI * 2) continue;
      const [nx, nz] = [dx / d, dz / d];
      const dorong = (JARI * 2 - d) / 2;
      a.x -= nx * dorong; a.z -= nz * dorong;
      b.x += nx * dorong; b.z += nz * dorong;
      const dekat = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      if (dekat <= 0) continue;
      const pantul = dekat * 0.8;
      a.vx -= nx * pantul; a.vz -= nz * pantul;
      b.vx += nx * pantul; b.vz += nz * pantul;
      peristiwa.push({ tim: i, jenis: 'bahtera', keras: dekat }, { tim: j, jenis: 'bahtera', keras: dekat });
    }
  }

  const keras = [...BATU, ...BATANG.map((g) => ({ s: g.s, r: JARI_BATANG, ...letakBatang(g, waktu) }))];
  semua.forEach((b, i) => {
    for (const r of keras) {
      if (Math.abs(r.s - b.s) > 12) continue;
      const [dx, dz] = [b.x - r.x, b.z - r.z];
      const d = Math.hypot(dx, dz) || 0.001;
      if (d >= r.r + BADAN) continue;
      const [nx, nz] = [dx / d, dz / d];
      b.x = r.x + nx * (r.r + BADAN);
      b.z = r.z + nz * (r.r + BADAN);
      const masuk = -(b.vx * nx + b.vz * nz);
      if (masuk <= 0) continue;
      b.vx += nx * masuk * 1.35; b.vz += nz * masuk * 1.35;
      if (masuk < 1.5) continue;
      if (b.pelindung > 0) {
        b.pelindung = 0;
        peristiwa.push({ tim: i, jenis: 'tangkis' });
      } else {
        b.vx *= 0.55; b.vz *= 0.55;
        peristiwa.push({ tim: i, jenis: 'batu', keras: masuk });
      }
    }

    const { s, samping, sampel } = cari(b.x, b.z, b.s);
    const lewat = Math.abs(samping) - (sampel.lebar - BADAN);
    if (lewat > 0) {
      const sisi = Math.sign(samping);
      const [nx, nz] = [-sampel.tz * sisi, sampel.tx * sisi];
      b.x -= nx * lewat; b.z -= nz * lewat;
      const keluar = b.vx * nx + b.vz * nz;
      if (keluar > 0) {
        b.vx -= nx * keluar * 1.25; b.vz -= nz * keluar * 1.25;
        peristiwa.push({ tim: i, jenis: 'tepi', keras: keluar });
      }
      // Menggesek tepi memperlambat, tidak menghentikan.
      const rem = Math.exp(-0.9 * dt);
      b.vx *= rem; b.vz *= rem;
      // Haluannya ikut terdorong sejajar tepi, supaya tidak macet menghadap tembok.
      b.arah += selisihSudut(sudutHilir(sampel), b.arah) * lunak(2.5, dt);
    }
    b.s = Math.max(0, s);
    if (b.finis === null && b.s >= FINIS) {
      b.finis = waktu;
      b.item = null;
    }

    if (b.item || b.finis !== null) return;
    const k = PETI.findIndex((p, n) => arena.peti[n]! <= waktu && Math.abs(p.s - b.s) < 6 && Math.hypot(p.x - b.x, p.z - b.z) < p.r);
    if (k < 0) return;
    arena.peti[k] = waktu + PETI_KEMBALI;
    b.item = undi(urutkan(semua).indexOf(i) + 1, semua.length, acak());
    peristiwa.push({ tim: i, jenis: 'peti', item: b.item });
  });

  for (const o of arena.ombak) {
    o.s += LAJU_OMBAK * dt;
    semua.forEach((b, i) => {
      if (o.kena.includes(i) || b.finis !== null || b.s > o.s || b.s < o.s - 8) return;
      o.kena.push(i);
      if (b.pelindung > 0) {
        b.pelindung = 0;
        peristiwa.push({ tim: i, jenis: 'tangkis' });
      } else {
        b.goyah = LAMA_GOYAH;
        peristiwa.push({ tim: i, jenis: 'terhempas' });
      }
    });
  }
  arena.ombak = arena.ombak.filter((o) => o.s < o.sampai);
  return peristiwa;
}

/** Nomor tim dari yang terdepan. */
export const urutkan = (semua: readonly Pick<Bahtera, 's' | 'finis'>[]) =>
  semua.map((_, i) => i).sort((a, b) => {
    const [p, q] = [semua[a]!, semua[b]!];
    if (p.finis !== null || q.finis !== null) return (p.finis ?? Infinity) - (q.finis ?? Infinity) || q.s - p.s;
    return q.s - p.s;
  });
