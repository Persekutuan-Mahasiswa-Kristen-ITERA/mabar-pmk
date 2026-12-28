import { z } from 'zod';
import { baca, simpan } from '../core/simpanan';
import { Toko } from '../core/toko';

/** Efek suara dibuat langsung oleh browser (Web Audio), jadi tidak ada berkas audio yang perlu lisensi. */

/** [frekuensi Hz, mulai detik, lama detik] */
type Nada = readonly [number, number, number];
interface Bunyi {
  bentuk: OscillatorType;
  keras: number;
  nada: readonly Nada[];
}

const BUNYI = {
  gabung: { bentuk: 'triangle', keras: 0.22, nada: [[523, 0, 0.1], [784, 0.08, 0.18]] },
  mulai: { bentuk: 'triangle', keras: 0.28, nada: [[392, 0, 0.12], [523, 0.12, 0.12], [659, 0.24, 0.12], [784, 0.36, 0.35]] },
  ronde: { bentuk: 'triangle', keras: 0.24, nada: [[587, 0, 0.1], [880, 0.1, 0.22]] },
  langkah: { bentuk: 'triangle', keras: 0.24, nada: [[880, 0, 0.3]] },
  detik: { bentuk: 'square', keras: 0.07, nada: [[660, 0, 0.07]] },
  hasil: { bentuk: 'triangle', keras: 0.26, nada: [[523, 0, 0.45], [659, 0.05, 0.45], [784, 0.1, 0.5]] },
  ambil: { bentuk: 'triangle', keras: 0.18, nada: [[988, 0, 0.07], [1319, 0.06, 0.12]] },
  bentur: { bentuk: 'sine', keras: 0.3, nada: [[140, 0, 0.12]] },
  jatuh: { bentuk: 'triangle', keras: 0.24, nada: [[440, 0, 0.12], [330, 0.1, 0.12], [220, 0.2, 0.25]] },
  juara: {
    bentuk: 'triangle', keras: 0.28,
    nada: [[523, 0, 0.14], [523, 0.16, 0.1], [523, 0.28, 0.1], [698, 0.4, 0.3], [880, 0.4, 0.3], [784, 0.72, 0.2], [1047, 0.94, 0.8], [659, 0.94, 0.8], [784, 0.94, 0.8]],
  },
} satisfies Record<string, Bunyi>;
export type NamaBunyi = keyof typeof BUNYI;

const KUNCI = 'mabar:bisu';
/** Detik antara dua bunyi yang sama. */
const JARAK_SAMA = 0.25;
const storage = () => localStorage;

class Suara extends Toko<{ bisu: boolean; /** Browser menahan suara sampai halaman diklik sekali. */ tertahan: boolean }> {
  private ctx: AudioContext | null = null;
  private terakhir = new Map<NamaBunyi, number>();

  constructor() {
    super({ bisu: baca(storage, KUNCI, z.boolean()) ?? false, tertahan: false });
  }

  /** Dipanggil halaman laptop. Mengembalikan pembersihnya. */
  mulai = () => {
    try {
      this.ctx ??= new AudioContext();
    } catch {
      return () => {};
    }
    const { ctx } = this;
    const perbarui = () => this.ubah({ tertahan: ctx.state !== 'running' });
    // Tombol suara mengurus dirinya sendiri; kalau ikut di sini, kliknya terbaca sebagai "matikan".
    const bangunkan = (e: Event) => {
      if (!(e.target instanceof Element && e.target.closest('[data-suara]'))) void ctx.resume().catch(() => {});
    };
    perbarui();
    ctx.addEventListener('statechange', perbarui);
    addEventListener('pointerdown', bangunkan);
    addEventListener('keydown', bangunkan);
    return () => {
      ctx.removeEventListener('statechange', perbarui);
      removeEventListener('pointerdown', bangunkan);
      removeEventListener('keydown', bangunkan);
    };
  };

  ganti = () => {
    const { bisu, tertahan } = this.ambil();
    // Klik pertama pada suara yang tertahan hanya menyalakannya.
    const baru = tertahan && !bisu ? false : !bisu;
    simpan(storage, KUNCI, baru);
    this.ubah({ bisu: baru });
    if (baru) return;
    void this.ctx?.resume().then(() => this.bunyikan('gabung')).catch(() => {});
  };

  bunyikan = (nama: NamaBunyi) => {
    const { ctx } = this;
    if (!ctx || ctx.state !== 'running' || this.ambil().bisu) return;
    // 30 orang masuk serentak cukup terdengar beberapa kali.
    if (ctx.currentTime - (this.terakhir.get(nama) ?? -1) < JARAK_SAMA) return;
    this.terakhir.set(nama, ctx.currentTime);
    const { bentuk, keras, nada }: Bunyi = BUNYI[nama];
    for (const [hz, mulai, lama] of nada) {
      const awal = ctx.currentTime + mulai;
      const osilator = ctx.createOscillator();
      const volume = ctx.createGain();
      osilator.type = bentuk;
      osilator.frequency.value = hz;
      volume.gain.setValueAtTime(0, awal);
      volume.gain.linearRampToValueAtTime(keras, awal + 0.012);
      volume.gain.exponentialRampToValueAtTime(0.001, awal + lama);
      osilator.connect(volume).connect(ctx.destination);
      osilator.start(awal);
      osilator.stop(awal + lama + 0.02);
    }
  };
}

export const suara = new Suara();
export const bunyikan = suara.bunyikan;

/** Ringkasan room yang cukup untuk menentukan bunyi. `ronde` null di luar permainan. */
export interface Tanda {
  pemain: number;
  ronde: { id: string; tahap: 'ronde' | 'hasil' | 'juara'; langkah: string } | null;
}

export function bunyiUntuk(lama: Tanda, baru: Tanda): NamaBunyi | null {
  if (baru.ronde) {
    if (!lama.ronde) return baru.ronde.tahap === 'ronde' ? 'mulai' : null;
    if (baru.ronde.tahap !== lama.ronde.tahap && baru.ronde.tahap !== 'ronde') return baru.ronde.tahap;
    if (baru.ronde.id !== lama.ronde.id) return 'ronde';
    if (baru.ronde.langkah !== lama.ronde.langkah) return 'langkah';
  }
  return baru.pemain > lama.pemain ? 'gabung' : null;
}
