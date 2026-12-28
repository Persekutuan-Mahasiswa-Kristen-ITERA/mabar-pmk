import { z } from 'zod';
import { baca, simpan } from '../core/simpanan';
import { Toko } from '../core/toko';

/** Pilihan kualitas gambar 3D di laptop. Diingat browser. */
export type Kualitas = 'tinggi' | 'rendah';
const KUNCI = 'mabar:kualitas';
const storage = () => localStorage;

class TokoKualitas extends Toko<{ kualitas: Kualitas }> {
  constructor() {
    super({ kualitas: baca(storage, KUNCI, z.enum(['tinggi', 'rendah'])) ?? 'tinggi' });
  }

  ganti = (kualitas: Kualitas) => {
    simpan(storage, KUNCI, kualitas);
    this.ubah({ kualitas });
  };
}

export const kualitasGambar = new TokoKualitas();
