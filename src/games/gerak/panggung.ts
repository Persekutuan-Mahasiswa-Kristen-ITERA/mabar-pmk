import Phaser from 'phaser';
import { AVATAR_ID, gambarAvatar, type Rasa } from '../../core/avatar';
import type { Arah } from '../../core/gerak';
import type { Room } from '../../core/room';
import type { StateArena } from './logika';
import { warnaPeserta } from './warna';

export const LEBAR = 1280;
export const TINGGI = 720;
const LANGKAH = 1 / 60;
const JEDA_LAPOR = 250;
/** Laptop baru bangun dari tidur: tunggu sampai waktu rondenya digeser. */
const LOMPATAN = 1_000;
const TUNGGU_GESER = 500;

/** Dibaca arena di setiap frame. */
export interface Masukan<L> {
  state: StateArena<L>;
  pemain: Room['pemain'];
  gerak(id: string): Arah | null;
  lapor(roundId: string, laporan: L): void;
  jeda: boolean;
}

export interface Arena {
  tutup(): void;
}
export type BuatArena<L> = (wadah: HTMLElement, masukan: () => Masukan<L>) => Arena;

export interface Figur {
  wadah: Phaser.GameObjects.Container;
  avatar: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
}

export const token = (nama: string) => getComputedStyle(document.documentElement).getPropertyValue(nama).trim();
export const angka = (hex: string) => Phaser.Display.Color.HexStringToColor(hex).color;
export const sela = (dari: number, ke: number, bagian: number) => dari + (ke - dari) * bagian;

/** Dasar semua arena joystick: ronde, langkah waktu tetap, laporan ke logika, dan gambar pemain. */
export abstract class AdeganGerak<L> extends Phaser.Scene {
  protected figur = new Map<string, Figur>();
  protected readonly tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private ronde = '';
  private tabungan = 0;
  private berubah = false;
  private laporTerakhir = 0;
  private frameTerakhir = Date.now();
  private tahanSampai = 0;
  private lewatTerakhir = 0;

  constructor(protected masukan: () => Masukan<L>) {
    super('arena');
  }

  preload() {
    for (const id of AVATAR_ID) {
      for (const rasa of ['biasa', 'senang', 'sedih'] as const) this.load.svg(`${id}-${rasa}`, gambarAvatar(id, rasa), { scale: 1.5 });
    }
  }

  /** Ronde baru, atau laptop baru di-refresh di tengah ronde. */
  protected abstract buka(state: StateArena<L>): void;
  /** Satu langkah simulasi selama `dt` detik. `lewat` dalam ms sejak mulai. */
  protected abstract maju(dt: number, lewat: number, masukan: Masukan<L>): void;
  protected abstract gambar(masukan: Masukan<L>, lewat: number): void;
  protected abstract laporan(): L;

  /** Perubahan biasa digabung; yang penting (jatuh, finis) langsung dilaporkan. */
  protected tandai(segera = false) {
    this.berubah = true;
    if (segera) this.laporTerakhir = 0;
  }

  override update(_: number, delta: number) {
    const m = this.masukan();
    const { state } = m;
    const ronde = `${state.sesi}:${state.indeks}`;
    if (ronde !== this.ronde) {
      this.ronde = ronde;
      this.tabungan = 0;
      this.berubah = false;
      this.lewatTerakhir = 0;
      for (const f of this.figur.values()) f.wadah.destroy();
      this.figur.clear();
      this.buka(state);
    }
    const jam = Date.now();
    if (jam - this.frameTerakhir > LOMPATAN) this.tahanSampai = jam + TUNGGU_GESER;
    this.frameTerakhir = jam;
    const berhenti = m.jeda || jam < this.tahanSampai;
    const lewat = berhenti ? this.lewatTerakhir : jam - state.mulaiPada;
    this.lewatTerakhir = lewat;
    const jalan = !berhenti && state.tahap === 'ronde' && state.langkah === 'main' && lewat < state.durasi;
    if (jalan) {
      this.tabungan += Math.min(delta, 100) / 1000;
      for (; this.tabungan >= LANGKAH; this.tabungan -= LANGKAH) this.maju(LANGKAH, lewat, m);
    }
    this.gambar(m, Math.min(Math.max(lewat, 0), state.durasi));
    const kini = performance.now();
    if (this.berubah && (!jalan || kini - this.laporTerakhir >= JEDA_LAPOR)) {
      this.berubah = false;
      this.laporTerakhir = kini;
      m.lapor(ronde, this.laporan());
    }
  }

  /** Lingkaran berwarna, karakter, dan nama. Dibuat sekali per pemain per ronde. */
  protected figurUntuk(id: string, r: number, { state, pemain }: Masukan<L>): Figur | null {
    const p = pemain.find((x) => x.id === id);
    if (!p) return null;
    let f = this.figur.get(id);
    if (!f) {
      const warna = angka(warnaPeserta(state.peserta.indexOf(id)));
      const alas = this.add.circle(0, 0, r, warna).setStrokeStyle(4, angka(token('--ink')));
      const avatar = this.add.image(0, 0, `${p.avatar}-biasa`).setDisplaySize(r * 1.65, r * 1.65);
      const label = this.add.text(0, r + 2, '', {
        fontFamily: token('--ui'), fontSize: '26px', fontStyle: '700', color: token('--on-deep'), stroke: token('--ink'), strokeThickness: 6,
      }).setOrigin(0.5, 0);
      f = { wadah: this.add.container(0, 0, [alas, avatar, label]), avatar, label };
      this.figur.set(id, f);
    }
    return f;
  }

  /** Nama di dekat tepi digeser supaya tidak terpotong. */
  protected beriNama(f: Figur, teks: string) {
    f.label.setText(teks);
    const [x, w] = [f.wadah.x, f.label.width / 2 + 6];
    f.label.x = Math.min(LEBAR - w, Math.max(w, x)) - x;
  }

  protected rasa(id: string, rasa: Rasa, { pemain }: Masukan<L>) {
    const p = pemain.find((x) => x.id === id);
    const kunci = `${p?.avatar}-${rasa}`;
    const f = this.figur.get(id);
    if (p && f && f.avatar.texture.key !== kunci) f.avatar.setTexture(kunci);
  }

  /** Setelah ronde selesai, yang poinnya tertinggi tersenyum. */
  protected rayakan(m: Masukan<L>) {
    if (m.state.tahap !== 'hasil') return;
    const tertinggi = Math.max(1, ...Object.values(m.state.poin));
    for (const id of this.figur.keys()) this.rasa(id, m.state.poin[id] === tertinggi ? 'senang' : 'biasa', m);
  }

  protected melayang(x: number, y: number, teks: string, warna: string) {
    if (this.tenang) return;
    const t = this.add.text(x, y, teks, { fontFamily: token('--judul'), fontSize: '34px', fontStyle: '700', color: warna, stroke: token('--ink'), strokeThickness: 6 })
      .setOrigin(0.5).setDepth(5000);
    this.tweens.add({ targets: t, y: y - 60, alpha: 0, duration: 700, ease: 'Quad.easeOut', onComplete: () => t.destroy() });
  }
}

export const singkat = (nama: string) => (nama.length > 10 ? `${nama.slice(0, 9)}…` : nama);

export function bukaPanggung(parent: HTMLElement, adegan: Phaser.Scene, latar: string): Arena {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    scale: { parent, mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: LEBAR, height: TINGGI, expandParent: false },
    backgroundColor: latar,
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    scene: adegan,
  });
  return {
    tutup: () => {
      // Browser membatasi jumlah konteks WebGL, jadi dilepas langsung tanpa menunggu pembersihan memori.
      const gl = game.renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer ? game.renderer.gl : null;
      game.events.once(Phaser.Core.Events.DESTROY, () => setTimeout(() => gl?.getExtension('WEBGL_lose_context')?.loseContext()));
      game.destroy(true);
    },
  };
}
