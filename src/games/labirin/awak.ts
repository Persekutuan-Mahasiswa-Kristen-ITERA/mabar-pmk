import { LAJU, tahanDinding, type Labirin } from './simulasi';

/** Anggota tim yang berlari di belakang bola. Hanya hiasan, tidak memengaruhi permainan. Satuannya petak. */

export type Titik = readonly [x: number, y: number];
export const MAKS_KAWAN = 4;
const JARI_KAWAN = 0.18;
/** Jarak terdekat ke pusat bola dan ke kawan lain. */
const DARI_BOLA = 0.34;
const DARI_KAWAN = 0.24;
const SELA_JEJAK = 0.08;
const PANJANG_JEJAK = 60;
const POJOK: readonly Titik[] = [[-0.3, -0.3], [-0.3, 0.3], [0.3, -0.3], [0.3, 0.3]];

const jarak = (a: Titik, b: Titik) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Garis lurus dari `a` ke `b` memotong dinding. */
export const terhalang = (a: Titik, b: Titik, { dinding }: Labirin) => dinding.some(([x1, y1, x2, y2]) => {
  const [i, k, batas, dari, ke] = x1 === x2 ? [0, 1, x1, y1, y2] as const : [1, 0, y1, x1, x2] as const;
  const [u, v] = [a[i] - batas, b[i] - batas];
  if (u * v > 0 || u === v) return false;
  const potong = a[k] + (b[k] - a[k]) * (u / (u - v));
  return potong >= dari && potong <= ke;
});

export class Rombongan {
  readonly kawan: Titik[];
  private rumah: Titik[];
  /** Bekas jalan bola, yang terbaru di depan. */
  private jejak: Titik[];

  constructor(jumlah: number, bola: Titik, private peta: Labirin) {
    this.jejak = [bola];
    this.rumah = POJOK.slice(0, jumlah).map(([x, y]) => {
      const p = tahanDinding(bola[0] + x, bola[1] + y, JARI_KAWAN, peta);
      return terhalang(bola, p, peta) ? bola : p;
    });
    this.kawan = [...this.rumah];
  }

  maju(dt: number, bola: Titik) {
    if (dt <= 0) return;
    if (jarak(bola, this.jejak[0]!) >= SELA_JEJAK) {
      this.jejak.unshift(bola);
      this.jejak.length = Math.min(this.jejak.length, PANJANG_JEJAK);
    }
    this.kawan.forEach((k, i) => {
      const t = Math.round((0.46 + i * 0.32) / SELA_JEJAK);
      // Jejaknya belum cukup panjang: tunggu di tempat.
      let tuju = this.rumah[i]!;
      if (t < this.jejak.length) {
        const j = this.jejak.findIndex((p, n) => n >= t && !terhalang(k, p, this.peta));
        if (j < 0) {
          this.kawan[i] = this.jejak[t]!;
          return;
        }
        tuju = this.jejak[j]!;
      }
      const d = jarak(k, tuju);
      const langkah = d > 0.02 ? Math.min(1, (Math.min(d * 9, LAJU * 1.5) * dt) / d) : 0;
      let [x, y] = [k[0] + (tuju[0] - k[0]) * langkah, k[1] + (tuju[1] - k[1]) * langkah];
      const minggir = (dari: Titik, batas: number, geser: number) => {
        const [dx, dy] = [x - dari[0], y - dari[1]];
        const n = Math.hypot(dx, dy);
        if (n >= batas) return;
        const [ux, uy] = n > 0.01 ? [dx / n, dy / n] : [Math.cos(i * 1.7), Math.sin(i * 1.7)];
        // Sedikit ke samping, supaya tidak terus terdorong di depan bola.
        const g = (batas - n) * geser;
        x += (ux - uy * 0.6) * g;
        y += (uy + ux * 0.6) * g;
      };
      minggir(bola, DARI_BOLA, Math.min(1, 14 * dt));
      this.kawan.forEach((lain, n) => { if (n !== i) minggir(lain, DARI_KAWAN, Math.min(1, 6 * dt)); });
      const baru = tahanDinding(x, y, JARI_KAWAN, this.peta);
      if (!terhalang(k, baru, this.peta)) this.kawan[i] = baru;
    });
  }
}
