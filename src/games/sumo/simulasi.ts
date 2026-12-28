import type { Arah } from '../../core/gerak';

export const PUSAT = { x: 640, y: 360 };
export const JARI_AWAL = 330;
const JARI_AKHIR = 70;
const DORONG = 1500;
const GESEKAN = 1.9;
/** Lebih dari 1 supaya benturan terasa melempar. */
const PANTUL = 1.35;

export interface Bola {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** Makin ramai makin kecil, supaya semua muat berdiri. */
export const jariBola = (peserta: number) => Math.max(24, 48 - peserta);

/** Arena utuh di seperempat awal, lalu menyusut terus. */
export function jariArena(lewat: number, durasi: number): number {
  const t = Math.min(1, Math.max(0, (lewat / durasi - 0.25) / 0.7));
  return JARI_AWAL + (JARI_AKHIR - JARI_AWAL) * t;
}

export function susunBola(peserta: readonly string[]): Map<string, Bola> {
  const jauh = JARI_AWAL * 0.7;
  return new Map(peserta.map((id, i) => {
    const sudut = (i / peserta.length) * Math.PI * 2 - Math.PI / 2;
    return [id, { x: PUSAT.x + Math.cos(sudut) * jauh, y: PUSAT.y + Math.sin(sudut) * jauh, vx: 0, vy: 0 }];
  }));
}

/** Maju `dt` detik. Yang jatuh dikeluarkan dari `bola` dan dikembalikan. */
export function majuSumo(bola: Map<string, Bola>, dt: number, arah: (id: string) => Arah | null, r: number, jari: number): { jatuh: string[]; benturan: number } {
  const rem = Math.exp(-GESEKAN * dt);
  for (const [id, b] of bola) {
    const a = arah(id) ?? { x: 0, y: 0 };
    b.vx = (b.vx + a.x * DORONG * dt) * rem;
    b.vy = (b.vy + a.y * DORONG * dt) * rem;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }

  let benturan = 0;
  const daftar = [...bola.values()];
  for (let i = 0; i < daftar.length; i++) {
    for (let j = i + 1; j < daftar.length; j++) {
      const [a, b] = [daftar[i]!, daftar[j]!];
      let [dx, dy] = [b.x - a.x, b.y - a.y];
      let d = Math.hypot(dx, dy);
      if (d >= 2 * r) continue;
      if (d === 0) [dx, dy, d] = [1, 0, 1];
      const [nx, ny] = [dx / d, dy / d];
      const tumpuk = (2 * r - Math.hypot(b.x - a.x, b.y - a.y)) / 2;
      a.x -= nx * tumpuk;
      a.y -= ny * tumpuk;
      b.x += nx * tumpuk;
      b.y += ny * tumpuk;
      const dekat = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (dekat <= 0) continue;
      const dorong = (dekat * (1 + PANTUL)) / 2;
      a.vx -= dorong * nx;
      a.vy -= dorong * ny;
      b.vx += dorong * nx;
      b.vy += dorong * ny;
      benturan = Math.max(benturan, dekat);
    }
  }

  const jatuh = [...bola].filter(([, b]) => Math.hypot(b.x - PUSAT.x, b.y - PUSAT.y) > jari).map(([id]) => id);
  for (const id of jatuh) bola.delete(id);
  return { jatuh, benturan };
}
