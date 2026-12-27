import { useSyncExternalStore } from 'react';

/** State di luar React, supaya sesi realtime tidak ikut siklus render. */
export abstract class Toko<T> {
  private pendengar = new Set<() => void>();
  constructor(private nilai: T) {}

  ambil = () => this.nilai;
  langganan = (cb: () => void) => {
    this.pendengar.add(cb);
    return () => this.pendengar.delete(cb);
  };
  protected ubah(sebagian: Partial<T>) {
    this.nilai = { ...this.nilai, ...sebagian };
    for (const cb of [...this.pendengar]) cb();
  }
}

export const pakaiToko = <T,>(toko: Toko<T>) => useSyncExternalStore(toko.langganan, toko.ambil);
