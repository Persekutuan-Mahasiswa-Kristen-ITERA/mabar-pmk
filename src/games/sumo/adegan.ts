import { Color, ExtrudeGeometry, InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, Object3D, RingGeometry, ShaderMaterial, Shape, SphereGeometry, Vector3, CylinderGeometry, type WebGLRenderer } from 'three';
import { AVATAR_ID, type AvatarId } from '../../core/avatar';
import { GudangModel, type Tokoh } from '../../grafis/gudang';
import type { Kualitas } from '../../grafis/kualitas';
import { buatRenderer, gerakkanTokoh, hadapkan, halus, Lukisan, TINGGI_TOKOH } from '../../grafis/lukisan';
import { rentang } from '../../grafis/partikel';
import { buatTeluk } from '../../grafis/teluk';
import { bahanGaris, bahanToon, beriWarna, buatBentuk, pasang } from '../../grafis/toon';
import { pakaiNomor } from '../gerak/warna';
import type { BingkaiSumo, PemainSumo } from './gelanggang';
import { CINCIN, JARI_AWAL, LEBAR_CINCIN, PERINGATAN, PUSAT, runtuhPada } from './simulasi';

/** Adegan Sumo Bola: panggung batu bundar di tengah teluk. Hanya membaca hasil simulasi. */

/** Satuan simulasi ke meter. */
const S = 1 / 40;
/** Tinggi permukaan panggung di atas air. */
const LANTAI = 1.1;
const TEBAL = 1.5;
const RUNTUH = 0.9;
/** Yang jatuh mengapung di lingkaran ini. */
const APUNG = JARI_AWAL * S + 1.7;

export async function buatAdegan(wadah: HTMLElement, kualitas: Kualitas) {
  const gudang = new GudangModel();
  const [renderer] = await Promise.all([Promise.resolve().then(buatRenderer), gudang.muat(AVATAR_ID)]);
  return new Panggung(wadah, renderer, gudang, kualitas);
}

/** Bola kaca: pinggirnya terlihat, isinya tembus pandang, pita warnanya ikut menggelinding. */
function bolaKaca(warna: string) {
  const m = new Mesh(new SphereGeometry(1, 32, 22), new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uWarna: { value: new Color(warna) } },
    vertexShader: 'varying vec3 vN; varying vec3 vP; varying vec3 vO; void main() { vO = position; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vP = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: /* glsl */`
      varying vec3 vN; varying vec3 vP; varying vec3 vO; uniform vec3 uWarna;
      void main() {
        vec3 n = normalize(vN); float f = 1.0 - abs(dot(n, normalize(vP)));
        vec4 w = vec4(mix(uWarna, vec3(1.0), 0.45), 0.16);
        if (abs(vO.x) < 0.13 || abs(vO.z) < 0.13) w = vec4(uWarna, 0.62);
        if (f > 0.55) w = vec4(uWarna, max(w.a, 0.5));
        if (f > 0.86) w = vec4(0.23, 0.13, 0.09, 1.0);
        vec2 kilau = n.xy - vec2(-0.42, 0.52);
        if (length(kilau * vec2(1.0, 1.5)) < 0.17 || length(n.xy - vec2(-0.17, 0.74)) < 0.06) w = vec4(1.0, 1.0, 0.98, 0.95);
        gl_FragColor = w;
        #include <colorspace_fragment>
      }`,
  }));
  m.renderOrder = 5;
  m.castShadow = true;
  return m;
}

/** Sepotong cincin batu, berpusat di 0, 0. Permukaannya di y = 0. */
function potongan(dalam: number, luar: number, sudut: number, tebal: number) {
  const celah = 0.035;
  const s = new Shape();
  s.absarc(0, 0, luar - celah, -sudut / 2 + celah / luar, sudut / 2 - celah / luar, false);
  s.absarc(0, 0, dalam + celah, sudut / 2 - celah / dalam, -sudut / 2 + celah / dalam, true);
  s.closePath();
  return new ExtrudeGeometry(s, { depth: tebal - 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 1, curveSegments: 5 })
    .translate(0, 0, -tebal + 0.06).rotateX(-Math.PI / 2);
}

interface Cincin {
  mesh: [InstancedMesh, InstancedMesh];
  sudut: number[];
  tengah: number;
  ciprat: boolean;
}

interface Tubuh {
  avatar: AvatarId;
  akar: Object3D;
  tokoh: Tokoh;
  kaca: Mesh;
  /** Letak dunia, juga setelah jatuh. */
  p: Vector3;
  v: Vector3;
  keadaan: 'main' | 'jatuh' | 'apung';
  gepeng: number;
}

const alat = new Object3D();
const sumbu = new Vector3();

class Panggung extends Lukisan {
  private cincin: Cincin[] = [];
  private tubuh = new Map<string, Tubuh>();
  private ronde = '';
  private guncang = 0;
  private zum = 1;
  private bidik = new Vector3(0, LANTAI, 0);
  private lama = 0;
  private kilat: { mesh: Mesh<RingGeometry, MeshBasicMaterial>; umur: number }[];

  constructor(wadah: HTMLElement, renderer: WebGLRenderer, gudang: GudangModel, kualitas: Kualitas) {
    super(wadah, renderer, gudang, kualitas, buatTeluk(kualitas === 'rendah'), 13);
    this.susunPanggung();
    this.kilat = Array.from({ length: 8 }, () => {
      const mesh = new Mesh(new RingGeometry(0.55, 1, 9), new MeshBasicMaterial({ color: '#fffbe6', transparent: true, depthTest: false }));
      mesh.visible = false;
      mesh.renderOrder = 6;
      this.adegan.add(mesh);
      return { mesh, umur: 1 };
    });
  }

  private susunPanggung() {
    const warna = new Color('#d9a968');
    for (let i = 0; i < CINCIN; i++) {
      const [luar, dalam] = [(JARI_AWAL - LEBAR_CINCIN * i) * S, (JARI_AWAL - LEBAR_CINCIN * (i + 1)) * S];
      const banyak = Math.max(8, Math.round((Math.PI * (luar + dalam)) / 1.9));
      const b = buatBentuk([beriWarna(potongan(dalam, luar, (Math.PI * 2) / banyak, TEBAL), i === 0 ? new Color('#c65a35') : warna)]);
      const mesh: Cincin['mesh'] = [new InstancedMesh(b.isi, bahanToon, banyak), new InstancedMesh(b.garis, bahanGaris, banyak)];
      mesh[0].castShadow = mesh[0].receiveShadow = true;
      const corak = new Color();
      for (let k = 0; k < banyak; k++) mesh[0].setColorAt(k, corak.setScalar([1, 0.9, 1.07, 0.96][(k * 7 + i * 3) % 4]!));
      for (const m of mesh) { m.frustumCulled = false; this.adegan.add(m); }
      this.cincin.push({ mesh, sudut: Array.from({ length: banyak }, (_, k) => (k / banyak) * Math.PI * 2), tengah: (luar + dalam) / 2, ciprat: false });
    }
    // Bagian tengah tidak pernah runtuh: matahari emas di atas tiang batu.
    const r = (JARI_AWAL - LEBAR_CINCIN * CINCIN) * S;
    const cakram = (jari: number, y: number, tinggi: number, w: string, sisi = 40) => beriWarna(new CylinderGeometry(jari, jari, tinggi, sisi).translate(0, y, 0).toNonIndexed(), new Color(w));
    const sinar = Array.from({ length: 12 }, (_, i) => beriWarna(new CylinderGeometry(0, 0.17, 0.5, 3).scale(1, 1, 0.12).rotateX(-Math.PI / 2).translate(0, 0.02, -r * 0.66).rotateY((i / 12) * Math.PI * 2).toNonIndexed(), new Color('#e8b53a')));
    const tengah = pasang(buatBentuk([cakram(r - 0.03, -TEBAL / 2, TEBAL, '#b9824a'), cakram(r * 0.62, -2.4, 3, '#a26f42', 16)], [cakram(r * 0.42, 0.02, 0.05, '#e8b53a'), ...sinar]));
    tengah.position.y = LANTAI;
    this.adegan.add(tengah);
  }

  gambar(b: BingkaiSumo, dt: number) {
    this.mulaiGambar(dt);
    if (b.ronde !== this.ronde) {
      this.ronde = b.ronde;
      for (const id of this.tubuh.keys()) this.hapus(id);
      for (const c of this.cincin) c.ciprat = false;
      this.lama = 0;
    }
    this.gerakkanCincin(b);
    for (const id of this.tubuh.keys()) if (!b.orang.some((o) => o.id === id)) this.hapus(id);
    for (const k of b.kena) this.benturkan(k, b.jari);
    b.orang.forEach((o) => this.gerakkanOrang(o, b, dt));
    for (const k of this.kilat) {
      k.umur += dt * 4;
      k.mesh.visible = k.umur < 1;
      k.mesh.scale.setScalar(0.35 + k.umur * 1.1);
      k.mesh.quaternion.copy(this.kamera.quaternion);
      k.mesh.material.opacity = 1 - k.umur ** 2;
    }
    this.arahkan(b, dt);
    this.selesaiGambar();
  }

  private gerakkanCincin({ lewat, durasi, selesai }: BingkaiSumo) {
    this.cincin.forEach((c, i) => {
      const sejak = (lewat - runtuhPada(i, durasi)) / 1000;
      const getar = !selesai && sejak < 0 && sejak * 1000 > -PERINGATAN;
      const jatuh = Math.max(0, sejak);
      if (jatuh > 0 && !c.ciprat) {
        c.ciprat = true;
        if (jatuh < 0.3) this.guncang = Math.max(this.guncang, 0.6);
        for (let n = 0; n < 60 && jatuh < 0.3; n++) {
          const a = Math.random() * 6.28;
          this.cipratan.sembur(Math.cos(a) * c.tengah, 0.2, Math.sin(a) * c.tengah, Math.cos(a) * 2 + rentang(1), 3 + Math.random() * 3, Math.sin(a) * 2 + rentang(1), 0.1 + Math.random() * 0.14);
        }
      }
      for (const m of c.mesh) m.visible = jatuh < RUNTUH + 0.5;
      c.sudut.forEach((a, k) => {
        // Batunya tidak jatuh serempak.
        const t = Math.max(0, jatuh - ((k * 5) % 7) * 0.03);
        const g = getar && !this.diam ? Math.sin(this.waktu * 46 + k * 2.1) * 0.035 * (1 + (sejak * 1000) / PERINGATAN) : 0;
        alat.position.set(Math.sin(a) * t * 0.5, LANTAI + g - 6 * t * t, Math.cos(a) * t * 0.5);
        alat.rotation.set(Math.sin(k * 3) * t * 0.35, a, Math.cos(k * 5) * t * 0.35);
        alat.updateMatrix();
        for (const m of c.mesh) m.setMatrixAt(k, alat.matrix);
      });
      for (const m of c.mesh) m.instanceMatrix.needsUpdate = true;
      // Yang segera runtuh memerah.
      (c.mesh[0].userData.merah as boolean | undefined) !== getar && this.merahkan(c.mesh[0], getar, i);
    });
  }

  private merahkan(m: InstancedMesh, merah: boolean, i: number) {
    m.userData.merah = merah;
    const w = new Color();
    for (let k = 0; k < m.count; k++) {
      const terang = [1, 0.9, 1.07, 0.96][(k * 7 + i * 3) % 4]!;
      m.setColorAt(k, merah ? w.setRGB(1.25, 0.5, 0.42).multiplyScalar(terang) : w.setScalar(terang));
    }
    m.instanceColor!.needsUpdate = true;
  }

  private hapus(id: string) {
    const t = this.tubuh.get(id)!;
    this.adegan.remove(t.akar);
    t.kaca.geometry.dispose();
    (t.kaca.material as ShaderMaterial).dispose();
    this.tubuh.delete(id);
  }

  private buatTubuh(o: PemainSumo): Tubuh {
    const tokoh = this.gudang.tokoh(o.avatar, o.warna);
    const kaca = bolaKaca(o.warna);
    const akar = new Object3D();
    akar.add(tokoh.akar, kaca);
    this.adegan.add(akar);
    tokoh.akar.rotation.y = Math.PI;
    const t: Tubuh = { avatar: o.avatar, akar, tokoh, kaca, p: new Vector3(), v: new Vector3(), keadaan: 'main', gepeng: 0 };
    if (!o.bola) {
      // Laptop di-refresh: yang sudah jatuh langsung mengapung.
      const a = o.nomor * 2.4;
      t.p.set(Math.sin(a) * APUNG, 0, Math.cos(a) * APUNG);
      t.keadaan = 'apung';
    }
    this.tubuh.set(o.id, t);
    return t;
  }

  private benturkan(k: BingkaiSumo['kena'][number], jari: number) {
    if (k.keras < 120) return;
    const kuat = Math.min(1, k.keras / 650);
    this.guncang = Math.max(this.guncang, kuat * 0.55);
    for (const id of k.antara) { const t = this.tubuh.get(id); if (t) t.gepeng = Math.max(t.gepeng, kuat); }
    const [x, y, z] = [(k.x - PUSAT.x) * S, LANTAI + jari * S, (k.y - PUSAT.y) * S];
    const lama = this.kilat.reduce((a, c) => (c.umur > a.umur ? c : a));
    if (kuat > 0.35) { lama.umur = 0; lama.mesh.position.set(x, y, z); }
    for (let i = 0; i < 3 + kuat * 7; i++) this.cipratan.sembur(x, y, z, rentang(4), 1 + Math.random() * 3, rentang(4), 0.05 + Math.random() * 0.07);
  }

  private gerakkanOrang(o: PemainSumo, b: BingkaiSumo, dt: number) {
    const t = this.tubuh.get(o.id) ?? this.buatTubuh(o);
    const r = b.jari * S;
    const w = this.waktu + o.nomor * 1.3;
    let lari = 0;
    if (o.bola) {
      const { x, y, vx, vy } = o.bola;
      t.p.set((x - PUSAT.x) * S, LANTAI + r, (y - PUSAT.y) * S);
      t.v.set(vx * S, 0, vy * S);
      const laju = Math.hypot(t.v.x, t.v.z);
      lari = Math.min(1, laju / 6);
      // Diam: menghadap kamera supaya wajahnya terlihat.
      hadapkan(t.tokoh.akar, laju > 0.6 ? Math.atan2(-t.v.x, -t.v.z) : Math.PI, 9, dt);
      if (laju > 0.01) t.kaca.rotateOnWorldAxis(sumbu.set(t.v.z / laju, 0, -t.v.x / laju), (laju * dt) / r);
      if (o.juara) { t.p.y += this.diam ? 0 : Math.abs(Math.sin(this.waktu * 6)) * 0.7; hadapkan(t.tokoh.akar, Math.PI, 12, dt); }
    } else if (t.keadaan === 'main') {
      t.keadaan = 'jatuh';
      const jauh = Math.hypot(t.p.x, t.p.z) || 1;
      const laju = Math.max(2.5, Math.hypot(t.v.x, t.v.z));
      t.v.set((t.p.x / jauh) * laju, 2, (t.p.z / jauh) * laju);
    }
    if (t.keadaan === 'jatuh') {
      t.v.y -= 15 * dt;
      t.p.addScaledVector(t.v, dt);
      t.kaca.rotateX(4 * dt);
      if (t.p.y < 0.1) {
        t.keadaan = 'apung';
        for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28; this.cipratan.sembur(t.p.x, 0.1, t.p.z, Math.cos(a) * 2.6, 3.5 + Math.random() * 3, Math.sin(a) * 2.6, 0.1 + Math.random() * 0.15); }
      }
    }
    if (t.keadaan === 'apung') {
      // Hanyut ke luar panggung lalu berputar pelan.
      const jauh = Math.hypot(t.p.x, t.p.z) || 1;
      const ke = 1 + ((APUNG + (o.nomor % 2) * r * 1.6 - jauh) / jauh) * halus(1.6, dt);
      t.p.set(t.p.x * ke, r * 0.25 + Math.sin(w * 1.8) * 0.08, t.p.z * ke);
      hadapkan(t.tokoh.akar, Math.PI, 3, dt);
    }
    t.gepeng *= Math.exp(-7 * dt);
    const g = this.diam ? 0 : Math.sin(t.gepeng * 9) * t.gepeng * 0.22;
    t.akar.position.copy(t.p);
    t.akar.scale.set(1 + g, 1 - g, 1 + g);
    t.kaca.scale.setScalar(r);
    const skala = (r * 1.62) / TINGGI_TOKOH;
    t.tokoh.akar.scale.setScalar(skala);
    t.tokoh.akar.position.y = -r * 0.82 + (lari > 0.1 ? Math.abs(Math.sin(this.waktu * 13)) * lari * r * 0.08 : 0);
    t.tokoh.akar.rotation.x = -lari * 0.16;
    t.tokoh.akar.rotation.z = t.keadaan === 'apung' ? Math.sin(w * 1.4) * 0.12 : 0;
    gerakkanTokoh(t.tokoh, w, { lari, sorak: o.juara || t.keadaan === 'jatuh' ? 1 : 0, sedih: t.keadaan === 'apung' ? 1 : 0 });
    const nomor = pakaiNomor(b.orang.length);
    if (b.selesai && !o.juara) return;
    this.tulis(o.id, t.p.x, t.p.y + r + (nomor ? 0.1 : 0.45), t.p.z, nomor ? String(o.nomor) : o.nama, o.bola ? '' : 'gugur', o.warna);
  }

  private arahkan({ lewat, orang, durasi, selesai }: BingkaiSumo, dt: number) {
    this.guncang *= Math.exp(-6 * dt);
    const buka = this.diam ? 0 : MathUtils.smoothstep(-lewat, 700, 5000);
    let runtuh = 0;
    while (runtuh < CINCIN && lewat >= runtuhPada(runtuh, durasi)) runtuh++;
    // Semua jatuh bersamaan: tidak ada yang dirayakan.
    const juara = selesai && (orang.length === 1 || orang.some((o) => !o.juara)) ? orang.filter((o) => o.juara) : [];
    this.lama = juara.length ? this.lama + dt : 0;
    const satu = juara.length === 1 ? this.tubuh.get(juara[0]!.id) : undefined;
    this.zum += ((satu ? 0.42 : 1 - runtuh * 0.055) - this.zum) * halus(2, dt);
    const tuju = satu?.p ?? sumbu.set(0, LANTAI, 0);
    this.bidik.x += (tuju.x - this.bidik.x) * halus(2.5, dt);
    this.bidik.y += (LANTAI - this.bidik.y) * halus(2.5, dt);
    this.bidik.z += (tuju.z - this.bidik.z) * halus(2.5, dt);
    const tegak = MathUtils.lerp(MathUtils.lerp(0.66, 0.3, buka), 0.42, satu ? Math.min(1, this.lama) : 0);
    const jauh = 23 * this.zum * MathUtils.lerp(1, 0.78, buka);
    const putar = buka * -0.9;
    const goncang = this.diam ? 0 : this.guncang * 0.22;
    this.kamera.position.set(this.bidik.x + Math.sin(putar) * Math.cos(tegak) * jauh + rentang(goncang), this.bidik.y + Math.sin(tegak) * jauh + rentang(goncang), this.bidik.z + Math.cos(putar) * Math.cos(tegak) * jauh);
    this.kamera.lookAt(this.bidik.x, this.bidik.y + (selesai ? 0.6 : 0), this.bidik.z);
    const { clientWidth: wl, clientHeight: hl } = this.wadah;
    // Papan hasil ada di kanan.
    if (selesai) this.kamera.setViewOffset(wl, hl, wl * 0.2, 0, wl, hl);
    else this.kamera.clearViewOffset();
    this.konfeti.perbarui(this.bidik.x, this.bidik.z, this.diam ? 0 : this.lama);
  }
}
