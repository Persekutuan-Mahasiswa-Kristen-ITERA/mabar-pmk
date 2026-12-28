import type Phaser from 'phaser';
import { bunyikan } from '../../host/suara';
import { TIM } from '../bahtera/tipe';
import type { StateArena } from '../gerak/logika';
import { AdeganGerak, angka, bukaPanggung, LEBAR, TINGGI, token, type BuatArena, type Masukan } from '../gerak/panggung';
import type { LaporanLabirin } from './logika';
import { arahTim, buatLabirin, JARI, majuBola, petak, sampaiTujuan, UKURAN, type Labirin } from './simulasi';

const WARNA_TIM = ['--gold', '--positive', '--negative', '--cream'] as const;
const KEPALA = 58;
const AWAK_TERLIHAT = 6;

interface Papan {
  x: number;
  y: number;
  /** Lebar satu petak dalam piksel. */
  s: number;
  bola: Phaser.GameObjects.Arc;
  panah: Phaser.GameObjects.Graphics;
  awak: Phaser.GameObjects.Container;
  kunciAwak: string;
  sampai: Phaser.GameObjects.Text;
}

class Labirinan extends AdeganGerak<LaporanLabirin> {
  private isi!: LaporanLabirin;
  private peta!: Labirin;
  private papan: Papan[] = [];
  private lapis: Phaser.GameObjects.GameObject[] = [];

  create() {}

  protected buka({ laporan }: StateArena<LaporanLabirin>) {
    this.isi = structuredClone(laporan);
    this.peta = buatLabirin(laporan.benih);
    for (const o of this.lapis) o.destroy();
    this.lapis = [];
    const n = laporan.bola.length;
    const kolom = LEBAR / n;
    const s = Math.min(kolom - 32, TINGGI - KEPALA - 24) / UKURAN;
    this.papan = laporan.bola.map((_, t) => this.buatPapan(t, kolom * t + (kolom - s * UKURAN) / 2, (TINGGI + KEPALA - s * UKURAN) / 2, s));
  }

  private buatPapan(t: number, x: number, y: number, s: number): Papan {
    const warna = angka(token(WARNA_TIM[t]!));
    const g = this.add.graphics();
    g.fillStyle(0x17404c).fillRect(x, y, s * UKURAN, s * UKURAN);
    g.fillStyle(warna, 0.35).fillRect(x + s * (UKURAN - 1), y + s * (UKURAN - 1), s, s);
    g.lineStyle(Math.max(3, s * 0.1), angka(token('--on-deep')));
    for (const [x1, y1, x2, y2] of this.peta.dinding) g.lineBetween(x + x1 * s, y + y1 * s, x + x2 * s, y + y2 * s);
    // Bendera tujuan
    const [bx, by] = [x + s * (UKURAN - 0.62), y + s * (UKURAN - 0.5)];
    g.lineStyle(Math.max(2, s * 0.07), angka(token('--on-deep'))).lineBetween(bx, by - s * 0.32, bx, by + s * 0.32);
    g.fillStyle(warna).fillTriangle(bx, by - s * 0.32, bx + s * 0.4, by - s * 0.15, bx, by + s * 0.02);
    const nama = this.add.text(x, y - KEPALA + 8, TIM[t]!.nama, { fontFamily: token('--judul'), fontSize: '32px', fontStyle: '700', color: token('--on-deep') });
    const panah = this.add.graphics();
    const bola = this.add.circle(0, 0, JARI * s, warna).setStrokeStyle(Math.max(2, s * 0.06), angka(token('--ink')));
    const awak = this.add.container(x + nama.width + 14, y - KEPALA + 28);
    const sampai = this.add.text(x + (s * UKURAN) / 2, y + (s * UKURAN) / 2, 'Sampai!', {
      fontFamily: token('--judul'), fontSize: '56px', fontStyle: '700', color: token('--gold-terang'), stroke: token('--ink'), strokeThickness: 12,
    }).setOrigin(0.5).setVisible(false);
    this.lapis.push(g, nama, panah, bola, awak, sampai);
    return { x, y, s, bola, panah, awak, kunciAwak: '', sampai };
  }

  protected maju(dt: number, lewat: number, { state, gerak }: Masukan<LaporanLabirin>) {
    this.isi.bola.forEach((b, t) => {
      if (this.isi.finis[t] !== null) return;
      const arah = arahTim(state.tim?.[t] ?? [], gerak);
      if (arah.x === 0 && arah.y === 0) return;
      const baru = majuBola(b, arah, dt, this.peta);
      this.isi.bola[t] = baru;
      this.isi.jauh[t] = this.peta.jauh[petak(...baru)]!;
      const sampai = sampaiTujuan(baru);
      if (sampai) {
        this.isi.finis[t] = Math.round(lewat);
        bunyikan('ambil');
      }
      this.tandai(sampai);
    });
  }

  protected gambar({ state, pemain, gerak }: Masukan<LaporanLabirin>) {
    this.papan.forEach((p, t) => {
      const [bx, by] = this.isi.bola[t]!;
      const [x, y] = [p.x + bx * p.s, p.y + by * p.s];
      p.bola.setPosition(x, y);
      p.sampai.setVisible(this.isi.finis[t] !== null);
      const anggota = state.tim?.[t] ?? [];
      // Garis menunjukkan hasil tarikan bersama, jadi tim tahu kapan mereka saling melawan.
      const a = arahTim(anggota, gerak);
      p.panah.clear();
      if (this.isi.finis[t] === null && Math.hypot(a.x, a.y) > 0.05) {
        p.panah.lineStyle(Math.max(4, p.s * 0.12), angka(token('--gold-terang'))).lineBetween(x, y, x + a.x * p.s * 1.1, y + a.y * p.s * 1.1);
      }
      const awak = anggota.flatMap((id) => pemain.find((q) => q.id === id)?.avatar ?? []);
      const kunci = awak.join();
      if (kunci === p.kunciAwak) return;
      p.kunciAwak = kunci;
      p.awak.removeAll(true);
      const muat = Math.min(AWAK_TERLIHAT, Math.max(1, Math.floor((p.x + p.s * UKURAN - p.awak.x) / 34) - 1));
      awak.slice(0, muat).forEach((id, k) => p.awak.add(this.add.image(16 + k * 34, 0, `${id}-biasa`).setDisplaySize(38, 38)));
      if (awak.length > muat) {
        p.awak.add(this.add.text(4 + muat * 34, 0, `+${awak.length - muat}`, { fontFamily: token('--ui'), fontSize: '24px', fontStyle: '700', color: token('--on-deep') }).setOrigin(0, 0.5));
      }
    });
  }

  protected laporan = () => structuredClone(this.isi);
}

export const buatArena: BuatArena<LaporanLabirin> = (wadah, masukan) => bukaPanggung(wadah, new Labirinan(masukan), '#0f2a33');
