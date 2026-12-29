import type { Arah } from '../../core/gerak';

export const LEBAR = 1280;
export const TINGGI = 720;
export const LAJU = 340;
/** Manna baru bisa diambil setelah sampai di tanah. */
export const LAMA_JATUH = 900;
/** Sebelum dijatuhkan, manna dibawa burung dulu; tempat jatuhnya sudah ditandai. */
export const LAMA_BAWA = 1500;
const TEPI = 60;
/** Karakter yang lebih dekat dari ini saling menggeser pelan, supaya badannya tidak bertumpuk. */
const BADAN = 54;
const LAJU_GESER = 5;
const JANGKAUAN = 54;
const PELUANG_EMAS = 0.1;
export const POIN_MANNA = 50;
export const POIN_EMAS = 150;

export interface Manna {
  id: number;
  x: number;
  y: number;
  /** Sisa ms sebelum menyentuh tanah. Di atas `LAMA_JATUH` berarti masih dibawa burung. */
  jatuh: number;
  emas: boolean;
}

export interface PadangManna {
  orang: Map<string, { x: number; y: number }>;
  manna: Manna[];
  poin: Record<string, number>;
  berikut: number;
  nomor: number;
}

export const buatPadang = (poin: Readonly<Record<string, number>>): PadangManna => ({ orang: new Map(), manna: [], poin: { ...poin }, berikut: 0, nomor: 0 });

const antara = (nilai: number, bawah: number, atas: number) => Math.min(atas, Math.max(bawah, nilai));

/** Peserta baru muncul di tempat acak. */
export function samakanOrang(p: PadangManna, peserta: readonly string[], acak: () => number) {
  for (const id of peserta) {
    if (!p.orang.has(id)) p.orang.set(id, { x: TEPI + acak() * (LEBAR - 2 * TEPI), y: TEPI + 40 + acak() * (TINGGI - 2 * TEPI - 80) });
  }
  for (const id of [...p.orang.keys()]) if (!peserta.includes(id)) p.orang.delete(id);
}

/** Maju `dt` detik. Mengembalikan manna yang terambil. */
export function majuPadang(p: PadangManna, dt: number, arah: (id: string) => Arah | null, acak: () => number): { id: string; manna: Manna }[] {
  for (const [id, o] of p.orang) {
    const a = arah(id);
    if (!a) continue;
    o.x = antara(o.x + a.x * LAJU * dt, TEPI, LEBAR - TEPI);
    o.y = antara(o.y + a.y * LAJU * dt, TEPI, TINGGI - TEPI);
  }
  const semua = [...p.orang.values()];
  semua.forEach((a, i) => {
    for (const b of semua.slice(0, i)) {
      const [dx, dy] = [a.x - b.x, a.y - b.y];
      const jarak = Math.hypot(dx, dy);
      if (jarak >= BADAN) continue;
      const geser = ((BADAN - jarak) / 2) * Math.min(1, LAJU_GESER * dt);
      const [ux, uy] = jarak > 0.01 ? [dx / jarak, dy / jarak] : [1, 0];
      [a.x, a.y] = [antara(a.x + ux * geser, TEPI, LEBAR - TEPI), antara(a.y + uy * geser, TEPI, TINGGI - TEPI)];
      [b.x, b.y] = [antara(b.x - ux * geser, TEPI, LEBAR - TEPI), antara(b.y - uy * geser, TEPI, TINGGI - TEPI)];
    }
  });

  const n = p.orang.size;
  p.berikut -= dt;
  if (p.berikut <= 0) {
    p.berikut = 1 / (1 + n * 0.55);
    if (p.manna.length < 6 + n * 2) {
      p.manna.push({ id: p.nomor++, x: TEPI + acak() * (LEBAR - 2 * TEPI), y: TEPI + acak() * (TINGGI - 2 * TEPI), jatuh: LAMA_BAWA + LAMA_JATUH, emas: acak() < PELUANG_EMAS });
    }
  }

  const terambil: { id: string; manna: Manna }[] = [];
  p.manna = p.manna.filter((m) => {
    m.jatuh = Math.max(0, m.jatuh - dt * 1000);
    if (m.jatuh > 0) return true;
    // Yang paling dekat yang dapat, bukan yang lebih dulu bergabung.
    let dekat: string | null = null;
    let jarak = JANGKAUAN;
    for (const [id, o] of p.orang) {
      const d = Math.hypot(o.x - m.x, o.y - m.y);
      if (d < jarak) [dekat, jarak] = [id, d];
    }
    if (dekat === null) return true;
    p.poin[dekat] = (p.poin[dekat] ?? 0) + (m.emas ? POIN_EMAS : POIN_MANNA);
    terambil.push({ id: dekat, manna: m });
    return false;
  });
  return terambil;
}
