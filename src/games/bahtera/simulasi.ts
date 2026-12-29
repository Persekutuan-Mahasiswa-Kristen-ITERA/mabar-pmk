import { ITEM, PELUANG, type Item } from './item';
import { SIFAT, type Kapal } from './kapal';
import { ARUS, BATANG, BATU, beda, cari, di, FINIS, JARI_BATANG, letakBatang, MULAI, CAHAYA, PUSARAN } from './lintasan';

/** Gerak bahtera, rintangan, dan item. Murni: tidak tahu soal layar, pemain, atau jaringan. */

export interface Bahtera {
  kapal: Kapal;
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
  /** Terdorong arus cepat. */
  deras: number;
  goyah: number;
  pelindung: number;
  /** Pandangannya tertutup kabut. */
  kabut: number;
  /** Ditarik ikan besar: menyetir sendiri dan kebal. */
  ikan: number;
  /** Sedang menarik tim `kailKe` dengan kail. */
  kail: number;
  kailKe: number;
  /** Detik sejak mulai, null kalau belum finis. */
  finis: number | null;
}

export interface Ombak {
  dari: number;
  s: number;
  sampai: number;
  kena: number[];
}

/** Jala yang mengapung di sungai sampai ada yang menabraknya. */
export interface Jala {
  dari: number;
  s: number;
  x: number;
  z: number;
}

export interface Arena {
  bahtera: Bahtera[];
  /** Detik saat tiap bintang muncul lagi. */
  cahaya: number[];
  ombak: Ombak[];
  jala: Jala[];
}

export interface Kemudi {
  /** null: nakhodanya tidak memberi kabar, bahtera mengikuti arus. */
  setir: number | null;
  tenaga: number;
  /** Tombol item baru saja ditekan. */
  pakai?: boolean;
}

export const LAJU_DASAR = 9.5;
export const LAJU_TENAGA = 10.5;
const LAJU_ANGIN = 8;
const LAJU_IKAN = 11;
const LAJU_KAIL = 6;
const LAJU_ARUS = 13;
/** Dorongan arus masih terasa sebentar setelah keluar dari pitanya. */
export const LAMA_DERAS = 1.2;
export const LAMA_ANGIN = 2.5;
export const LAMA_GOYAH = 1.6;
export const LAMA_PELINDUNG = 12;
export const LAMA_KABUT = 5;
export const LAMA_IKAN = 4;
export const LAMA_KAIL = 2.2;
const JANGKAUAN_KAIL = 130;
const JARI_JALA = 2.6;
const JALA_MAKS = 10;
const LAJU_OMBAK = 30;
const JANGKAUAN_OMBAK = 110;
const CAHAYA_KEMBALI = 4;
/** Nakhoda sendirian tidak punya pengetuk, jadi diberi tenaga sedang. */
export const TENAGA_SENDIRI = 0.55;
const BELOK = 1.35;
/** Sedikit bantuan mengikuti sungai, supaya pemain baru tidak terus menempel di tepi. */
const BANTUAN = 0.5;
/** Tambahannya saat setir dilepas: bahtera lurus sendiri mengikuti sungai. */
const BANTUAN_LEPAS = 0.9;
const SIMPANG_MAKS = 1.05;
/** Skala gambar kapal terhadap modelnya; ukuran tabrakannya mengikuti. */
export const SKALA = 0.72;
const BADAN = 1.9 * SKALA;
const JARI = 2.6 * SKALA;

const lunak = (laju: number, dt: number) => 1 - Math.exp(-laju * dt);
const jepit = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
export const selisihSudut = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const sudutHilir = (p: { tx: number; tz: number }) => Math.atan2(p.tx, -p.tz);

export function siapkan(jumlah: number, kapal: readonly Kapal[] = []): Bahtera[] {
  return Array.from({ length: jumlah }, (_, i) => {
    const p = di(MULAI);
    const geser = (i - (jumlah - 1) / 2) * 9;
    return {
      kapal: kapal[i] ?? 'bahtera',
      x: p.x - p.tz * geser, z: p.z + p.tx * geser, arah: sudutHilir(p), vx: 0, vz: 0, s: MULAI, setir: 0, tenaga: 0,
      item: null, angin: 0, deras: 0, goyah: 0, pelindung: 0, kabut: 0, ikan: 0, kail: 0, kailKe: 0, finis: null,
    };
  });
}

export const bukaArena = (bahtera: Bahtera[]): Arena => ({ bahtera, cahaya: CAHAYA.map(() => 0), ombak: [], jala: [] });

export type Peristiwa =
  | { tim: number; jenis: 'tepi' | 'bahtera' | 'batu'; keras: number }
  | { tim: number; jenis: 'cahaya'; item: Item }
  | { tim: number; jenis: 'pakai'; item: Item }
  | { tim: number; jenis: 'terhempas' | 'tangkis' | 'terjala' | 'terkabut' | 'arus' };

/** Yang tertinggal lebih sering mendapat item pengejar, yang memimpin item bertahan. */
export function undi(posisi: number, jumlah: number, acak: number): Item {
  const belakang = jumlah > 1 ? (posisi - 1) / (jumlah - 1) : 0.5;
  const bobot = ITEM.map((i) => PELUANG[i][0] + (PELUANG[i][1] - PELUANG[i][0]) * belakang);
  let sisa = acak * bobot.reduce((a, b) => a + b, 0);
  return ITEM.find((_, i) => (sisa -= bobot[i]!) < 0) ?? 'pelindung';
}

/** Tanpa nakhoda: ke tengah sungai, sambil menghindari batu di depan. */
function pandu(b: Bahtera, samping: number, hilir: number) {
  let sasaran = 0;
  let dekat = 30;
  for (const r of BATU) {
    const d = beda(r.s, b.s);
    if (d < 0 || d > dekat || Math.abs(r.samping - samping) > 5.5) continue;
    dekat = d;
    sasaran = samping < r.samping === r.samping > -8 || r.samping > 8 ? r.samping - 6 : r.samping + 6;
  }
  return jepit(selisihSudut(hilir - jepit((samping - sasaran) / 12, -0.5, 0.5), b.arah) * 1.6, -0.8, 0.8);
}

/** Maju satu langkah kecil. Mengubah isi `arena`, dan mengembalikan yang baru terjadi. */
export function langkah(arena: Arena, kemudi: readonly Kemudi[], waktu: number, dt: number, acak: () => number = Math.random): Peristiwa[] {
  const { bahtera: semua } = arena;
  const peristiwa: Peristiwa[] = [];

  /** Pelindung habis menahan satu serangan; di atas ikan besar tidak ada yang mempan. */
  const kebal = (t: number) => {
    const b = semua[t]!;
    if (b.ikan > 0) return true;
    if (b.pelindung <= 0) return false;
    b.pelindung = 0;
    peristiwa.push({ tim: t, jenis: 'tangkis' });
    return true;
  };

  semua.forEach((b, i) => {
    const selesai = b.finis !== null;
    const { setir, tenaga, pakai } = kemudi[i] ?? { setir: null, tenaga: 0 };
    if (pakai && b.item && !selesai) {
      if (b.item === 'angin') b.angin = LAMA_ANGIN;
      else if (b.item === 'pelindung') b.pelindung = LAMA_PELINDUNG;
      else if (b.item === 'ombak') arena.ombak.push({ dari: i, s: b.s + 3, sampai: b.s + JANGKAUAN_OMBAK, kena: [i] });
      else if (b.item === 'ikan') { b.ikan = LAMA_IKAN; b.goyah = 0; }
      else if (b.item === 'jala') {
        const [x, z] = [b.x - Math.sin(b.arah) * 7, b.z + Math.cos(b.arah) * 7];
        arena.jala = [...arena.jala, { dari: i, s: b.s - 7, x, z }].slice(-JALA_MAKS);
      } else if (b.item === 'kabut') {
        semua.forEach((lain, t) => {
          if (t === i || lain.finis !== null || kebal(t)) return;
          lain.kabut = LAMA_KABUT;
          peristiwa.push({ tim: t, jenis: 'terkabut' });
        });
      } else {
        const depan = semua.map((lain, t) => ({ t, d: lain.s - b.s, lain })).filter((x) => x.d > 0 && x.d < JANGKAUAN_KAIL && x.lain.finis === null).sort((p, q) => p.d - q.d)[0];
        // Tidak ada yang bisa dikait, atau kailnya ditangkis: tetap dapat dorongan pendek.
        if (depan && !kebal(depan.t)) { b.kail = LAMA_KAIL; b.kailKe = depan.t; } else b.angin = 1.2;
      }
      peristiwa.push({ tim: i, jenis: 'pakai', item: b.item });
      b.item = null;
    }
    for (const k of ['angin', 'deras', 'goyah', 'pelindung', 'kabut', 'ikan', 'kail'] as const) b[k] = Math.max(0, b[k] - dt);

    const letak = cari(b.x, b.z, b.s);
    const hilir = sudutHilir(di(b.s + 14));
    const sifat = SIFAT[b.kapal];
    const sendiri = setir === null || selesai || b.ikan > 0;
    b.setir += ((sendiri ? pandu(b, letak.samping, hilir) : jepit(setir, -1, 1)) - b.setir) * lunak(9, dt);
    b.tenaga += ((selesai ? 0 : jepit(tenaga, 0, 1)) - b.tenaga) * lunak(2.2, dt);

    const bantuan = BANTUAN + BANTUAN_LEPAS * (1 - Math.min(1, Math.abs(b.setir) * 2));
    b.arah += (b.setir * BELOK * sifat.belok + jepit(selisihSudut(hilir, b.arah), -1, 1) * bantuan) * dt;
    b.arah = hilir + jepit(selisihSudut(b.arah, hilir), -SIMPANG_MAKS, SIMPANG_MAKS);
    const diArus = ARUS.some((a) => beda(letak.s, a.s) > 0 && beda(letak.s, a.s) < a.panjang && Math.abs(letak.samping - a.pecahan * (letak.sampel.lebar - 3)) < a.lebar);
    if (diArus && !selesai) {
      if (b.deras <= 0) peristiwa.push({ tim: i, jenis: 'arus' });
      b.deras = LAMA_DERAS;
    }
    const dorong = (b.angin > 0 ? LAJU_ANGIN : 0) + (b.deras > 0 ? LAJU_ARUS : 0) + (b.ikan > 0 ? LAJU_IKAN : 0) + (b.kail > 0 ? LAJU_KAIL : 0);
    const ditarik = semua.some((lain) => lain.kail > 0 && lain.kailKe === i);
    const pusaran = b.ikan > 0 ? undefined : PUSARAN.find((p) => Math.abs(beda(p.s, b.s)) < 8 && Math.hypot(p.x - b.x, p.z - b.z) < p.r);
    const laju = selesai ? 4 : ((LAJU_DASAR + LAJU_TENAGA * b.tenaga) * sifat.laju + dorong) * (b.goyah > 0 ? 0.35 : 1) * (ditarik ? 0.55 : 1) * (pusaran ? 0.6 : 1);
    // Badannya sedikit meluncur ke luar saat berbelok.
    const k = lunak(selesai ? 0.6 : b.deras > 0 ? 5 : dorong > 0 ? 3.6 : 3, dt);
    b.vx += (Math.sin(b.arah) * laju - b.vx) * k;
    b.vz += (-Math.cos(b.arah) * laju - b.vz) * k;
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    if (pusaran) {
      b.x += (pusaran.x - b.x) * 0.7 * dt;
      b.z += (pusaran.z - b.z) * 0.7 * dt;
    }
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
      if (Math.abs(beda(r.s, b.s)) > 12) continue;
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
      if (!kebal(i)) {
        const { tahan } = SIFAT[b.kapal];
        b.vx *= tahan; b.vz *= tahan;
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

    if (b.finis !== null) return;
    const j = arena.jala.findIndex((p) => Math.abs(beda(p.s, b.s)) < 8 && Math.hypot(p.x - b.x, p.z - b.z) < JARI_JALA);
    if (j >= 0) {
      arena.jala.splice(j, 1);
      if (!kebal(i)) {
        b.goyah = LAMA_GOYAH;
        peristiwa.push({ tim: i, jenis: 'terjala' });
      }
    }

    if (b.item) return;
    const k = CAHAYA.findIndex((p, n) => arena.cahaya[n]! <= waktu && Math.abs(beda(p.s, b.s)) < 6 && Math.hypot(p.x - b.x, p.z - b.z) < p.r);
    if (k < 0) return;
    arena.cahaya[k] = waktu + CAHAYA_KEMBALI;
    b.item = undi(urutkan(semua).indexOf(i) + 1, semua.length, acak());
    peristiwa.push({ tim: i, jenis: 'cahaya', item: b.item });
  });

  for (const o of arena.ombak) {
    o.s += LAJU_OMBAK * dt;
    semua.forEach((b, i) => {
      if (o.kena.includes(i) || b.finis !== null || beda(o.s, b.s) < 0 || beda(o.s, b.s) > 8) return;
      o.kena.push(i);
      if (!kebal(i)) {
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
