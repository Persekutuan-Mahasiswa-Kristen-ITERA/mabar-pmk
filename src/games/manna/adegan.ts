import { AdditiveBlending, Color, CylinderGeometry, DoubleSide, InstancedMesh, MathUtils, MeshBasicMaterial, Object3D, RingGeometry, ShaderMaterial, Vector3, type WebGLRenderer } from 'three';
import { AVATAR_ID } from '../../core/avatar';
import { bakul, isiBakul, manna as bentukManna } from '../../grafis/benda';
import { GudangModel, type Tokoh } from '../../grafis/gudang';
import type { Kualitas } from '../../grafis/kualitas';
import { buatRenderer, gerakkanTokoh, hadapkan, halus, Lukisan, type Mata } from '../../grafis/lukisan';
import { Cipratan, rentang } from '../../grafis/partikel';
import { bahanGaris, bahanToon, type Bentuk } from '../../grafis/toon';
import { pakaiNomor } from '../gerak/warna';
import { buatGurun, S } from './gurun';
import type { BingkaiManna, PemainManna } from './padang';
import { LAMA_JATUH, LEBAR, POIN_EMAS, POIN_MANNA, TINGGI } from './simulasi';

/** Adegan Tangkap Manna. Hanya membaca hasil simulasi. */

const MAKS_PEMAIN = 60;
const MAKS_MANNA = 160;
const JATUH_DARI = 13;
const SKALA = 1.12;
/** Lebih dari ini, semua berbagi satu kamera. */
const MAKS_LAYAR = 4;
const POIN_PENUH = 1200;
const LAMA_TERBANG = 0.32;

export async function buatAdegan(wadah: HTMLElement, kualitas: Kualitas) {
  const gudang = new GudangModel();
  const [renderer] = await Promise.all([Promise.resolve().then(buatRenderer), gudang.muat(AVATAR_ID)]);
  return new AdeganManna(wadah, renderer, gudang, kualitas);
}

/** Benda yang jumlahnya berubah tiap bingkai, dalam dua panggilan gambar. */
class Kumpulan {
  readonly mesh: InstancedMesh[];
  private n = 0;

  constructor({ isi, garis }: Bentuk, private maks: number) {
    this.mesh = [new InstancedMesh(isi, bahanToon, maks), new InstancedMesh(garis, bahanGaris, maks)];
    this.mesh[0]!.castShadow = true;
    for (const m of this.mesh) m.frustumCulled = false;
  }

  mulai() { this.n = 0; }

  tambah(o: Object3D) {
    if (this.n >= this.maks) return;
    for (const m of this.mesh) m.setMatrixAt(this.n, o.matrixWorld);
    this.n++;
  }

  selesai() {
    for (const m of this.mesh) { m.count = this.n; m.instanceMatrix.needsUpdate = true; }
  }
}

interface Tubuh {
  tokoh: Tokoh;
  p: Vector3;
  laju: number;
  arah: number;
  debu: number;
  lonjak: number;
  bakul: Object3D;
  isi: Object3D;
}

const alat = new Object3D();
const v = new Vector3();
const X = (x: number) => (x - LEBAR / 2) * S;
const Z = (y: number) => (y - TINGGI / 2) * S;

class AdeganManna extends Lukisan {
  private tubuh = new Map<string, Tubuh>();
  private ronde = '';
  private biasa = new Kumpulan(bentukManna(false), MAKS_MANNA);
  private emas = new Kumpulan(bentukManna(true), MAKS_MANNA);
  private bakul = new Kumpulan(bakul(), MAKS_PEMAIN);
  private isi = new Kumpulan(isiBakul(), MAKS_PEMAIN);
  /** Lingkaran di pasir: tempat manna akan mendarat. */
  private tanda = new InstancedMesh(new RingGeometry(0.8, 1, 28).rotateX(-Math.PI / 2), new MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }), MAKS_MANNA);
  private sinar: InstancedMesh;
  private debu: Cipratan;
  private kilau: Cipratan;
  private terbang: { dari: Vector3; ke: string; emas: boolean; umur: number }[] = [];
  private angka: { id: string; ke: string; isi: string; emas: boolean; umur: number }[] = [];
  private nomor = 0;
  private lama = 0;
  private bidik = new Vector3();
  private dekat = 0;
  private susunan = 1;

  constructor(wadah: HTMLElement, renderer: WebGLRenderer, gudang: GudangModel, kualitas: Kualitas) {
    super(wadah, renderer, gudang, kualitas, buatGurun(kualitas === 'rendah'), 21);
    this.sinar = new InstancedMesh(new CylinderGeometry(0.5, 0.62, 1, 14, 1, true).translate(0, 0.5, 0), new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uWaktu: this.dunia.waktu },
      vertexShader: 'varying float vY; varying vec3 vW; varying float vA; void main() { vY = position.y; vA = atan(position.x, position.z); vW = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying float vY; varying vec3 vW; varying float vA; uniform float uWaktu; void main() { float garis = step(0.1, sin(vA * 4.0 + uWaktu * 1.5)); gl_FragColor = vec4(vW * (1.0 - vY) * (0.55 + 0.45 * garis), 1.0); }',
    }), MAKS_MANNA);
    this.debu = new Cipratan(this.tinggi ? 220 : 50, '#f6dcae');
    this.kilau = new Cipratan(this.tinggi ? 160 : 40, '#ffe27a');
    for (const m of [this.tanda, this.sinar]) { m.setColorAt(0, new Color()); m.frustumCulled = false; m.renderOrder = 4; }
    this.adegan.add(...[this.biasa, this.emas, this.bakul, this.isi].flatMap((k) => k.mesh), this.tanda, this.sinar, this.debu.mesh, this.kilau.mesh);
  }

  /** 1 sampai 4 pemain: satu layar per orang. Kotak keempat dari tiga pemain menampilkan seluruh lapangan. */
  private aturLayar(jumlah: number) {
    const n = jumlah > MAKS_LAYAR || jumlah < 1 ? 1 : jumlah === 3 ? 4 : jumlah;
    if (n === this.susunan) return;
    this.susunan = n;
    const kotak: Mata['kotak'][] = n === 1 ? [[0, 0, 1, 1]] : n === 2 ? [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]] : [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]];
    this.bagiLayar(kotak);
  }

  gambar(b: BingkaiManna, dt: number) {
    if (b.ronde !== this.ronde) {
      this.ronde = b.ronde;
      for (const t of this.tubuh.values()) this.adegan.remove(t.tokoh.akar);
      this.tubuh.clear();
      this.terbang = [];
      this.angka = [];
      this.lama = this.dekat = 0;
    }
    const terbagi = !b.selesai && b.orang.length <= MAKS_LAYAR;
    this.aturLayar(terbagi ? b.orang.length : 1);
    this.mulaiGambar(dt);
    this.debu.perbarui(dt);
    this.kilau.perbarui(dt);
    for (const [id, t] of this.tubuh) {
      if (b.orang.some((o) => o.id === id)) continue;
      this.adegan.remove(t.tokoh.akar);
      this.tubuh.delete(id);
    }
    for (const k of [this.bakul, this.isi, this.biasa, this.emas]) k.mulai();
    for (const o of b.orang) this.gerakkanOrang(o, dt);
    this.gerakkanManna(b, dt);
    for (const k of [this.bakul, this.isi, this.biasa, this.emas]) k.selesai();
    this.tulisLabel(b, terbagi, dt);
    // Yang berdiri di antara kamera dan pemenang tidak digambar.
    const juara = b.orang.filter((o) => o.juara);
    for (const o of b.orang) this.tubuh.get(o.id)!.tokoh.akar.visible = juara.length !== 1 || o.juara || o.y < juara[0]!.y - 60;
    if (terbagi) this.ikuti(b, dt);
    else this.arahkan(b, dt);
    this.selesaiGambar();
  }

  private gerakkanOrang(o: PemainManna, dt: number) {
    const [x, z] = [X(o.x), Z(o.y)];
    let t = this.tubuh.get(o.id);
    if (!t) {
      t = { tokoh: this.gudang.tokoh(o.avatar, o.warna), p: new Vector3(x, 0, z), laju: 0, arah: Math.PI, debu: 0, lonjak: 0, bakul: new Object3D(), isi: new Object3D() };
      t.tokoh.akar.rotation.y = Math.PI;
      t.bakul.position.set(0, 0.42, 0.46);
      t.bakul.scale.setScalar(0.8);
      t.isi.position.y = 0.46;
      t.bakul.add(t.isi);
      t.tokoh.akar.add(t.bakul);
      this.adegan.add(t.tokoh.akar);
      this.tubuh.set(o.id, t);
    }
    const [dx, dz] = [x - t.p.x, z - t.p.z];
    const jarak = Math.hypot(dx, dz);
    t.laju += (jarak / Math.max(dt, 1e-3) - t.laju) * halus(14, dt);
    t.p.set(x, 0, z);
    const lari = Math.min(1, t.laju / 7);
    if (jarak / Math.max(dt, 1e-3) > 0.8) t.arah = Math.atan2(-dx, -dz);
    // Berdiri lama: menoleh ke kamera supaya wajahnya terlihat.
    else if (t.laju < 0.05) t.arah = Math.PI;
    const { akar } = t.tokoh;
    hadapkan(akar, t.arah, lari > 0.05 ? 13 : 4, dt);
    const w = this.waktu + o.nomor * 1.3;
    const langkah = Math.abs(Math.sin(w * 13)) * lari;
    t.lonjak *= Math.exp(-7 * dt);
    akar.position.set(x, langkah * 0.2 + (o.juara && !this.diam ? Math.abs(Math.sin(this.waktu * 6)) * 0.7 : 0), z);
    akar.rotation.x = -lari * 0.2;
    akar.rotation.z = Math.sin(w * 13) * lari * 0.07;
    const g = this.diam ? 0 : t.lonjak * 0.16;
    akar.scale.set(SKALA * (1 - g * 0.6), SKALA * (1 + g), SKALA * (1 - g * 0.6));
    gerakkanTokoh(t.tokoh, w, { lari, sorak: o.juara ? 1 : 0 });
    t.debu += t.laju * dt;
    if (t.debu > 0.9 && lari > 0.5) {
      t.debu = 0;
      for (let i = 0; i < 2; i++) this.debu.sembur(x + rentang(0.25), 0.1, z + rentang(0.25), rentang(0.8), 1.6 + Math.random(), rentang(0.8), 0.12 + Math.random() * 0.1);
    }
    const penuh = Math.min(1, o.poin / POIN_PENUH);
    t.isi.scale.setScalar(o.poin ? 0.6 + penuh * 0.75 : 0.001);
    t.isi.position.y = 0.26 + penuh * 0.24;
    akar.updateMatrixWorld();
    if (!akar.visible) return;
    this.bakul.tambah(t.bakul);
    this.isi.tambah(t.isi);
  }

  private gerakkanManna(b: BingkaiManna, dt: number) {
    for (const { id, manna } of b.ambil) {
      const t = this.tubuh.get(id);
      if (!t) continue;
      t.lonjak = 1;
      const [x, z] = [X(manna.x), Z(manna.y)];
      this.terbang.push({ dari: new Vector3(x, 0.1, z), ke: id, emas: manna.emas, umur: 0 });
      this.angka = this.angka.filter((a) => a.ke !== id);
      this.angka.push({ id: `+${this.nomor++}`, ke: id, isi: `+${manna.emas ? POIN_EMAS : POIN_MANNA}`, emas: manna.emas, umur: 0 });
      for (let i = 0; i < (manna.emas ? 16 : 7); i++) (manna.emas ? this.kilau : this.cipratan).sembur(x, 0.4, z, rentang(2.8), 2.4 + Math.random() * 2.6, rentang(2.8), 0.07 + Math.random() * 0.09);
    }
    let [nTanda, nSinar] = [0, 0];
    const kuning = new Color('#ffc21f'), putih = new Color('#fffbe8');
    const cahaya = [new Color(0.17, 0.16, 0.12), new Color(0.75, 0.5, 0.08)] as const;
    b.manna.forEach((m) => {
      if (nTanda >= MAKS_MANNA) return;
      const [x, z] = [X(m.x), Z(m.y)];
      const sisa = m.jatuh / LAMA_JATUH;
      alat.position.set(x, sisa * JATUH_DARI + (m.emas ? 0.25 + Math.sin(this.waktu * 3 + m.id) * 0.1 : 0.02), z);
      alat.rotation.set(sisa * 5, m.id + (m.emas ? this.waktu * 1.8 : 0) + sisa * 4, sisa * 3);
      alat.scale.setScalar(m.emas ? 1.35 : 1.15);
      alat.updateMatrixWorld();
      (m.emas ? this.emas : this.biasa).tambah(alat);
      // Cincinnya mengecil sampai pas saat mannanya menyentuh pasir.
      alat.position.set(x, 0.04, z);
      alat.rotation.set(0, 0, 0);
      alat.scale.setScalar(0.8 + sisa * 1.5 + (sisa ? 0 : Math.sin(this.waktu * 4 + m.id) * 0.05));
      alat.updateMatrix();
      this.tanda.setMatrixAt(nTanda, alat.matrix);
      this.tanda.setColorAt(nTanda++, m.emas ? kuning : putih);
      alat.scale.set(1, m.emas ? 7 : 3.5, 1);
      alat.updateMatrix();
      this.sinar.setMatrixAt(nSinar, alat.matrix);
      this.sinar.setColorAt(nSinar++, cahaya[m.emas ? 1 : 0]);
      if (m.emas && !this.diam && Math.random() < dt * 5) this.kilau.sembur(x + rentang(0.5), 0.6, z + rentang(0.5), rentang(0.5), 2.6, rentang(0.5), 0.06);
    });
    for (const [m, n] of [[this.tanda, nTanda], [this.sinar, nSinar]] as const) {
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor!.needsUpdate = true;
    }
    // Melompat ke bakul yang mengambilnya.
    this.terbang = this.terbang.filter((k) => (k.umur += dt / LAMA_TERBANG) < 1 && this.tubuh.has(k.ke));
    for (const k of this.terbang) {
      this.tubuh.get(k.ke)!.isi.getWorldPosition(v);
      alat.position.lerpVectors(k.dari, v, k.umur).y += Math.sin(k.umur * Math.PI) * 1.5;
      alat.rotation.set(k.umur * 6, k.umur * 4, 0);
      alat.scale.setScalar(1.1 - k.umur * 0.65);
      alat.updateMatrixWorld();
      (k.emas ? this.emas : this.biasa).tambah(alat);
    }
  }

  private tulisLabel(b: BingkaiManna, terbagi: boolean, dt: number) {
    const nomor = pakaiNomor(b.orang.length);
    this.angka = this.angka.filter((a) => (a.umur += dt) < 0.9);
    this.mata.forEach((_, layar) => {
      const pemilik = terbagi ? b.orang[layar]?.id : undefined;
      for (const o of b.orang) {
        if (b.selesai && !o.juara) continue;
        const p = this.tubuh.get(o.id)!.p;
        const kelas = `${o.id === pemilik ? 'diri' : terbagi ? 'lain' : ''}${o.putus ? ' putus' : ''}`;
        this.tulis(`${layar}:${o.id}`, p.x, 2.75, p.z, nomor && !b.selesai ? String(o.nomor) : o.nama, kelas, o.warna, layar, nomor || b.selesai ? '' : String(o.poin));
      }
      for (const a of this.angka) {
        if (pemilik && a.ke !== pemilik) continue;
        const p = this.tubuh.get(a.ke)?.p;
        if (p) this.tulis(`${layar}:${a.id}`, p.x, 3.5 + a.umur * 1.6, p.z, a.isi, 'tambah', a.emas ? '#ffd23f' : '#ffffff', layar);
      }
    });
  }

  private buka = (lewat: number) => (this.diam ? 0 : MathUtils.smoothstep(-lewat, 700, 5000));

  /** Tiap layar mengikuti satu orang dari belakang. Arahnya tetap, jadi "atas" di joystick selalu berarti menjauh dari kamera. */
  private ikuti(b: BingkaiManna, dt: number) {
    const buka = this.buka(b.lewat);
    this.konfeti.perbarui(0, 0, 0);
    this.mata.forEach(({ kamera }, i) => {
      kamera.clearViewOffset();
      const p = b.orang[i] && this.tubuh.get(b.orang[i].id)?.p;
      if (!p) return this.pandangLapangan(kamera, buka);
      const tuju = v.set(p.x, MathUtils.lerp(6, 2.8, buka), p.z + MathUtils.lerp(8.2, 5.6, buka));
      // Baru dipasang: langsung di tempatnya, tidak terbang dari titik nol.
      if (kamera.position.lengthSq() === 0) kamera.position.copy(tuju);
      kamera.position.lerp(tuju, halus(7, dt));
      kamera.fov = 50;
      kamera.lookAt(kamera.position.x, 0.6, kamera.position.z - MathUtils.lerp(12, 9, buka));
    });
  }

  private pandangLapangan(kamera: Mata['kamera'], buka: number, mundur = 1) {
    const tegak = MathUtils.lerp(0.72, 0.24, buka);
    // Layar yang lebih sempit mundur sampai seluruh lebar lapangan masuk.
    const jauh = Math.max(27, 47 / kamera.aspect + 5) * MathUtils.lerp(1, 0.8, buka) * mundur;
    const putar = buka * 0.55;
    kamera.fov = 40;
    kamera.position.set(Math.sin(putar) * Math.cos(tegak) * jauh, Math.sin(tegak) * jauh, Math.cos(putar) * Math.cos(tegak) * jauh + 0.5);
    kamera.lookAt(0, 0, 0.5);
  }

  /** Satu kamera untuk semua; setelah selesai mendekati pemenangnya. */
  private arahkan({ lewat, selesai, orang }: BingkaiManna, dt: number) {
    const { kamera } = this;
    const juara = selesai ? orang.filter((o) => o.juara) : [];
    this.lama = juara.length ? this.lama + dt : 0;
    const satu = juara.length === 1 ? this.tubuh.get(juara[0]!.id)?.p : undefined;
    this.pandangLapangan(kamera, selesai ? 0 : this.buka(lewat), selesai ? 1.5 : 1);
    this.dekat += ((satu ? 1 : 0) - this.dekat) * halus(2.2, dt);
    if (satu) this.bidik.copy(satu);
    if (this.dekat > 0.001) {
      const k = this.dekat;
      kamera.position.lerp(v.set(this.bidik.x, 3.4, this.bidik.z + 8.5), k);
      kamera.lookAt(v.set(0, 0, 0.5).lerp(this.bidik, k).setY(k * 1.2));
    }
    const { clientWidth: w, clientHeight: h } = this.wadah;
    // Papan hasil ada di kanan.
    if (selesai) kamera.setViewOffset(w, h, w * 0.23, 0, w, h);
    else kamera.clearViewOffset();
    const [kx, kz] = satu ? [satu.x, satu.z - 3] : [0, 0];
    this.konfeti.perbarui(kx, kz, this.diam ? 0 : this.lama);
  }
}
