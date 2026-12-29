import { Color, InstancedMesh, MeshBasicMaterial, Object3D, PlaneGeometry, RingGeometry, type IUniform, type Texture } from 'three';
import { acakTetap, daratan, kainGapura, langit, letak, pasangTaburan, perairan, teksturDerau, tinggi, type Dunia } from '../../grafis/alam';
import { alang, batu, palem, rumah, semak, tenda, tiangGapura, zaitun } from '../../grafis/benda';
import { pasang, pasangBanyak, type Bentuk } from '../../grafis/toon';
import { BATU, di, GARIS, PANJANG, SAMPEL } from './lintasan';

/** Pemandangan sungai: daratan, air, langit, dan semua yang tidak bergerak. */

const TEPI = 130;

/** Jarak ke garis air: negatif di sungai, positif di darat. */
function keAir(x: number, z: number) {
  let hasil = Infinity;
  for (const p of SAMPEL) {
    const d = Math.abs(p.z - z) > hasil + p.lebar + 1 ? Infinity : Math.hypot(p.x - x, p.z - z) - p.lebar;
    if (d < hasil) hasil = d;
  }
  return hasil;
}

function taburan(rendah: boolean): Object3D {
  const acak = acakTetap(7);
  const akar = new Object3D();
  const bentuk: Record<string, Bentuk> = { palem: palem(), zaitun: zaitun(), semak: semak(), alang: alang(), batu: batu(), rumah: rumah(), tenda: tenda() };
  const POTONG = 150;
  const isi = new Map<string, Object3D[]>();
  const taruh = (jenis: string, s: number, sisi: number, d: number, skala: number, putar = acak() * 6.28) => {
    const p = di(s);
    const jauh = (p.lebar + d) * sisi;
    const [x, z] = [p.x - p.tz * jauh, p.z + p.tx * jauh];
    // Di sisi dalam kelokan titik ini bisa jatuh ke bagian sungai yang lain.
    const nyata = keAir(x, z);
    if (Math.abs(nyata - d) > 6 || (jenis !== 'alang' && nyata < 1.2)) return;
    const y = tinggi(x, z, nyata);
    const miring = Math.hypot(tinggi(x + 2, z, keAir(x + 2, z)) - y, tinggi(x, z + 2, keAir(x, z + 2)) - y);
    if (miring > (jenis === 'batu' ? 4 : 1.7)) return;
    const kunci = `${jenis}:${Math.floor(s / POTONG)}`;
    isi.set(kunci, [...(isi.get(kunci) ?? []), letak(x, y - 0.15, z, putar, skala)]);
  };
  for (let s = 4; s < PANJANG; s += 6) {
    for (const sisi of [-1, 1]) {
      const r = acak();
      if (r < 0.34) taruh('palem', s, sisi, 4 + acak() * 9, 0.85 + acak() * 0.5);
      if (r > 0.3 && r < 0.62) taruh('alang', s + acak() * 5, sisi, -0.4 + acak() * 1.6, 0.9 + acak() * 0.7);
      if (r > 0.55 && r < 0.8) taruh('batu', s, sisi, 1.6 + acak() * 7, 0.6 + acak() * 0.9);
      if (acak() < 0.55) taruh('semak', s, sisi, 6 + acak() * 16, 0.8 + acak() * 0.9);
      if (acak() < 0.62) taruh('zaitun', s, sisi, 16 + acak() * 40, 1 + acak() * 0.7);
    }
  }
  // Kampung kecil dan perkemahan di beberapa tempat.
  const hadapSungai = (s: number, sisi: number) => { const p = di(s); return Math.atan2(p.tz * sisi, -p.tx * sisi); };
  for (const [s, sisi] of [[60, 1], [250, -1], [450, -1], [640, -1], [815, -1]] as const) {
    for (let i = 0; i < 4; i++) taruh('rumah', s + i * 11, sisi, 14 + (i % 2) * 9, 0.95 + acak() * 0.25, hadapSungai(s, sisi) + (acak() - 0.5) * 0.4);
  }
  for (const [s, sisi] of [[130, -1], [350, -1], [560, -1], [735, -1]] as const) {
    for (let i = 0; i < 3; i++) taruh('tenda', s + i * 8, sisi, 11 + (i % 2) * 6, 0.9 + acak() * 0.3, hadapSungai(s, sisi) + (acak() - 0.5) * 0.7);
  }
  akar.add(pasangTaburan(isi, bentuk, rendah));

  // Batu di tengah sungai: ukurannya harus sama dengan yang ditabrak di simulasi.
  akar.add(pasangBanyak(bentuk.batu!, BATU.map((b, i) => letak(b.x, -0.35, b.z, i * 1.7, b.r / 1.55))));
  const buih = new InstancedMesh(new RingGeometry(0.8, 1.28, 9).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#fffdf2' }), BATU.length);
  BATU.forEach((b, i) => { const o = letak(b.x, 0.03, b.z, i, b.r); o.updateMatrix(); buih.setMatrixAt(i, o.matrix); });
  akar.add(buih);

  for (const [s, teks] of [[GARIS, 'FINIS'], [PANJANG / 2, 'PMK']] as const) {
    const p = di(s);
    const lebar = p.lebar + 1.5;
    const gapura = new Object3D();
    for (const sisi of [-1, 1]) {
      const tiang = pasang(tiangGapura());
      tiang.position.x = sisi * lebar;
      gapura.add(tiang);
    }
    const kain = kainGapura(teks, lebar * 2 - 2);
    kain.position.y = 9;
    gapura.add(kain);
    gapura.position.set(p.x, 0, p.z);
    gapura.rotation.y = Math.atan2(-p.tx, -p.tz);
    akar.add(gapura);
  }
  // Garis kotak-kotak di permukaan air, dilewati tiap putaran.
  const f = di(GARIS);
  const kotak = [];
  for (let i = 0; i < Math.floor(f.lebar - 1); i++) for (const sisi of [-1, 1]) for (const baris of [0, 1]) {
    const [samping, maju] = [(i + 0.5) * 1.1 * sisi, baris * 1.1];
    kotak.push({ o: letak(f.x - f.tz * samping + f.tx * maju, 0.06, f.z + f.tx * samping + f.tz * maju, Math.atan2(-f.tx, -f.tz), 1.1), gelap: (i + baris + (sisi > 0 ? 1 : 0)) % 2 === 0 });
  }
  const ubin = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new MeshBasicMaterial(), kotak.length);
  kotak.forEach(({ o, gelap }, i) => { o.updateMatrix(); ubin.setMatrixAt(i, o.matrix); ubin.setColorAt(i, new Color(gelap ? '#2b1712' : '#fff8e6')); });
  ubin.renderOrder = 3;
  akar.add(ubin);
  return akar;
}

export function buatDunia(rendah: boolean): Dunia {
  const waktu: IUniform<number> = { value: 0 };
  const derauan: IUniform = { value: teksturDerau() };
  const xs = SAMPEL.map((p) => p.x);
  const zs = SAMPEL.map((p) => p.z);
  const darat = daratan(derauan, keAir, [Math.min(...xs) - TEPI, Math.max(...xs) + TEPI, Math.min(...zs) - TEPI, Math.max(...zs) + TEPI]);
  const akar = new Object3D();
  const kubah = langit(derauan);
  akar.add(darat.tanah, perairan(darat, waktu, derauan), kubah, taburan(rendah));
  // Pemandangan tidak pernah bergerak.
  akar.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = o === kubah; });
  return { akar, langit: kubah, waktu, tekstur: [derauan.value as Texture, darat.peta] };
}
