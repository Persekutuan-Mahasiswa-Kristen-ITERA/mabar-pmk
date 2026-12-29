import { CircleGeometry, Color, CylinderGeometry, InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, Shape, ShapeGeometry, Vector3, type WebGLRenderer } from 'three';
import { AVATAR_ID } from '../../core/avatar';
import { bolaTim, panji } from '../../grafis/benda';
import { GudangModel, type Tokoh } from '../../grafis/gudang';
import type { Kualitas } from '../../grafis/kualitas';
import { buatRenderer, gerakkanTokoh, hadapkan, halus, Lukisan, type Mata } from '../../grafis/lukisan';
import { bahanSinar, rentang } from '../../grafis/partikel';
import { buang, buatToon, pasang } from '../../grafis/toon';
import { WARNA_TIM } from '../bahtera/warna';
import { MAKS_KAWAN, Rombongan } from './awak';
import { bangunLabirin, buatKota, PUSAT, S, TEBAL, X, Z } from './kota';
import type { BingkaiLabirin, TimLabirin } from './lorong';
import { JARI, UKURAN } from './simulasi';

/** Adegan Labirin Kompak. Hanya membaca hasil simulasi. */

/** Menyentuh muka tembok tepat saat simulasinya menyentuh garis dinding. */
const JARI_BOLA = JARI * S - TEBAL / 2;
const SKALA = 0.72;
const MAKS_TIM = 4;
const FOV = 46;

export async function buatAdegan(wadah: HTMLElement, kualitas: Kualitas) {
  const gudang = new GudangModel();
  const [renderer] = await Promise.all([Promise.resolve().then(buatRenderer), gudang.muat(AVATAR_ID)]);
  return new AdeganLabirin(wadah, renderer, gudang, kualitas);
}

interface Pelari {
  id: string;
  tokoh: Tokoh;
  p: Vector3;
  laju: number;
  arah: number;
}
interface Papan {
  akar: Object3D;
  bola: Object3D;
  panah: Object3D;
  p: Vector3;
  /** Titik yang diikuti kamera. */
  bidik: Vector3;
  rombongan: Rombongan | null;
  pelari: Pelari[];
  sampai: boolean;
  loncat: number;
}

/** Tembok membuat banyak bayangan; bola dan karakter tetap terang supaya mudah diikuti. */
const selaluTerang = (o: Object3D) => o.traverse((x) => { x.receiveShadow = false; });
const v = new Vector3();
const sumbu = new Vector3();

function buatPanah(): Object3D {
  const bentuk = (tebal: number) => {
    const s = new Shape();
    ([[-tebal, -0.13 - tebal], [0.62, -0.13 - tebal], [0.62, -0.36 - tebal * 1.6], [1.12 + tebal * 1.8, 0], [0.62, 0.36 + tebal * 1.6], [0.62, 0.13 + tebal], [-tebal, 0.13 + tebal]] as const)
      .forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    return new ShapeGeometry(s).rotateX(-Math.PI / 2);
  };
  // Digambar paling akhir dan menembus tembok: tarikannya harus tetap terbaca saat bola menempel di dinding.
  const bahan = (color: string) => new MeshBasicMaterial({ color, depthTest: false, transparent: true });
  const o = new Object3D();
  const tepi = new Mesh(bentuk(0.07), bahan('#3a2016'));
  const isi = new Mesh(bentuk(0), bahan('#ffd23f'));
  [tepi.renderOrder, isi.renderOrder] = [5, 6];
  o.add(tepi, isi);
  return o;
}

class AdeganLabirin extends Lukisan {
  private papan: Papan[];
  private ronde = '';
  private labirin: Object3D | null = null;
  private sinar: InstancedMesh;
  private susunan = 1;
  private lama = 0;

  constructor(wadah: HTMLElement, renderer: WebGLRenderer, gudang: GudangModel, kualitas: Kualitas) {
    super(wadah, renderer, gudang, kualitas, buatKota(kualitas === 'rendah'), 56);
    this.papan = Array.from({ length: MAKS_TIM }, (_, t) => {
      const { kain } = WARNA_TIM[t]!;
      const akar = new Object3D();
      const bola = pasang(bolaTim(kain, t === 3 ? '#9c4a2c' : '#fff6e2'));
      bola.scale.setScalar(JARI_BOLA);
      selaluTerang(bola);
      const panah = buatPanah();
      // Petak tujuan berwarna tim, dengan panji di pojoknya.
      const alas = new Mesh(new PlaneGeometry(S - TEBAL, S - TEBAL).rotateX(-Math.PI / 2), buatToon(new Color(kain).getHex()));
      const lingkar = new Mesh(new CircleGeometry(S * 0.3, 32).rotateX(-Math.PI / 2), buatToon(0xfff6e2));
      alas.position.set(X(t, UKURAN - 0.5), 0.02, Z(t, UKURAN - 0.5));
      lingkar.position.copy(alas.position).setY(0.04);
      alas.receiveShadow = lingkar.receiveShadow = true;
      const tiang = pasang(panji(kain));
      tiang.position.set(X(t, UKURAN), 0.9, Z(t, UKURAN - 1));
      tiang.scale.setScalar(0.85);
      akar.add(bola, panah, alas, lingkar, tiang);
      akar.visible = false;
      this.adegan.add(akar);
      return { akar, bola, panah, p: new Vector3(), bidik: new Vector3(), rombongan: null, pelari: [], sampai: false, loncat: 0 };
    });
    this.sinar = new InstancedMesh(new CylinderGeometry(S * 0.3, S * 0.34, 1, 20, 1, true).translate(0, 0.5, 0), bahanSinar(this.dunia.waktu), MAKS_TIM);
    const alat = new Object3D();
    for (let t = 0; t < MAKS_TIM; t++) {
      alat.position.set(X(t, UKURAN - 0.5), 0.05, Z(t, UKURAN - 0.5));
      alat.scale.set(1, 7, 1);
      alat.updateMatrix();
      this.sinar.setMatrixAt(t, alat.matrix);
      this.sinar.setColorAt(t, new Color(WARNA_TIM[t]!.kain).multiplyScalar(0.55));
    }
    this.sinar.frustumCulled = false;
    this.sinar.renderOrder = 4;
    this.adegan.add(this.sinar);
  }

  private aturLayar(n: number) {
    if (n === this.susunan) return;
    this.susunan = n;
    const kotak: Mata['kotak'][] = n === 1 ? [[0, 0, 1, 1]] : n === 2 ? [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]] : [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]];
    // Kotak keempat dari tiga tim ditutup peta besar.
    this.bagiLayar(kotak.slice(0, n));
  }

  private mulaiRonde({ ronde, peta, tim }: BingkaiLabirin) {
    this.ronde = ronde;
    this.lama = 0;
    if (this.labirin) {
      this.adegan.remove(this.labirin);
      buang(this.labirin);
    }
    this.labirin = bangunLabirin(peta, tim.length, ronde.length + peta.dinding.length);
    this.adegan.add(this.labirin);
    this.sinar.count = tim.length;
    this.papan.forEach((p, t) => {
      p.akar.visible = t < tim.length;
      for (const { tokoh } of p.pelari) p.akar.remove(tokoh.akar);
      p.pelari = [];
      p.rombongan = null;
      const b = tim[t];
      if (!b) return;
      p.sampai = b.finis !== null;
      p.p.set(X(t, b.bola[0]), JARI_BOLA, Z(t, b.bola[1]));
      p.bidik.copy(p.p);
      p.bola.quaternion.identity();
    });
  }

  gambar(b: BingkaiLabirin, dt: number) {
    if (b.ronde !== this.ronde) this.mulaiRonde(b);
    this.aturLayar(b.selesai ? 1 : Math.max(1, b.tim.length));
    this.mulaiGambar(dt);
    b.tim.forEach((tim, t) => {
      this.gerakkanBola(tim, t, dt);
      this.gerakkanAwak(b, tim, t, dt);
    });
    if (b.selesai) this.sorotJuara(b, dt);
    else this.ikuti(b, dt);
    this.selesaiGambar();
  }

  private gerakkanBola(tim: TimLabirin, t: number, dt: number) {
    const p = this.papan[t]!;
    const [x, z] = [X(t, tim.bola[0]), Z(t, tim.bola[1])];
    const [dx, dz] = [x - p.p.x, z - p.p.z];
    const jarak = Math.hypot(dx, dz);
    if (jarak > 1e-4) p.bola.quaternion.premultiply(p.bola.quaternion.clone().setFromAxisAngle(sumbu.set(dz / jarak, 0, -dx / jarak), jarak / JARI_BOLA));
    p.p.set(x, JARI_BOLA, z);
    if (tim.finis !== null && !p.sampai) {
      p.sampai = true;
      p.loncat = 1;
      for (let i = 0; i < 26; i++) this.cipratan.sembur(x, 0.5, z, rentang(4), 4 + Math.random() * 4, rentang(4), 0.1 + Math.random() * 0.1);
    }
    p.loncat = Math.max(0, p.loncat - dt * 1.6);
    p.bola.position.copy(p.p);
    if (!this.diam) p.bola.position.y += Math.sin(p.loncat * Math.PI) * 1.4;

    const kuat = Math.hypot(tim.arah.x, tim.arah.y);
    p.panah.visible = kuat > 0.05;
    if (!p.panah.visible) return;
    const [ux, uz] = [tim.arah.x / kuat, tim.arah.y / kuat];
    p.panah.position.set(x + ux * JARI_BOLA * 1.25, JARI_BOLA * 0.6, z + uz * JARI_BOLA * 1.25);
    p.panah.rotation.y = Math.atan2(-uz, ux);
    p.panah.scale.set(0.35 + kuat * 1.05, 1, 1.05);
  }

  private gerakkanAwak(b: BingkaiLabirin, tim: TimLabirin, t: number, dt: number) {
    const p = this.papan[t]!;
    const ikut = tim.anggota.slice(0, MAKS_KAWAN);
    // Ada yang masuk atau pergi: disusun ulang di sekitar bola.
    if (!p.rombongan || ikut.length !== p.pelari.length || ikut.some((a, i) => a.id !== p.pelari[i]!.id)) {
      for (const { tokoh } of p.pelari) p.akar.remove(tokoh.akar);
      p.rombongan = new Rombongan(ikut.length, tim.bola, b.peta);
      p.pelari = ikut.map(({ id, avatar }, i) => {
        const tokoh = this.gudang.tokoh(avatar, WARNA_TIM[t]!.kain);
        tokoh.akar.scale.setScalar(SKALA);
        selaluTerang(tokoh.akar);
        tokoh.akar.rotation.y = Math.PI;
        p.akar.add(tokoh.akar);
        const [x, y] = p.rombongan!.kawan[i]!;
        return { id, tokoh, p: new Vector3(X(t, x), 0, Z(t, y)), laju: 0, arah: Math.PI };
      });
    }
    p.rombongan.maju(dt, tim.bola);
    const pesta = tim.finis !== null || tim.juara;
    p.pelari.forEach((o, i) => {
      const [kx, ky] = p.rombongan!.kawan[i]!;
      const [x, z] = [X(t, kx), Z(t, ky)];
      const [dx, dz] = [x - o.p.x, z - o.p.z];
      const laju = Math.hypot(dx, dz) / Math.max(dt, 1e-3);
      o.laju += (laju - o.laju) * halus(12, dt);
      o.p.set(x, 0, z);
      const lari = Math.min(1, o.laju / 6);
      if (laju > 1) o.arah = Math.atan2(-dx, -dz);
      else if (o.laju < 0.1) o.arah = Math.PI;
      const { akar } = o.tokoh;
      hadapkan(akar, o.arah, lari > 0.1 ? 11 : 4, dt);
      const w = this.waktu + i * 1.3 + t;
      const lompat = pesta && lari < 0.2 && !this.diam ? Math.abs(Math.sin(w * 6)) * 0.45 : 0;
      akar.position.set(x, Math.abs(Math.sin(w * 13)) * lari * 0.14 + lompat, z);
      akar.rotation.x = -lari * 0.18;
      gerakkanTokoh(o.tokoh, w, { lari, sorak: pesta && lari < 0.2 ? 1 : 0 });
    });
  }

  /** Arah pandangnya tetap, jadi "atas" di joystick selalu berarti menjauh dari kamera. */
  private pasangKamera(kamera: Mata['kamera'], bidik: Vector3, jauh: number, tegak: number) {
    kamera.fov = FOV;
    kamera.position.set(bidik.x, bidik.y + Math.sin(tegak) * jauh, bidik.z + Math.cos(tegak) * jauh);
    kamera.lookAt(bidik);
  }

  private ikuti(b: BingkaiLabirin, dt: number) {
    // Selama hitung mundur seluruh labirin terlihat dulu, lalu kamera turun ke bola.
    const buka = this.diam ? 0 : MathUtils.smoothstep(-b.lewat, 600, 3200);
    this.konfeti.perbarui(0, 0, 0);
    this.mata.forEach(({ kamera }, t) => {
      const p = this.papan[t]!;
      if (!b.tim[t]) return;
      kamera.clearViewOffset();
      p.bidik.lerp(p.p, halus(6, dt));
      v.set(PUSAT[t]![0], 0, PUSAT[t]![1]).lerp(p.bidik, 1 - buka);
      const dekat = MathUtils.clamp(15 / kamera.aspect, 12, 18);
      const penuh = Math.max(41, 42 / kamera.aspect);
      this.pasangKamera(kamera, v, MathUtils.lerp(dekat, penuh, buka), MathUtils.lerp(1.02, 1.16, buka));
    });
  }

  private sorotJuara({ tim }: BingkaiLabirin, dt: number) {
    const { kamera } = this;
    const t = tim.findIndex((x) => x.juara);
    const { clientWidth: w, clientHeight: h } = this.wadah;
    // Papan hasil ada di kanan.
    kamera.setViewOffset(w, h, w * 0.23, 0, w, h);
    if (t < 0) {
      this.konfeti.perbarui(0, 0, 0);
      return this.pasangKamera(kamera, v.set(PUSAT[0]![0], 0, PUSAT[0]![1]), 48, 1.05);
    }
    this.lama += dt;
    const p = this.papan[t]!;
    p.bidik.lerp(p.p, halus(6, dt));
    this.pasangKamera(kamera, p.bidik, MathUtils.lerp(15, 9.5, this.diam ? 1 : MathUtils.smoothstep(this.lama, 0, 1.6)), 0.82);
    this.konfeti.perbarui(p.p.x, p.p.z, this.diam ? 0 : this.lama);
  }
}
