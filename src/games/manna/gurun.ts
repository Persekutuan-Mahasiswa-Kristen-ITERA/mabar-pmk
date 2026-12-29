import { BufferAttribute, Mesh, PlaneGeometry, type IUniform, type Object3D, type Texture } from 'three';
import { acakTetap, derau, langit, lembut, letak, pasangTaburan, teksturDerau, toonDunia, type Dunia } from '../../grafis/alam';
import { apiUnggun, batu, gentong, palem, panji, semakKering, tenda } from '../../grafis/benda';
import { LEBAR, TINGGI } from './simulasi';

/** Perkemahan di padang gurun. Lapangannya di tengah, menghadap utara (-z) ke tenda dan gunung batu. */

/** Satuan simulasi ke meter. */
export const S = 1 / 40;
const [PX, PZ] = [(LEBAR * S) / 2, (TINGGI * S) / 2];
const BATAS = 210;
const KISI = 3;

/** Jarak dari tepi lapangan, 0 di dalamnya. */
const keLuar = (x: number, z: number) => Math.hypot(Math.max(0, Math.abs(x) - PX), Math.max(0, Math.abs(z) - PZ));

function tinggiPasir(x: number, z: number) {
  const d = keLuar(x, z);
  // Bukit pasir memanjang, rendah di selatan supaya tidak menutupi kamera.
  const selatan = 1 - 0.8 * lembut(-4, 14, z) * lembut(60, 25, Math.abs(x));
  const punggung = 1 - Math.abs(2 * derau(x / 46 + z / 90 + 4, z / 30) - 1);
  const pasir = lembut(7, 40, d) * (9 * punggung ** 2 + 2.5 * derau(x / 14, z / 14)) * selatan;
  // Gunung batu bertingkat jauh di utara dan di kedua sisi.
  const gunung = lembut(95, 150, d) * lembut(0.42, 0.62, derau(x / 60 + 2, z / 60 + 7)) * lembut(30, -60, z);
  const puncak = 62 * lembut(75, 18, Math.hypot(x + 18, (z + 168) * 1.1));
  return pasir + 26 * gunung + puncak * (0.8 + 0.4 * derau(x / 11, z / 11));
}

function pasir(uDerau: IUniform) {
  const n = Math.round((BATAS * 2) / KISI);
  const g = new PlaneGeometry(BATAS * 2, BATAS * 2, n, n).rotateX(-Math.PI / 2);
  const p = g.getAttribute('position') as BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setY(i, tinggiPasir(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const tanah = new Mesh(g, toonDunia('pasir', { uDerau }, '', /* glsl */`
    vec2 p = vDunia.xz;
    vec2 q = abs(p) - vec2(${PX.toFixed(1)}, ${PZ.toFixed(1)});
    float luar = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) + (derau(p * 0.7) - 0.5) * 1.1;
    float jauh = length(vViewPosition);
    float curam = normalize(vTegak).y + (derau(p * 0.3) - 0.5) * 0.1;
    float bercak = derau(p * 0.16);
    diffuseColor.rgb = bercak > 0.6 ? vec3(0.95, 0.74, 0.42) : bercak > 0.36 ? vec3(0.91, 0.67, 0.35) : vec3(0.86, 0.60, 0.30);
    // Lapangan yang sudah terinjak lebih pucat, dengan pinggir tegas.
    if (luar < 0.0) diffuseColor.rgb = bercak > 0.5 ? vec3(0.98, 0.83, 0.56) : vec3(0.95, 0.78, 0.50);
    if (abs(luar) < 0.16) diffuseColor.rgb = vec3(0.70, 0.44, 0.22);
    // Riak yang ditinggalkan angin, menghilang di kejauhan.
    float riak = fract(p.y * 0.62 + p.x * 0.13 + derau(p * 0.22) * 2.6);
    if (luar > 0.6 && riak < 0.13 * (1.0 - smoothstep(25.0, 90.0, jauh)) && derau(p * 0.4 + 5.0) > 0.35) diffuseColor.rgb *= 0.84;
    // Embun pagi di lapangan.
    if (luar < -0.5 && derau(p * 5.0) > 0.93 && jauh < 60.0) diffuseColor.rgb = vec3(1.0, 0.95, 0.80);
    vec3 lapis = fract((vDunia.y + derau(p * 0.1) * 2.4) * 0.17) > 0.45 ? vec3(0.70, 0.36, 0.21) : vec3(0.83, 0.49, 0.29);
    if (curam < 0.7) diffuseColor.rgb = lapis;`));
  tanah.receiveShadow = true;
  tanah.renderOrder = 1;
  return tanah;
}

export function buatGurun(rendah: boolean): Dunia {
  const derauan: IUniform = { value: teksturDerau() };
  const acak = acakTetap(41);
  const isi = new Map<string, Object3D[]>();
  const taruh = (jenis: string, x: number, z: number, skala: number, putar = acak() * 6.28) => {
    const kunci = `${jenis}:${x < -PX ? 'kiri' : x > PX ? 'kanan' : 'tengah'}`;
    isi.set(kunci, [...(isi.get(kunci) ?? []), letak(x, tinggiPasir(x, z) - 0.1, z, putar, skala)]);
  };
  // Tenda berjajar di utara, sebagian di kiri dan kanan; pintunya menghadap lapangan.
  for (const [x, z, s] of [
    [-14, -15.5, 1.25], [-5.5, -17, 1.4], [4, -15.5, 1.2], [13, -17, 1.4], [-22, -11, 1.2], [22, -11, 1.25], [-24, 0, 1.15], [24.5, 1, 1.2],
    [-10, -26, 1.4], [0, -27, 1.5], [9.5, -26, 1.35], [-21, -23, 1.4], [21, -24, 1.4], [-32, -9, 1.35], [33, -8, 1.4], [-33, 6, 1.2], [34, 8, 1.2],
  ] as const) taruh('tenda', x, z, s, Math.atan2(-x, -z));
  for (const [x, z] of [[-9.8, -13.4], [8.6, -13.4], [-20.5, -4.5], [20.5, -4]] as const) taruh('api', x, z, 1.1);
  for (const [x, z] of [[-11.6, -12.6], [1.2, -13], [10.8, -12.9], [-19.8, 4.5], [20, 5], [16.8, -12.4]] as const) taruh('gentong', x, z, 1.1);
  // Panji di pojok dan sepanjang sisi utara.
  [[-PX - 0.8, -PZ - 0.8], [-8, -PZ - 1.2], [0, -PZ - 1.2], [8, -PZ - 1.2], [PX + 0.8, -PZ - 0.8], [-PX - 0.8, PZ + 0.8], [PX + 0.8, PZ + 0.8]].forEach(([x, z], i) => taruh(`panji${i % 3}`, x!, z!, i > 4 ? 0.7 : 1, 0));
  // Batu kecil menandai pinggir lapangan.
  for (let i = 0; i < 74; i++) {
    const t = (i / 74) * (PX + PZ) * 4;
    const [a, b] = [PX * 2, PZ * 2];
    const [x, z] = t < a ? [t - PX, -PZ] : t < a + b ? [PX, t - a - PZ] : t < 2 * a + b ? [PX - (t - a - b), PZ] : [-PX, PZ - (t - 2 * a - b)];
    taruh('kerikil', x + acak() * 0.3, z + acak() * 0.3, 0.17 + acak() * 0.1);
  }
  for (let i = 0; i < 190; i++) {
    const a = acak() * 6.28;
    const r = 24 + acak() ** 1.5 * 100;
    const [x, z] = [Math.sin(a) * r * 1.15, -Math.cos(a) * r];
    // Di depan kamera tidak boleh ada yang tinggi.
    const depan = z > PZ && Math.abs(x) < 34;
    if (keLuar(x, z) < (depan ? 1.5 : 6) || (z < -9 && z > -31 && Math.abs(x) < 36)) continue;
    const j = acak();
    if (j < 0.42) taruh('semak', x, z, 0.7 + acak() * 0.8);
    else if (j < 0.75) taruh('batu', x, z, (depan ? 0.3 : 0.7) + acak() * (depan ? 0.3 : 1.6));
    else if (!depan) taruh('palem', x, z, 0.9 + acak() * 0.5);
  }
  const kubah = langit(derauan);
  const akar = pasangTaburan(isi, {
    tenda: tenda(), api: apiUnggun(), gentong: gentong(), kerikil: batu(), batu: batu(), semak: semakKering(), palem: palem(),
    panji0: panji('#d8452f'), panji1: panji('#2f7fa8'), panji2: panji('#3f9e5c'),
  }, rendah);
  akar.add(pasir(derauan), kubah);
  akar.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = o === kubah; });
  return { akar, langit: kubah, waktu: { value: 0 }, tekstur: [derauan.value as Texture] };
}
