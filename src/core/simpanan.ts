import type { ZodType } from 'zod';

/** Baca JSON dari storage. Isi rusak atau storage diblokir dianggap kosong. */
export function baca<T>(storage: () => Storage, kunci: string, skema: ZodType<T>): T | null {
  try {
    const hasil = skema.safeParse(JSON.parse(storage().getItem(kunci) ?? 'null'));
    return hasil.success ? hasil.data : null;
  } catch {
    return null;
  }
}

export function simpan(storage: () => Storage, kunci: string, nilai: unknown) {
  try {
    storage().setItem(kunci, JSON.stringify(nilai));
  } catch {
    // Mode privat tertentu menolak storage; permainan tetap jalan tanpa pemulihan.
  }
}

export function hapus(storage: () => Storage, kunci: string) {
  try {
    storage().removeItem(kunci);
  } catch {
    // sama seperti di atas
  }
}

export const KUNCI_HOST = 'mabar:host';

/** Dipanggil dari beranda supaya "Buat room" selalu menghasilkan room baru. */
export const lupakanRoom = () => hapus(() => sessionStorage, KUNCI_HOST);
