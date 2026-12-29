import { type IUniform, type Object3D, type Texture } from 'three';
import { acakTetap, daratan, langit, letak, pasangTaburan, perairan, teksturDerau, tinggi, type Dunia } from './alam';
import { alang, batu, palem, rumah, semak, tenda, zaitun } from './benda';

/** Teluk kecil dengan kampung di tepinya, terbuka ke laut di kanan belakang. Pusatnya di 0, 0. */

const JARI = 34;
const BATAS = 150;

function keAir(x: number, z: number) {
  const a = Math.atan2(x, -z);
  const teluk = Math.hypot(x, z) - JARI - Math.sin(a * 3 + 0.6) * 3.5 - Math.sin(a * 5) * 1.8;
  // Muara ke laut: alur lurus yang makin lebar.
  const [ux, uz] = [0.8, -0.6];
  const maju = x * ux + z * uz;
  const alur = maju < 0 ? Infinity : Math.abs(x * uz - z * ux) - 9 - maju * 0.16;
  return Math.min(teluk, alur);
}

export function buatTeluk(rendah: boolean): Dunia {
  const waktu: IUniform<number> = { value: 0 };
  const derauan: IUniform = { value: teksturDerau() };
  const darat = daratan(derauan, keAir, [-BATAS, BATAS, -BATAS, BATAS]);
  const acak = acakTetap(23);
  const isi = new Map<string, Object3D[]>();
  const taruh = (jenis: string, a: number, d: number, skala: number, putar = acak() * 6.28) => {
    // Dari pusat ke luar sampai jaraknya ke air sebesar `d`.
    let r = JARI - 8;
    const di = (): [number, number] => [Math.sin(a) * r, -Math.cos(a) * r];
    while (keAir(...di()) < d && r < BATAS - 10) r += 0.7;
    const [x, z] = di();
    const y = tinggi(x, z, keAir(x, z));
    const miring = Math.hypot(tinggi(x + 2, z, keAir(x + 2, z)) - y, tinggi(x, z + 2, keAir(x, z + 2)) - y);
    if (r >= BATAS - 10 || miring > (jenis === 'batu' ? 4 : 1.7)) return;
    // Dikelompokkan per arah, supaya yang di belakang kamera tidak digambar.
    const kunci = `${jenis}:${Math.floor(((a / Math.PI + 1) / 2) * 5)}`;
    isi.set(kunci, [...(isi.get(kunci) ?? []), letak(x, y - 0.15, z, putar, skala)]);
  };
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2 - Math.PI;
    const r = acak();
    if (r < 0.36) taruh('palem', a, 3 + acak() * 10, 0.85 + acak() * 0.5);
    if (r > 0.3 && r < 0.6) taruh('alang', a, -0.4 + acak() * 1.4, 0.9 + acak() * 0.7);
    if (r > 0.55 && r < 0.8) taruh('batu', a, 0.8 + acak() * 6, 0.6 + acak() * 0.9);
    if (acak() < 0.5) taruh('semak', a, 5 + acak() * 18, 0.8 + acak() * 0.9);
    if (acak() < 0.7) taruh('zaitun', a, 15 + acak() * 45, 1 + acak() * 0.7);
  }
  // Pintu bangunan menghadap teluk.
  for (const [a, d, skala] of [[-0.75, 13, 1.1], [-0.5, 20, 1.2], [-0.28, 12, 1], [-0.08, 22, 1.15], [0.12, 13, 1.05], [-1.7, 14, 1], [2.4, 14, 1]] as const) taruh('rumah', a, d, skala, -a);
  for (const [a, d] of [[0.34, 9], [0.5, 13], [-1.15, 10], [-1.32, 15], [-2.3, 10]] as const) taruh('tenda', a, d, 1.05, -a);
  const kubah = langit(derauan);
  const bentuk = { palem: palem(), zaitun: zaitun(), semak: semak(), alang: alang(), batu: batu(), rumah: rumah(), tenda: tenda() };
  const akar = pasangTaburan(isi, bentuk, rendah);
  akar.add(darat.tanah, perairan(darat, waktu, derauan), kubah);
  akar.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = o === kubah; });
  return { akar, langit: kubah, waktu, tekstur: [derauan.value as Texture, darat.peta] };
}
