import { Color, Mesh, Object3D } from 'three';
import { AVATAR_ID, type AvatarId } from '../../core/avatar';
import { KAPAL } from './kapal';
import { bentukModel, muatModel, pasang, type Bentuk, type Model } from '../../grafis/toon';

const BAGIAN = ['badan', 'kepala', 'tanganKi', 'tanganKa'] as const;

export interface Tokoh {
  akar: Object3D;
  bagian: Record<(typeof BAGIAN)[number], Object3D>;
}

export class GudangModel {
  private model = new Map<string, Model>();
  private bentuk = new Map<string, Bentuk>();

  async muat() {
    await Promise.all([...AVATAR_ID, ...KAPAL].map(async (n) => this.model.set(n, await muatModel(n))));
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
    const bagian = Object.fromEntries(BAGIAN.map((b) => [b, this.ambil(id, b, tim)])) as Tokoh['bagian'];
    akar.add(...Object.values(bagian));
    return { akar, bagian };
  }

  buang() {
    for (const b of this.bentuk.values()) { b.isi.dispose(); b.garis.dispose(); }
    for (const m of this.model.values()) for (const { bagian } of Object.values(m)) for (const { g } of bagian) g.dispose();
  }
}

/** Bayangan tidak ikut dihitung untuk benda kecil yang selalu di atas geladak gelap. */
export const tanpaBayangan = (o: Object3D) => o.traverse((x) => { if (x instanceof Mesh) x.castShadow = false; });
