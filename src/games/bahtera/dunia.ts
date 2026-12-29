import {
  BackSide, BufferAttribute, CanvasTexture, Color, DataTexture, DataUtils, HalfFloatType, InstancedMesh, LinearFilter, Mesh, MeshBasicMaterial, MeshToonMaterial, Object3D, PlaneGeometry,
  RedFormat, RepeatWrapping, RGFormat, RingGeometry, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector2, type Texture, Vector3, type IUniform,
} from 'three';
import { alang, batu, palem, rumah, semak, tenda, tiangGapura, zaitun } from '../../grafis/benda';
import { bahanToon, pasang, pasangBanyak, type Bentuk } from '../../grafis/toon';
import { BATU, di, GARIS, PANJANG, SAMPEL } from './lintasan';

/** Pemandangan sungai: daratan, air, langit, dan semua yang tidak bergerak. */

const KISI = 4;
const TEPI = 130;
export const MATAHARI = new Vector3(-0.58, 0.62, 0.5).normalize();

const acakTetap = (benih: number) => () => {
  benih = (benih * 1664525 + 1013904223) >>> 0;
  return benih / 2 ** 32;
};
const lembut = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const acakDi = (x: number, z: number) => {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
function derau(x: number, z: number) {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [lembut(0, 1, x - i), lembut(0, 1, z - j)];
  const a = acakDi(i, j) + (acakDi(i + 1, j) - acakDi(i, j)) * u;
  const b = acakDi(i, j + 1) + (acakDi(i + 1, j + 1) - acakDi(i, j + 1)) * u;
  return a + (b - a) * v;
}

/** Jarak ke garis air: negatif di sungai, positif di darat. */
function keAir(x: number, z: number) {
  let hasil = Infinity;
  for (const p of SAMPEL) {
    const d = Math.abs(p.z - z) > hasil + p.lebar + 1 ? Infinity : Math.hypot(p.x - x, p.z - z) - p.lebar;
    if (d < hasil) hasil = d;
  }
  return hasil;
}

function tinggi(x: number, z: number, d: number) {
  if (d < 0) return Math.max(-3, d * 0.45);
  const pantai = Math.min(d, 6) * 0.2;
  const tebing = 11 * lembut(0.52, 0.62, derau(x / 85 + 3, z / 85));
  const bukit = 16 * derau(x / 60, z / 60 + 9) + 5 * derau(x / 21, z / 21);
  return pantai + lembut(5, 13, d) * (1.2 + tebing) + lembut(12, 85, d) * bukit;
}

/** Derau dibaca dari tekstur acak kecil: jauh lebih ringan daripada dihitung di tiap piksel. */
const SISI_DERAU = 256;
function teksturDerau() {
  const acak = acakTetap(11);
  const t = new DataTexture(Uint8Array.from({ length: SISI_DERAU ** 2 * 2 }, () => acak() * 256), SISI_DERAU, SISI_DERAU, RGFormat);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

const DERAU_GLSL = /* glsl */`
  uniform sampler2D uDerau;
  vec2 acak2(vec2 p) { return texture2D(uDerau, (p + 0.5) / 256.0).rg; }
  float derau(vec2 p) { vec2 i = floor(p), f = fract(p); return texture2D(uDerau, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0).r; }
  float awanan(vec2 p) { return derau(p) * 0.55 + derau(p * 2.1 + 4.0) * 0.28 + derau(p * 4.3 + 9.0) * 0.17; }`;

/** Bahan toon biasa (jadi tetap menerima cahaya dan bayangan), tetapi warnanya dihitung dari letaknya di dunia. */
function toonDunia(nama: string, uniforms: Record<string, IUniform>, kepala: string, warna: string) {
  const m = new MeshToonMaterial({ gradientMap: bahanToon.gradientMap });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = `varying vec3 vDunia;\nvarying vec3 vTegak;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvDunia = (modelMatrix * vec4(position, 1.0)).xyz;\nvTegak = normal;')}`;
    s.fragmentShader = `varying vec3 vDunia;\nvarying vec3 vTegak;\n${DERAU_GLSL}\n${kepala}\n${s.fragmentShader.replace('#include <color_fragment>', warna)}`;
  };
  m.customProgramCacheKey = () => nama;
  return m;
}

function daratan(uDerau: IUniform): { tanah: Mesh; peta: DataTexture; asal: Vector2; ukuran: Vector2 } {
  const xs = SAMPEL.map((p) => p.x);
  const zs = SAMPEL.map((p) => p.z);
  const [x0, x1, z0, z1] = [Math.min(...xs) - TEPI, Math.max(...xs) + TEPI, Math.min(...zs) - TEPI, Math.max(...zs) + TEPI];
  const [nx, nz] = [Math.ceil((x1 - x0) / KISI) + 1, Math.ceil((z1 - z0) / KISI) + 1];
  const titik = new Float32Array(nx * nz * 3);
  const jarak = new Uint16Array(nx * nz);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const [x, z, k] = [x0 + i * KISI, z0 + j * KISI, j * nx + i];
      const d = keAir(x, z);
      titik.set([x, tinggi(x, z, d), z], k * 3);
      jarak[k] = DataUtils.toHalfFloat(Math.max(-60, Math.min(60, d)));
    }
  }
  const g = new PlaneGeometry(1, 1, nx - 1, nz - 1);
  g.setAttribute('position', new BufferAttribute(titik, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const tanah = new Mesh(g, toonDunia('tanah', { uDerau }, '', /* glsl */`
    float t = vDunia.y + (derau(vDunia.xz * 0.55) - 0.5) * 0.9;
    float curam = normalize(vTegak).y + (derau(vDunia.xz * 0.35) - 0.5) * 0.16;
    vec3 pasir = t < 0.42 ? vec3(0.66, 0.44, 0.22) : vec3(0.93, 0.71, 0.40);
    vec3 rumput = derau(vDunia.xz * 0.09) > 0.52 ? vec3(0.36, 0.52, 0.13) : vec3(0.47, 0.60, 0.17);
    if (derau(vDunia.xz * 1.3) > 0.8) rumput *= 0.86;
    vec3 lapis = fract((vDunia.y + derau(vDunia.xz * 0.12) * 1.6) * 0.42) > 0.5 ? vec3(0.72, 0.39, 0.20) : vec3(0.84, 0.52, 0.29);
    diffuseColor.rgb = t < 1.35 ? pasir : curam < 0.74 ? lapis : rumput;`));
  tanah.receiveShadow = true;
  // Urutan gambar: benda, tanah, air, langit. Piksel yang sudah tertutup tidak dihitung lagi.
  tanah.renderOrder = 1;
  const peta = new DataTexture(jarak, nx, nz, RedFormat, HalfFloatType);
  peta.minFilter = peta.magFilter = LinearFilter;
  peta.needsUpdate = true;
  return { tanah, peta, asal: new Vector2(x0 - KISI / 2, z0 - KISI / 2), ukuran: new Vector2(nx * KISI, nz * KISI) };
}

function perairan({ peta, asal, ukuran }: ReturnType<typeof daratan>, uWaktu: IUniform<number>, uDerau: IUniform) {
  const m = toonDunia('air', { uWaktu, uDerau, uPeta: { value: peta }, uAsal: { value: asal }, uUkuran: { value: ukuran } }, /* glsl */`
    uniform float uWaktu; uniform sampler2D uPeta; uniform vec2 uAsal; uniform vec2 uUkuran;
    // Jarak ke tepi sel: garis-garis cahaya di permukaan air.
    float jaring(vec2 p) {
      vec2 i = floor(p), f = fract(p); float a = 8.0, b = 8.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 g = vec2(x, y); vec2 o = 0.5 + 0.42 * sin(uWaktu * 0.9 + 6.283 * acak2(i + g));
        float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d;
      }
      return b - a;
    }`, /* glsl */`
    vec2 p = vDunia.xz;
    float tepi = texture2D(uPeta, (p - uAsal) / uUkuran).r;
    float goyang = derau(p * 0.35 + uWaktu * 0.25) - 0.5;
    float d = tepi + goyang * 2.2;
    float jauh = length(vViewPosition);
    diffuseColor.rgb = d > -1.9 ? vec3(0.32, 0.78, 0.70) : d > -5.2 ? vec3(0.10, 0.56, 0.60) : vec3(0.03, 0.36, 0.50);
    // Arus: bercak panjang yang hanyut ke hilir.
    vec2 arus = vec2(p.x * 0.16, p.y * 0.05 + uWaktu * 0.28);
    if (derau(arus * 2.0 + derau(p * 0.12) * 1.5) > 0.66) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.62, 0.66), 0.45);
    float garis = jaring(vec2(p.x * 0.46, p.y * 0.27 + uWaktu * 0.5) + goyang * 0.6);
    float tipis = mix(0.045, 0.0, smoothstep(18.0, 80.0, jauh));
    if (garis < tipis && derau(p * 0.09 + 3.0) > 0.5) diffuseColor.rgb = vec3(0.42, 0.84, 0.82);
    // Buih di tepi: satu garis menempel, satu lagi datang dan pergi.
    float ombak = fract(uWaktu * 0.16 + derau(p * 0.05) * 0.8);
    if (tepi > -0.75 + goyang * 0.8 || abs(tepi + 0.6 + (1.0 - ombak) * 3.4 + goyang) < 0.16 * ombak) diffuseColor.rgb = vec3(1.0, 0.99, 0.94);`);
  m.polygonOffset = true;
  m.polygonOffsetFactor = m.polygonOffsetUnits = 1;
  const air = new Mesh(new PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), m);
  air.receiveShadow = true;
  air.renderOrder = 2;
  return air;
}

function langit(uDerau: IUniform) {
  const m = new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false, uniforms: { uDerau, uMatahari: { value: MATAHARI } },
    vertexShader: 'varying vec3 vArah; void main() { vArah = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      varying vec3 vArah; uniform vec3 uMatahari;
      ${DERAU_GLSL}
      // Sudut melompat dari +180 ke -180 derajat tepat di belakang: kedua sisinya dilebur supaya tidak ada garis.
      float lingkar(float putar, float kali, float geser, float y) {
        float v = awanan(vec2(putar * kali + geser, y));
        float tepi = abs(putar);
        return tepi < 2.6 ? v : mix(v, awanan(vec2((putar - sign(putar) * 6.2831853) * kali + geser, y)), 0.5 * smoothstep(2.6, 3.1415927, tepi));
      }
      void main() {
        vec3 a = normalize(vArah);
        float t = a.y; float putar = atan(a.x, -a.z);
        vec3 w = mix(vec3(1.0, 0.80, 0.50), vec3(0.62, 0.85, 0.86), smoothstep(0.0, 0.17, t));
        w = mix(w, vec3(0.13, 0.46, 0.80), smoothstep(0.12, 0.62, t));
        float m = dot(a, normalize(uMatahari));
        w = mix(w, vec3(1.0, 0.93, 0.70), m > 0.93 ? 0.35 : m > 0.86 ? 0.16 : 0.0);
        if (m > 0.985) w = vec3(1.0, 0.98, 0.86);
        // Awan menggumpal: dasarnya rata, puncaknya bergelombang, terang di sisi matahari.
        for (int i = 0; i < 2; i++) {
          float k = float(i);
          float kali = 3.2 + k * 1.4, geser = k * 7.0, y = t * (9.0 + k * 3.0);
          float dasar = 0.10 + k * 0.17;
          float tubuh = lingkar(putar, kali, geser, y) + lingkar(putar, kali * 0.5, geser * 0.5, k) * 0.75 - max(0.0, t - dasar) * (3.4 - k) - smoothstep(dasar, dasar - 0.05, t) * 0.8;
          if (tubuh > 0.63) {
            float terang = lingkar(putar, kali, geser - 0.22, y + 0.42);
            w = terang < 0.47 ? vec3(1.0, 0.98, 0.93) : terang < 0.56 ? vec3(0.97, 0.88, 0.82) : vec3(0.70, 0.78, 0.89);
          }
        }
        float jauh = 0.035 + 0.075 * lingkar(putar, 4.0, 0.0, 2.0);
        float dekat = 0.012 + 0.055 * lingkar(putar, 7.0, 0.0, 8.0);
        if (t < jauh) w = vec3(0.53, 0.63, 0.74);
        if (t < dekat) w = vec3(0.60, 0.60, 0.56);
        gl_FragColor = vec4(w, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const kubah = new Mesh(new SphereGeometry(900, 48, 24), m);
  kubah.renderOrder = 3;
  kubah.frustumCulled = false;
  return kubah;
}

function kainGapura(teks: string, lebar: number) {
  const c = document.createElement('canvas');
  [c.width, c.height] = [1024, 128];
  const x = c.getContext('2d')!;
  x.fillStyle = '#b3412f';
  x.fillRect(0, 0, 1024, 128);
  x.fillStyle = '#f0cf63';
  x.fillRect(0, 0, 1024, 10);
  x.fillRect(0, 118, 1024, 10);
  x.font = "800 92px 'Oxanium Variable', sans-serif";
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  for (const i of [0.17, 0.5, 0.83]) x.fillText(teks, 1024 * i, 70);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  const g = new PlaneGeometry(lebar, 3, 24, 1);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 1.6 * (1 - (p.getX(i) / (lebar / 2)) ** 2));
  const kain = new Mesh(g, new MeshToonMaterial({ gradientMap: bahanToon.gradientMap, map: t }));
  kain.castShadow = true;
  // Sisi belakangnya bahan tersendiri, supaya tulisannya tidak terbalik.
  const belakang = new Mesh(g, kain.material);
  belakang.rotation.y = Math.PI;
  kain.add(belakang);
  return kain;
}

const letak = (x: number, y: number, z: number, putar: number, skala: number) => {
  const o = new Object3D();
  o.position.set(x, y, z);
  o.rotation.y = putar;
  o.scale.setScalar(skala);
  return o;
};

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
  for (const [kunci, letakan] of isi) {
    const jenis = kunci.split(':')[0]!;
    // Kualitas rendah: tumbuhan dijarangkan, bangunan tetap.
    const pakai = rendah && !['rumah', 'tenda'].includes(jenis) ? letakan.filter((_, i) => i % 2 === 0) : letakan;
    akar.add(pasangBanyak(bentuk[jenis]!, pakai, { garis: !rendah || jenis !== 'alang', bayangan: jenis !== 'alang' && jenis !== 'semak' }));
  }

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

export interface Dunia {
  /** Tekstur bersama, dibuang bersama adegannya. */
  tekstur: Texture[];
  akar: Object3D;
  langit: Object3D;
  waktu: IUniform<number>;
}

export const WARNA_KABUT = new Color('#f2dcb0');

export function buatDunia(rendah: boolean): Dunia {
  const waktu: IUniform<number> = { value: 0 };
  const derauan: IUniform = { value: teksturDerau() };
  const darat = daratan(derauan);
  const akar = new Object3D();
  const kubah = langit(derauan);
  akar.add(darat.tanah, perairan(darat, waktu, derauan), kubah, taburan(rendah));
  // Pemandangan tidak pernah bergerak.
  akar.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = o === kubah; });
  return { akar, langit: kubah, waktu, tekstur: [derauan.value as Texture, darat.peta] };
}
