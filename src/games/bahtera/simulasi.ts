import { cari, di, FINIS, MULAI } from './lintasan';

/** Gerak bahtera. Murni: tidak tahu soal layar, pemain, atau jaringan. */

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
  /** Detik sejak mulai, null kalau belum finis. */
  finis: number | null;
}

export interface Kemudi {
  /** null: nakhodanya tidak memberi kabar, bahtera mengikuti arus. */
  setir: number | null;
  tenaga: number;
}

export const LAJU_DASAR = 8;
export const LAJU_TENAGA = 8.5;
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
    return { x: p.x - p.tz * geser, z: p.z + p.tx * geser, arah: sudutHilir(p), vx: 0, vz: 0, s: MULAI, setir: 0, tenaga: 0, finis: null };
  });
}

export type Benturan = { tim: number; jenis: 'tepi' | 'bahtera'; keras: number };

/** Maju satu langkah kecil. Mengubah isi `semua`, dan mengembalikan benturan yang terjadi. */
export function langkah(semua: Bahtera[], kemudi: readonly Kemudi[], waktu: number, dt: number): Benturan[] {
  const benturan: Benturan[] = [];
  semua.forEach((b, i) => {
    const selesai = b.finis !== null;
    const { setir, tenaga } = kemudi[i] ?? { setir: null, tenaga: 0 };
    const depan = di(b.s + 14);
    const letak = cari(b.x, b.z, b.s);
    const hilir = sudutHilir(depan);
    // Tanpa nakhoda: kembali ke tengah sungai.
    const otomatis = jepit(selisihSudut(hilir - jepit(letak.samping / 12, -0.5, 0.5), b.arah) * 1.6, -0.8, 0.8);
    b.setir += ((setir === null || selesai ? otomatis : jepit(setir, -1, 1)) - b.setir) * lunak(7, dt);
    b.tenaga += ((selesai ? 0 : jepit(tenaga, 0, 1)) - b.tenaga) * lunak(2.2, dt);

    b.arah += (b.setir * BELOK + jepit(selisihSudut(hilir, b.arah), -1, 1) * BANTUAN) * dt;
    b.arah = hilir + jepit(selisihSudut(b.arah, hilir), -SIMPANG_MAKS, SIMPANG_MAKS);
    const laju = selesai ? 4 : LAJU_DASAR + LAJU_TENAGA * b.tenaga;
    // Badannya sedikit meluncur ke luar saat berbelok.
    const k = lunak(selesai ? 0.6 : 1.9, dt);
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
      benturan.push({ tim: i, jenis: 'bahtera', keras: dekat }, { tim: j, jenis: 'bahtera', keras: dekat });
    }
  }

  semua.forEach((b, i) => {
    const { s, samping, sampel } = cari(b.x, b.z, b.s);
    const lewat = Math.abs(samping) - (sampel.lebar - BADAN);
    if (lewat > 0) {
      const sisi = Math.sign(samping);
      const [nx, nz] = [-sampel.tz * sisi, sampel.tx * sisi];
      b.x -= nx * lewat; b.z -= nz * lewat;
      const keluar = b.vx * nx + b.vz * nz;
      if (keluar > 0) {
        b.vx -= nx * keluar * 1.25; b.vz -= nz * keluar * 1.25;
        benturan.push({ tim: i, jenis: 'tepi', keras: keluar });
      }
      // Menggesek tepi memperlambat, tidak menghentikan.
      const rem = Math.exp(-0.9 * dt);
      b.vx *= rem; b.vz *= rem;
      // Haluannya ikut terdorong sejajar tepi, supaya tidak macet menghadap tembok.
      b.arah += selisihSudut(sudutHilir(sampel), b.arah) * lunak(2.5, dt);
    }
    b.s = Math.max(0, s);
    if (b.finis === null && b.s >= FINIS) b.finis = waktu;
  });
  return benturan;
}

/** Nomor tim dari yang terdepan. */
export const urutkan = (semua: readonly Pick<Bahtera, 's' | 'finis'>[]) =>
  semua.map((_, i) => i).sort((a, b) => {
    const [p, q] = [semua[a]!, semua[b]!];
    if (p.finis !== null || q.finis !== null) return (p.finis ?? Infinity) - (q.finis ?? Infinity) || q.s - p.s;
    return q.s - p.s;
  });
