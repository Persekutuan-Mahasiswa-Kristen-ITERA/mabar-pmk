import Phaser from 'phaser';
import { AVATAR_ID, gambarAvatar, type AvatarId } from '../../core/avatar';
import { TIM } from './tipe';

const LEBAR = 1280;
const TINGGI = 720;
/** Letak garis finis; perahu sampai saat haluannya menyentuh garis ini. */
const GARIS_FINIS = 1030;
/** Yang lewat garis finis masih maju sedikit, jadi urutannya tetap terlihat. */
const LEWAT_MAKS = 0.29;
const AWAK_TERLIHAT = 4;

export interface KeadaanArena {
  /** 0 di garis mulai, 1 di garis finis. */
  posisi: readonly number[];
  awak: readonly (readonly AvatarId[])[];
  /** Tim yang sedang merayakan. */
  menang: readonly boolean[];
}

export interface Arena {
  atur(keadaan: KeadaanArena): void;
  tutup(): void;
}

interface Perahu {
  wadah: Phaser.GameObjects.Container;
  isi: Phaser.GameObjects.Container;
  awak: Phaser.GameObjects.Container;
  buih: Phaser.GameObjects.Particles.ParticleEmitter;
  kunciAwak: string;
  tujuan: number;
}

const token = (nama: string) => getComputedStyle(document.documentElement).getPropertyValue(nama).trim();
const angka = (hex: string) => Phaser.Display.Color.HexStringToColor(hex).color;

class Balapan extends Phaser.Scene {
  private perahu: Perahu[] = [];
  private ombak: Phaser.GameObjects.TileSprite[] = [];
  private siap = false;
  private mulai = 0;
  private finis = 0;

  constructor(private keadaan: KeadaanArena, private tenang: boolean) {
    super('balapan');
  }

  preload() {
    for (const { gambar } of TIM) this.load.svg(`bahtera-${gambar}`, `/sprites/bahtera/${gambar}.svg`, { scale: 2 });
    for (const id of AVATAR_ID) {
      for (const rasa of ['biasa', 'senang'] as const) this.load.svg(`${id}-${rasa}`, gambarAvatar(id, rasa), { scale: 1.5 });
    }
  }

  create() {
    this.buatTekstur();
    const n = this.keadaan.posisi.length;
    const tinggi = TINGGI / n;
    const setengah = 130 * this.skala(tinggi);
    this.mulai = setengah + 24;
    this.finis = GARIS_FINIS - setengah;
    for (let i = 0; i < n; i++) this.buatJalur(i, tinggi);
    this.buatGaris();
    for (let i = 0; i < n; i++) this.perahu.push(this.buatPerahu(i, tinggi));
    this.siap = true;
    this.terapkan();
    // Setelah laptop di-refresh, perahu langsung di tempatnya.
    for (const p of this.perahu) p.wadah.x = p.tujuan;
  }

  atur(keadaan: KeadaanArena) {
    this.keadaan = keadaan;
    if (this.siap) this.terapkan();
  }

  override update(_: number, delta: number) {
    for (const p of this.perahu) {
      const maju = (p.tujuan - p.wadah.x) * (1 - Math.exp(-delta / 550));
      p.wadah.x += maju;
      p.buih.emitting = !this.tenang && maju > 0.25;
    }
    if (!this.tenang) this.ombak.forEach((o, i) => { o.tilePositionX += delta * (0.02 + i * 0.004); });
  }

  private terapkan() {
    this.perahu.forEach((p, i) => {
      p.tujuan = this.mulai + Phaser.Math.Clamp(this.keadaan.posisi[i] ?? 0, 0, 1 + LEWAT_MAKS) * (this.finis - this.mulai);
      const awak = this.keadaan.awak[i] ?? [];
      const menang = this.keadaan.menang[i] ?? false;
      const kunci = `${awak.join()}:${menang}`;
      if (kunci === p.kunciAwak) return;
      p.kunciAwak = kunci;
      this.isiAwak(p, awak, menang);
    });
  }

  private buatTekstur() {
    const g = this.make.graphics({}, false);
    g.fillStyle(0xffffff).fillCircle(8, 8, 8).generateTexture('buih', 16, 16);
    g.clear().lineStyle(4, 0xffffff);
    g.beginPath();
    for (let x = 0; x <= 160; x += 4) g.lineTo(x, 12 + Math.sin((x / 160) * Phaser.Math.TAU) * 6);
    g.strokePath().generateTexture('ombak', 160, 24);
    g.destroy();
  }

  private buatJalur(i: number, tinggi: number) {
    this.add.rectangle(0, i * tinggi, LEBAR, tinggi, i % 2 ? 0x12333d : 0x17404c).setOrigin(0);
    for (const bagian of [0.22, 0.62]) {
      this.ombak.push(this.add.tileSprite(0, (i + bagian) * tinggi, LEBAR, 24, 'ombak').setOrigin(0).setAlpha(0.1));
    }
    this.add.text(24, i * tinggi + 14, TIM[i]!.nama, {
      fontFamily: token('--judul'), fontSize: '34px', fontStyle: '600', color: token('--on-deep'),
    });
  }

  private buatGaris() {
    const g = this.add.graphics();
    const kotak = 18;
    for (let y = 0; y < TINGGI / kotak; y++) {
      for (let k = 0; k < 2; k++) g.fillStyle(angka(token((y + k) % 2 ? '--ink' : '--cream'))).fillRect(GARIS_FINIS + k * kotak, y * kotak, kotak, kotak);
    }
  }

  private skala = (tinggi: number) => Math.min(1.5, (tinggi * 0.86) / 175);

  private buatPerahu(i: number, tinggi: number): Perahu {
    const skala = this.skala(tinggi);
    const alas = (i + 0.95) * tinggi;
    const gambar = this.add.image(0, 0, `bahtera-${TIM[i]!.gambar}`).setOrigin(0.5, 1).setScale(0.5);
    const awak = this.add.container(0, 0);
    // Awak di belakang lambung, jadi kakinya tertutup pagar geladak.
    const isi = this.add.container(0, 0, [awak, gambar]);
    const wadah = this.add.container(this.mulai, alas, isi).setScale(skala);
    const buih = this.add.particles(0, 0, 'buih', {
      follow: wadah, followOffset: { x: -112 * skala, y: -16 * skala }, emitting: false, frequency: 45, lifespan: 700,
      speedX: { min: -120, max: -50 }, speedY: { min: -18, max: 18 }, scale: { start: 0.7, end: 0 }, alpha: { start: 0.7, end: 0 },
    });
    if (!this.tenang) {
      this.tweens.add({ targets: isi, y: -6, angle: { from: -1.2, to: 1.2 }, duration: 900 + i * 130, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    return { wadah, isi, awak, buih, kunciAwak: '', tujuan: this.mulai };
  }

  private isiAwak(p: Perahu, daftar: readonly AvatarId[], menang: boolean) {
    this.tweens.killTweensOf(p.awak.list);
    p.awak.removeAll(true);
    const terlihat = daftar.slice(0, AWAK_TERLIHAT);
    terlihat.forEach((id, k) => {
      const a = this.add.image(6 + k * 32, -70, `${id}-${menang ? 'senang' : 'biasa'}`).setOrigin(0.5, 1).setDisplaySize(58, 58);
      p.awak.add(a);
      if (menang && !this.tenang) this.tweens.add({ targets: a, y: -94, duration: 260, delay: k * 90, yoyo: true, repeat: -1, ease: 'Quad.easeOut' });
    });
    if (daftar.length > AWAK_TERLIHAT) {
      p.awak.add(this.add.text(54, -128, `+${daftar.length - AWAK_TERLIHAT}`, {
        fontFamily: token('--judul'), fontSize: '30px', fontStyle: '700', color: token('--gold-terang'),
      }).setOrigin(0.5, 1));
    }
  }
}

export function buatArena(parent: HTMLElement, awal: KeadaanArena): Arena {
  const adegan = new Balapan(awal, matchMedia('(prefers-reduced-motion: reduce)').matches);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    scale: { parent, mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: LEBAR, height: TINGGI, expandParent: false },
    backgroundColor: '#12333d',
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    scene: adegan,
  });
  return {
    atur: (keadaan) => adegan.atur(keadaan),
    tutup: () => {
      // Browser membatasi jumlah konteks WebGL, jadi dilepas langsung tanpa menunggu pembersihan memori.
      const gl = game.renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer ? game.renderer.gl : null;
      game.events.once(Phaser.Core.Events.DESTROY, () => setTimeout(() => gl?.getExtension('WEBGL_lose_context')?.loseContext()));
      game.destroy(true);
    },
  };
}
