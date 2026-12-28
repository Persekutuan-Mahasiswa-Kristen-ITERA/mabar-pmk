import {
  BackSide, BufferAttribute, BufferGeometry, Color, DataTexture, InstancedMesh, Mesh, MeshToonMaterial, NearestFilter, Object3D, RedFormat,
  ShaderMaterial, UniformsLib, UniformsUtils, type Material, type MeshStandardMaterial, type Texture,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Gaya anime: warna bertingkat tanpa gradasi halus, dan garis tepi gelap di sekeliling bentuk. */

/** Dua batas tegas: bayangan, tengah, terang. */
const tingkat = new DataTexture(new Uint8Array([0, 0, 0, 150, 150, 255, 255, 255]), 8, 1, RedFormat);
tingkat.minFilter = tingkat.magFilter = NearestFilter;
tingkat.needsUpdate = true;

/** Satu bahan untuk semua benda; warnanya menempel di titik sudut supaya jumlah panggilan gambar kecil. */
export const bahanToon = new MeshToonMaterial({ gradientMap: tingkat, vertexColors: true });
export const buatToon = (warna: number) => new MeshToonMaterial({ gradientMap: tingkat, color: warna });

/** Garis tepi: bentuk yang sama digembungkan ke arah luar dan hanya sisi belakangnya yang digambar. */
export const bahanGaris = new ShaderMaterial({
  side: BackSide,
  fog: true,
  uniforms: UniformsUtils.merge([UniformsLib.fog, { uWarna: { value: new Color('#3a2016') }, uTebal: { value: 0.0026 } }]),
  vertexShader: /* glsl */`
    #include <common>
    #include <fog_pars_vertex>
    uniform float uTebal;
    void main() {
      vec4 titik = vec4(position, 1.0);
      vec3 arah = normal;
      #ifdef USE_INSTANCING
        titik = instanceMatrix * titik;
        arah = mat3(instanceMatrix) * arah;
      #endif
      vec4 mvPosition = modelViewMatrix * titik;
      // Tebalnya tetap di layar, tetapi menipis untuk benda yang jauh.
      mvPosition.xyz += normalize(normalMatrix * arah + vec3(1e-5)) * uTebal * clamp(-mvPosition.z, 3.0, 38.0);
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: /* glsl */`
    #include <common>
    #include <fog_pars_fragment>
    uniform vec3 uWarna;
    void main() {
      gl_FragColor = vec4(uWarna, 1.0);
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
});

/** Normal dihaluskan lintas sudut, supaya garisnya tidak putus di tepi yang tajam. */
function geometriGaris(g: BufferGeometry): BufferGeometry {
  const polos = new BufferGeometry();
  polos.setAttribute('position', g.getAttribute('position'));
  if (g.index) polos.setIndex(g.index);
  const hasil = mergeVertices(polos, 1e-3);
  hasil.computeVertexNormals();
  return hasil;
}

export function beriWarna(g: BufferGeometry, warna: Color): BufferGeometry {
  const n = g.getAttribute('position').count;
  const isi = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) warna.toArray(isi, i * 3);
  g.setAttribute('color', new BufferAttribute(isi, 3));
  return g;
}

export interface Bentuk {
  isi: BufferGeometry;
  garis: BufferGeometry;
}

/** Gabungkan beberapa geometri berwarna jadi satu bentuk siap gambar. `tanpaGaris` untuk detail kecil seperti mata. */
export function buatBentuk(bagian: BufferGeometry[], tanpaGaris: BufferGeometry[] = []): Bentuk {
  const rapi = (g: BufferGeometry) => {
    const b = g.index ? g.toNonIndexed() : g;
    for (const nama of Object.keys(b.attributes)) if (!['position', 'normal', 'color'].includes(nama)) b.deleteAttribute(nama);
    return b;
  };
  const pokok = mergeGeometries(bagian.map(rapi));
  const semua = tanpaGaris.length ? mergeGeometries([pokok, ...tanpaGaris.map(rapi)]) : pokok;
  return { isi: mergeVertices(semua), garis: geometriGaris(pokok) };
}

export function pasang(b: Bentuk, bayangan = true): Object3D {
  const o = new Object3D();
  const isi = new Mesh(b.isi, bahanToon);
  isi.castShadow = isi.receiveShadow = bayangan;
  o.add(isi, new Mesh(b.garis, bahanGaris));
  return o;
}

/** Banyak benda yang sama dalam dua panggilan gambar. */
export function pasangBanyak(b: Bentuk, letak: readonly Object3D[], pakai = { garis: true, bayangan: true }): Object3D {
  const o = new Object3D();
  const isi = new InstancedMesh(b.isi, bahanToon, letak.length);
  const garis = new InstancedMesh(b.garis, bahanGaris, letak.length);
  letak.forEach((l, i) => {
    l.updateMatrix();
    isi.setMatrixAt(i, l.matrix);
    garis.setMatrixAt(i, l.matrix);
  });
  isi.castShadow = pakai.bayangan;
  isi.receiveShadow = true;
  o.add(isi);
  if (pakai.garis) o.add(garis);
  return o;
}

/** Potongan model menurut nama bagiannya. Letaknya relatif terhadap akar model. */
export type Model = Record<string, { bagian: { g: BufferGeometry; bahan: string; warna: Color }[]; letak: [number, number, number] }>;

export async function muatModel(nama: string): Promise<Model> {
  const { scene } = await new GLTFLoader().loadAsync(`/3d/${nama}.glb`);
  const model: Model = {};
  for (const akar of scene.children) {
    const bagian: Model[string]['bagian'] = [];
    akar.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const bahan = o.material as MeshStandardMaterial;
      bagian.push({ g: o.geometry as BufferGeometry, bahan: bahan.name, warna: bahan.color });
      bahan.dispose();
    });
    model[akar.name] = { bagian, letak: akar.position.toArray() };
  }
  return model;
}

/** Warnai satu bagian model. `tim` mengganti bahan bernama sama. */
export function bentukModel(model: Model, bagian: string, tim: Color): Bentuk {
  const isi = model[bagian]!.bagian.map(({ g, bahan, warna }) => ({ g: beriWarna(g.clone(), bahan === 'tim' ? tim : warna), muka: bahan.startsWith('muka_') }));
  return buatBentuk(isi.filter((x) => !x.muka).map((x) => x.g), isi.filter((x) => x.muka).map((x) => x.g));
}

/** Kosongkan memori GPU dari semua yang ada di bawah `akar`. Bahan bersama dibiarkan. */
export function buang(akar: Object3D) {
  akar.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    (o.geometry as BufferGeometry).dispose();
    if (o instanceof InstancedMesh) o.dispose();
    for (const b of [o.material].flat() as (Material & { map?: Texture | null })[]) {
      b.map?.dispose();
      b.dispose();
    }
  });
}
