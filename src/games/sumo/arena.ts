import type Phaser from 'phaser';
import { bunyikan } from '../../host/suara';
import type { StateArena } from '../gerak/logika';
import { pakaiNomor } from '../gerak/warna';
import { AdeganGerak, angka, bukaPanggung, singkat, token, type BuatArena, type Masukan } from '../gerak/panggung';
import type { LaporanSumo } from './logika';
import { jariArena, jariBola, majuSumo, PUSAT, susunBola, type Bola } from './simulasi';

/** Benturan pelan tidak perlu bunyi. */
const BENTURAN_BUNYI = 260;
/** Refresh HP tidak langsung menggugurkan. */
const TUNGGU_KEMBALI = 8_000;

class Ring extends AdeganGerak<LaporanSumo> {
  private bola = new Map<string, Bola>();
  private jatuh: string[][] = [];
  private jari = 0;
  private lantai!: Phaser.GameObjects.Graphics;

  create() {
    this.lantai = this.add.graphics();
  }

  protected buka({ peserta, laporan }: StateArena<LaporanSumo>) {
    this.jatuh = laporan.jatuh.map((k) => [...k]);
    this.jari = jariBola(peserta.length);
    // Setelah laptop di-refresh, yang masih bertahan disusun ulang dari tepi.
    this.bola = susunBola(peserta.filter((id) => !this.jatuh.flat().includes(id)));
  }

  protected maju(dt: number, lewat: number, { state, pemain, gerak }: Masukan<LaporanSumo>) {
    // Sudah ada pemenang: tidak ikut jatuh sambil menunggu ronde ditutup.
    if (state.peserta.length > 1 && this.bola.size <= 1) return;
    const { jatuh, benturan } = majuSumo(this.bola, dt, gerak, this.jari, jariArena(lewat, state.durasi));
    // Yang sudah pergi tidak boleh menang hanya karena bolanya diam.
    const pergi = [...this.bola.keys()].filter((id) => {
      const p = pemain.find((x) => x.id === id);
      return !p || (p.terputusSejak !== null && Date.now() - p.terputusSejak > TUNGGU_KEMBALI);
    });
    for (const id of pergi) this.bola.delete(id);
    jatuh.push(...pergi);
    if (benturan > BENTURAN_BUNYI) bunyikan('bentur');
    if (jatuh.length === 0) return;
    this.jatuh.push(jatuh);
    this.tandai(true);
    bunyikan('jatuh');
    for (const id of jatuh) this.jatuhkan(id);
  }

  private jatuhkan(id: string) {
    const f = this.figur.get(id);
    if (!f) return;
    this.figur.delete(id);
    if (this.tenang) return f.wadah.destroy();
    this.tweens.add({ targets: f.wadah, scale: 0, alpha: 0, duration: 450, ease: 'Quad.easeIn', onComplete: () => f.wadah.destroy() });
  }

  protected gambar(m: Masukan<LaporanSumo>, lewat: number) {
    const r = jariArena(lewat, m.state.durasi);
    this.lantai.clear().fillStyle(angka(token('--gold'))).fillCircle(PUSAT.x, PUSAT.y, r + 12)
      .fillStyle(0xb98a4e).fillCircle(PUSAT.x, PUSAT.y, r).lineStyle(5, 0x9a7040).strokeCircle(PUSAT.x, PUSAT.y, r * 0.5);
    for (const [id, b] of this.bola) {
      const f = this.figurUntuk(id, this.jari, m);
      if (!f) continue;
      f.wadah.setPosition(b.x, b.y).setDepth(10 + b.y);
      const { peserta } = m.state;
      if (pakaiNomor(peserta.length)) f.label.setText(String(peserta.indexOf(id) + 1)).setY(this.jari * 0.1);
      else this.beriNama(f, singkat(m.pemain.find((p) => p.id === id)!.nama));
    }
    this.rayakan(m);
  }

  protected laporan = () => ({ jatuh: this.jatuh.map((k) => [...k]) });
}

export const buatArena: BuatArena<LaporanSumo> = (wadah, masukan) => bukaPanggung(wadah, new Ring(masukan), '#12333d');
