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
  emas: { bentuk: 'triangle', keras: 0.2, nada: [[988, 0, 0.07], [1319, 0.06, 0.08], [1760, 0.13, 0.08], [2093, 0.2, 0.25]] },
  bentur: { bentuk: 'sine', keras: 0.3, nada: [[140, 0, 0.12]] },
  jatuh: { bentuk: 'triangle', keras: 0.24, nada: [[440, 0, 0.12], [330, 0.1, 0.12], [220, 0.2, 0.25]] },
  angin: { bentuk: 'sawtooth', keras: 0.07, nada: [[330, 0, 0.12], [494, 0.08, 0.14], [740, 0.17, 0.35]] },
  ombak: { bentuk: 'sine', keras: 0.3, nada: [[90, 0, 0.5], [130, 0.12, 0.5], [180, 0.28, 0.4]] },
  pelindung: { bentuk: 'triangle', keras: 0.2, nada: [[659, 0, 0.3], [988, 0.07, 0.4]] },
  jala: { bentuk: 'triangle', keras: 0.22, nada: [[523, 0, 0.08], [392, 0.07, 0.08], [262, 0.14, 0.2]] },
  kabut: { bentuk: 'sine', keras: 0.24, nada: [[220, 0, 0.7], [277, 0.1, 0.7], [330, 0.2, 0.7]] },
  kail: { bentuk: 'triangle', keras: 0.22, nada: [[440, 0, 0.06], [587, 0.06, 0.06], [784, 0.12, 0.06], [1047, 0.18, 0.2]] },
  runtuh: { bentuk: 'sawtooth', keras: 0.12, nada: [[82, 0, 0.3], [62, 0.12, 0.35], [49, 0.28, 0.4]] },
  ikan: { bentuk: 'sine', keras: 0.32, nada: [[165, 0, 0.35], [247, 0.18, 0.35], [330, 0.36, 0.5]] },
  terjala: { bentuk: 'triangle', keras: 0.26, nada: [[330, 0, 0.1], [262, 0.09, 0.1], [165, 0.18, 0.35]] },
  tangkis: { bentuk: 'triangle', keras: 0.24, nada: [[1319, 0, 0.1], [1760, 0.05, 0.25]] },
  terhempas: { bentuk: 'triangle', keras: 0.26, nada: [[392, 0, 0.12], [294, 0.1, 0.12], [196, 0.2, 0.3]] },
  finis: { bentuk: 'triangle', keras: 0.28, nada: [[784, 0, 0.12], [988, 0.12, 0.12], [1175, 0.24, 0.4], [784, 0.24, 0.4]] },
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

  private air: { sumber: AudioBufferSourceNode; volume: GainNode } | null = null;

  /** Gemericik air terus-menerus: derau yang disaring. null mematikannya. */
  aturAir = (kuat: number | null) => {
    const { ctx } = this;
    const hidup = kuat !== null && ctx?.state === 'running' && !this.ambil().bisu;
    if (!hidup) {
      this.air?.sumber.stop();
      this.air = null;
      return;
    }
    if (!this.air) {
      const isi = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const data = isi.getChannelData(0);
      let n = 0;
      // Derau yang diredam, dengan naik-turun perlahan yang habis tepat di sambungannya.
      for (let i = 0; i < data.length; i++) data[i] = (n = n * 0.94 + (Math.random() * 2 - 1) * 0.06) * (0.75 + 0.25 * Math.cos((i / data.length) * Math.PI * 6)) * 3;
      const [sumber, saring, volume] = [ctx.createBufferSource(), ctx.createBiquadFilter(), ctx.createGain()];
      Object.assign(sumber, { buffer: isi, loop: true });
      saring.type = 'bandpass';
      saring.frequency.value = 620;
      saring.Q.value = 0.5;
      volume.gain.value = 0;
      sumber.connect(saring).connect(volume).connect(ctx.destination);
      sumber.start();
      this.air = { sumber, volume };
    }
    this.air.volume.gain.setTargetAtTime(kuat * 0.16, ctx.currentTime, 0.4);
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
