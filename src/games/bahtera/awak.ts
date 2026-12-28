import { Color, Mesh, Object3D, Sprite, SpriteMaterial, SRGBColorSpace, Texture } from 'three';
import type { AvatarId } from '../../core/avatar';
import { bentukModel, muatModel, pasang, type Bentuk, type Model } from '../../grafis/toon';

/** Karakter 3D yang sudah jadi. Yang belum tampil sebagai papan bergambar avatarnya. */
const BERMODEL: readonly AvatarId[] = ['dombi', 'leo'];
const BAGIAN = ['badan', 'kepala', 'tanganKi', 'tanganKa'] as const;

export interface Tokoh {
  akar: Object3D;
  bagian: Partial<Record<(typeof BAGIAN)[number], Object3D>>;
}

export class GudangModel {
  private model = new Map<string, Model>();
  private bentuk = new Map<string, Bentuk>();
  private papan = new Map<string, SpriteMaterial>();

  async muat() {
    await Promise.all([...BERMODEL, 'bahtera'].map(async (n) => this.model.set(n, await muatModel(n))));
  }

  /** Bentuk dengan warna tim yang sama dipakai bersama. */
  ambil(nama: string, bagian: string, tim: string): Object3D {
    const kunci = `${nama}:${bagian}:${tim}`;
    const model = this.model.get(nama)!;
    let b = this.bentuk.get(kunci);
    if (!b) this.bentuk.set(kunci, (b = bentukModel(model, bagian, new Color(tim))));
    const o = pasang(b);
    o.position.fromArray(model[bagian]!.letak);
    return o;
  }

  tokoh(id: AvatarId, tim: string): Tokoh {
    const akar = new Object3D();
    if (!this.model.has(id)) {
      const s = new Sprite(this.gambar(id));
      s.center.set(0.5, 0.05);
      s.scale.setScalar(1.45);
      akar.add(s);
      return { akar, bagian: {} };
    }
    const bagian = Object.fromEntries(BAGIAN.map((b) => [b, this.ambil(id, b, tim)])) as Tokoh['bagian'];
    akar.add(...Object.values(bagian));
    return { akar, bagian };
  }

  private gambar(id: AvatarId) {
    let m = this.papan.get(id);
    if (m) return m;
    const kanvas = document.createElement('canvas');
    kanvas.width = kanvas.height = 256;
    const t = new Texture(kanvas);
    t.colorSpace = SRGBColorSpace;
    const img = new Image();
    img.onload = () => {
      kanvas.getContext('2d')!.drawImage(img, 0, 0, 256, 256);
      t.needsUpdate = true;
    };
    img.src = `/sprites/${id}/biasa.svg`;
    m = new SpriteMaterial({ map: t, alphaTest: 0.4 });
    this.papan.set(id, m);
    return m;
  }

  buang() {
    for (const b of this.bentuk.values()) { b.isi.dispose(); b.garis.dispose(); }
    for (const m of this.papan.values()) { m.map?.dispose(); m.dispose(); }
    for (const m of this.model.values()) for (const { bagian } of Object.values(m)) for (const { g } of bagian) g.dispose();
  }
}

/** Bayangan tidak ikut dihitung untuk benda kecil yang selalu di atas geladak gelap. */
export const tanpaBayangan = (o: Object3D) => o.traverse((x) => { if (x instanceof Mesh) x.castShadow = false; });
