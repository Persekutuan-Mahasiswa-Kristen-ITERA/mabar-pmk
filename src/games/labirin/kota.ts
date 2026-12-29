import { BufferAttribute, Mesh, Object3D, PlaneGeometry, type IUniform, type Texture } from 'three';
import { acakTetap, derau, langit, lembut, letak, pasangTaburan, teksturDerau, toonDunia, type Dunia } from '../../grafis/alam';
import { batu, gentong, palem, panji, pilar, rumah, semak, tembok, tenda, zaitun } from '../../grafis/benda';
import { pasangBanyak } from '../../grafis/toon';
import { acakBenih } from '../gerak/acak';
import { UKURAN, type Labirin } from './simulasi';

/** Kota batu pasir. Tiap tim punya labirin sendiri dengan jalan yang sama; tujuannya di pojok kanan depan. */

/** Lebar satu petak dalam meter. */
export const S = 3.4;
export const TEBAL = 0.42;
const TINGGI_TEMBOK = 0.95;
const L = UKURAN * S;
const [JARAK_X, JARAK_Z] = [40, 48];
const BATAS = 220;
const KISI = 4;

/** Titik tengah labirin tiap tim. */
export const PUSAT = ([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([x, z]) => [(x * JARAK_X) / 2, (z * JARAK_Z) / 2] as const);
/** Dari satuan petak ke letak di dunia. */
export const X = (t: number, x: number) => PUSAT[t]![0] - L / 2 + x * S;
export const Z = (t: number, y: number) => PUSAT[t]![1] - L / 2 + y * S;

const keKota = (x: number, z: number) => Math.hypot(Math.max(0, Math.abs(x) - 48), Math.max(0, Math.abs(z) - 52));
const tinggiTanah = (x: number, z: number) => {
  const d = keKota(x, z);
  return lembut(18, 110, d) * (30 * derau(x / 55 + 2, z / 55 + 6) + 7 * derau(x / 18, z / 18));
};

function tanah(uDerau: IUniform) {
  const n = (BATAS * 2) / KISI;
  const g = new PlaneGeometry(BATAS * 2, BATAS * 2, n, n).rotateX(-Math.PI / 2);
  const p = g.getAttribute('position') as BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setY(i, tinggiTanah(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const m = new Mesh(g, toonDunia('kota', { uDerau }, '', /* glsl */`
    vec2 p = vDunia.xz;
    vec2 q = abs(abs(p) - vec2(${(JARAK_X / 2).toFixed(1)}, ${(JARAK_Z / 2).toFixed(1)})) - ${(L / 2).toFixed(2)};
    float luar = max(q.x, q.y);
    float bercak = derau(p * 0.2);
    if (luar < 0.0) {
      // Lantai batu bersusun selang-seling, warnanya berbeda tipis per ubin.
      vec2 u = p / vec2(1.7, 0.85);
      u.x += mod(floor(u.y), 2.0) * 0.5;
      vec2 f = fract(u);
      float acak = acak2(floor(u) + 128.0).r;
      diffuseColor.rgb = acak > 0.66 ? vec3(0.93, 0.76, 0.52) : acak > 0.3 ? vec3(0.89, 0.70, 0.46) : vec3(0.83, 0.63, 0.40);
      if (min(f.x, 1.0 - f.x) < 0.018 || min(f.y, 1.0 - f.y) < 0.036) diffuseColor.rgb = vec3(0.67, 0.47, 0.28);
    } else {
      diffuseColor.rgb = bercak > 0.55 ? vec3(0.90, 0.68, 0.40) : vec3(0.84, 0.60, 0.33);
      if (derau(p * 1.4) > 0.8) diffuseColor.rgb *= 0.9;
      if (vDunia.y > 0.6) diffuseColor.rgb = bercak > 0.5 ? vec3(0.50, 0.60, 0.20) : vec3(0.62, 0.66, 0.28);
      if (normalize(vTegak).y < 0.8) diffuseColor.rgb = vec3(0.78, 0.48, 0.28);
    }`));
  m.receiveShadow = true;
  m.renderOrder = 1;
  return m;
}

export function buatKota(rendah: boolean): Dunia {
  const derauan: IUniform = { value: teksturDerau() };
  const acak = acakTetap(23);
  const isi = new Map<string, Object3D[]>();
  const taruh = (jenis: string, x: number, z: number, skala: number, putar = acak() * 6.28) => {
    const kunci = `${jenis}:${x < 0 ? 'kiri' : 'kanan'}:${z < 0 ? 'utara' : 'selatan'}`;
    isi.set(kunci, [...(isi.get(kunci) ?? []), letak(x, tinggiTanah(x, z) - 0.05, z, putar, skala)]);
  };
  const seperempat = () => (Math.floor(acak() * 4) * Math.PI) / 2;
  for (const [cx, cz] of PUSAT) {
    // Sisi selatan dibiarkan rendah, karena kamera ada di sana.
    for (let i = 0; i < 5; i++) taruh('rumah', cx - 14 + i * 7, cz - L / 2 - 4.8 - (i % 2) * 0.7, 0.92, 0);
    for (let i = 0; i < 4; i++) taruh('rumah', cx + (cx < 0 ? -1 : 1) * (L / 2 + 5), cz - 11.5 + i * 7.4, 0.95, cx < 0 ? Math.PI / 2 : -Math.PI / 2);
    // Di antara dua labirin hanya yang rendah: pohon di sini menutupi bola yang lewat di pinggir.
    for (let i = 0; i < 6; i++) taruh(i % 2 ? 'gentong' : 'semak', cx + (cx < 0 ? 1 : -1) * (L / 2 + 2 + acak() * 1.4), cz - 13 + i * 5 + acak() * 2, 0.9 + acak() * 0.3);
    for (let i = 0; i < 7; i++) taruh(i % 3 ? 'gentong' : 'semak', cx - 14 + i * 4.7 + acak() * 2, cz + L / 2 + 1.5 + acak() * 1.5, 0.9);
    for (const x of [-12, -6]) taruh('tenda', cx + x, cz + L / 2 + 5.6, 0.62, 0);
    for (const [i, x] of [-17.5, -10.5, -3.5, 3.5, 10.5].entries()) taruh(`panji${i % 2}`, cx + x, cz - L / 2 - 1.1, 0.9, 0);
  }
  for (let i = 0; i < 300; i++) {
    const [x, z] = [(acak() - 0.5) * 250, (acak() - 0.5) * 250];
    const d = keKota(x, z);
    if (d < 5) continue;
    if (d < 30 && i % 5 < 3) taruh('rumah', Math.round(x / 9) * 9, Math.round(z / 9) * 9, 0.95 + acak() * 0.4, seperempat());
    else taruh((['palem', 'zaitun', 'semak', 'batu'] as const)[i % 4]!, x, z, 0.8 + acak() * 0.8);
  }
  const kubah = langit(derauan);
  const akar = pasangTaburan(isi, {
    rumah: rumah(), palem: palem(), zaitun: zaitun(), semak: semak(), batu: batu(), gentong: gentong(), tenda: tenda(), panji0: panji('#b3412f'), panji1: panji('#2f7fa8'),
  }, rendah);
  akar.add(tanah(derauan), kubah);
  akar.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = o === kubah; });
  return { akar, langit: kubah, waktu: { value: 0 }, tekstur: [derauan.value as Texture] };
}

/** Tembok dan pilar satu ronde, untuk semua tim. Dibuang dengan `buang` saat rondenya ganti. */
export function bangunLabirin({ dinding }: Labirin, tim: number, benih: number): Object3D {
  const akar = new Object3D();
  const badan = tembok(S, TINGGI_TEMBOK, TEBAL);
  const tiang = (['polos', 'lentera', 'pot'] as const).map((h) => pilar(TINGGI_TEMBOK, TEBAL + 0.2, h));
  for (let t = 0; t < tim; t++) {
    const acak = acakBenih(benih + 1);
    const ruas: Object3D[] = [];
    const titik = new Map<string, readonly [number, number]>();
    for (const [x1, y1, x2, y2] of dinding) {
      const n = Math.max(x2 - x1, y2 - y1);
      const [ux, uy] = [(x2 - x1) / n, (y2 - y1) / n];
      for (let i = 0; i <= n; i++) {
        const [x, y] = [x1 + ux * i, y1 + uy * i];
        titik.set(`${x}:${y}`, [x, y]);
        if (i < n) ruas.push(letak(X(t, x + ux / 2), 0, Z(t, y + uy / 2), uy ? Math.PI / 2 : 0, 1));
      }
    }
    const pilih: Object3D[][] = [[], [], []];
    for (const [x, y] of titik.values()) {
      const a = acak();
      pilih[a < 0.7 ? 0 : a < 0.87 ? 1 : 2]!.push(letak(X(t, x), 0, Z(t, y), 0, 1));
    }
    akar.add(pasangBanyak(badan, ruas), ...pilih.flatMap((l, i) => (l.length ? [pasangBanyak(tiang[i]!, l)] : [])));
  }
  return akar;
}
