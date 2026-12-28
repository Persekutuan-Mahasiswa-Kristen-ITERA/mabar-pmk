import type Phaser from 'phaser';
import { bunyikan } from '../../host/suara';
import { AdeganGerak, angka, bukaPanggung, LEBAR, singkat, TINGGI, token, type BuatArena, type Masukan } from '../gerak/panggung';
import type { StateArena } from '../gerak/logika';
import type { LaporanManna } from './logika';
import { buatPadang, LAMA_JATUH, majuPadang, POIN_EMAS, POIN_MANNA, samakanOrang, type PadangManna } from './simulasi';

const R = 38;

class Padang extends AdeganGerak<LaporanManna> {
  private padang: PadangManna = buatPadang({});
  private butir = new Map<number, { isi: Phaser.GameObjects.Image; bayang: Phaser.GameObjects.Ellipse }>();

  create() {
    const g = this.add.graphics();
    g.fillStyle(0x9a7440).fillRect(0, 0, LEBAR, TINGGI);
    // Gundukan pasir, sekadar supaya tanahnya tidak polos.
    g.fillStyle(0x8b6737);
    for (const [x, y, l] of [[180, 140, 300], [760, 90, 380], [1080, 330, 320], [420, 400, 420], [160, 620, 320], [900, 610, 440]] as const) g.fillEllipse(x, y, l, 46);
    const tinta = angka(token('--ink'));
    for (const [nama, warna] of [['manna', '--cream'], ['manna-emas', '--gold-terang']] as const) {
      const t = this.make.graphics({}, false);
      t.fillStyle(tinta).fillEllipse(32, 32, 60, 48).fillStyle(angka(token(warna))).fillEllipse(32, 32, 50, 38);
      t.fillStyle(0xffffff).fillEllipse(24, 25, 14, 8).generateTexture(nama, 64, 64);
      t.destroy();
    }
  }

  protected buka({ laporan }: StateArena<LaporanManna>) {
    this.padang = buatPadang(laporan.poin);
    for (const b of this.butir.values()) [b.isi, b.bayang].forEach((x) => x.destroy());
    this.butir.clear();
  }

  protected maju(dt: number, _: number, { gerak }: Masukan<LaporanManna>) {
    for (const { id, manna } of majuPadang(this.padang, dt, gerak, Math.random)) {
      this.tandai();
      bunyikan('ambil');
      const orang = this.padang.orang.get(id)!;
      this.melayang(orang.x, orang.y - 50, `+${manna.emas ? POIN_EMAS : POIN_MANNA}`, token(manna.emas ? '--gold-terang' : '--cream'));
    }
  }

  protected gambar(m: Masukan<LaporanManna>) {
    samakanOrang(this.padang, m.state.peserta.filter((id) => m.pemain.some((p) => p.id === id)), Math.random);
    for (const [id, f] of this.figur) {
      if (this.padang.orang.has(id)) continue;
      f.wadah.destroy();
      this.figur.delete(id);
    }
    for (const [id, o] of this.padang.orang) {
      const f = this.figurUntuk(id, R, m);
      if (!f) continue;
      f.wadah.setPosition(o.x, o.y).setDepth(1000 + o.y);
      this.beriNama(f, `${singkat(m.pemain.find((p) => p.id === id)!.nama)} ${this.padang.poin[id] ?? 0}`);
    }

    const ada = new Set(this.padang.manna.map((x) => x.id));
    for (const [id, b] of this.butir) {
      if (ada.has(id)) continue;
      [b.isi, b.bayang].forEach((x) => x.destroy());
      this.butir.delete(id);
    }
    for (const x of this.padang.manna) {
      let b = this.butir.get(x.id);
      if (!b) {
        b = {
          bayang: this.add.ellipse(x.x, x.y + 18, 50, 18, 0x1c1208, 0.45).setDepth(1),
          isi: this.add.image(x.x, x.y, x.emas ? 'manna-emas' : 'manna'),
        };
        this.butir.set(x.id, b);
      }
      const tinggi = x.jatuh / LAMA_JATUH;
      b.bayang.setScale(1 - tinggi * 0.7);
      // Selama jatuh tampil di atas pemain, setelah di tanah ikut urutan kedalaman.
      b.isi.setY(x.y - tinggi * 420).setAlpha(Math.min(1, (1 - tinggi) * 3)).setDepth(tinggi > 0 ? 4000 : 1000 + x.y);
    }
    this.rayakan(m);
  }

  protected laporan = () => ({ poin: { ...this.padang.poin } });
}

export const buatArena: BuatArena<LaporanManna> = (wadah, masukan) => bukaPanggung(wadah, new Padang(masukan), '#9a7440');
