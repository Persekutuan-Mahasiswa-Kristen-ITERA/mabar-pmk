/** Daftar callback kecil yang dipakai semua transport. */
export class Pendengar<T> {
  private daftar = new Set<(nilai: T) => void>();

  tambah(cb: (nilai: T) => void): () => void {
    this.daftar.add(cb);
    return () => this.daftar.delete(cb);
  }
  panggil(nilai: T) {
    for (const cb of [...this.daftar]) cb(nilai);
  }
  kosongkan() {
    this.daftar.clear();
  }
}
