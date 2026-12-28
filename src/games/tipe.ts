import type { ComponentType } from 'react';
import type { ZodType } from 'zod';
import type { Arah } from '../core/gerak';
import type { Room } from '../core/room';
import type { StatePublik } from '../core/protokol';

export type Tahap = 'ronde' | 'hasil' | 'juara';

/** Waktu selalu dari jam host. `hadir` berisi id pemain yang tersambung atau baru sebentar terputus. */
export interface Konteks {
  kini: number;
  hadir: readonly string[];
}

export type Kejadian<I> =
  | { jenis: 'input'; playerId: string; input: I }
  | { jenis: 'detak' }
  | { jenis: 'lanjut' | 'lewati' | 'akhiri' }
  /** Host sempat berhenti (refresh, putus): waktu ronde dimundurkan sebanyak ini. */
  | { jenis: 'geser'; ms: number }
  /** Dari arena game joystick di laptop. Isinya diperiksa game itu sendiri. */
  | { jenis: 'laporan'; laporan: unknown };

/** Logika game. Murni, tanpa DOM, dan hanya dimuat di laptop. */
export interface LogikaGame<S = unknown, I = unknown, O = unknown> {
  id: string;
  minPemain: number;
  opsiSchema: ZodType<O>;
  inputSchema: ZodType<I>;
  stateSchema: ZodType<S>;
  /** Data umum untuk halaman pengaturan di HP master. */
  infoPengaturan(): unknown;
  /** null kalau pengaturannya tidak bisa dimainkan. */
  init(opsi: O, konteks: Konteks): S | null;
  /** Mengembalikan objek yang sama kalau tidak ada yang berubah. */
  reduce(state: S, kejadian: Kejadian<I>, konteks: Konteks): S;
  tahap(state: S): Tahap;
  roundId(state: S): string;
  skor(state: S): Readonly<Record<string, number>>;
  /** Sisa waktu diberi nama `sisa`: perubahannya saja tidak memicu siaran.
   * Dibaca semua HP: jangan pernah memuat kunci atau rahasia sebelum ronde selesai. */
  publicState(state: S, konteks: Konteks): unknown;
  /** Isi pesan rahasia per pemain, dikirim saat ronde dibuka dan saat pemain masuk lagi. */
  rahasia?(state: S): Readonly<Record<string, unknown>>;
  /** Langkah di dalam satu ronde yang harus langsung terasa di HP, misalnya ganti giliran. */
  langkah?(state: S): string;
}

export interface PropsHost<S> {
  state: S;
  pemain: Room['pemain'];
  /** Arah joystick terkini, null kalau HP-nya tidak memberi kabar selama `basi` ms. */
  gerak(id: string, basi?: number): Arah | null;
  lapor(roundId: string, laporan: unknown): void;
  /** Laptop sedang terputus: arena ikut berhenti, dan waktunya digeser setelah tersambung. */
  jeda: boolean;
}

export interface PropsPengaturan {
  info: unknown;
  mulai(opsi: unknown): void;
  batal(): void;
}

export interface PropsPemain {
  data: unknown;
  /** Isi pesan rahasia ronde ini, null kalau tidak ada atau belum sampai. */
  rahasia: unknown;
  tahap: Tahap;
  roundId: string;
  saya: string;
  pemain: StatePublik['pemain'];
  /** HP dan layar sama-sama tersambung. */
  tersambung: boolean;
  /** Joystick. Hanya berfungsi untuk game yang memasang `gerak` di `player.ts`. */
  gerak: { /** `irama`: jeda kirim di jalur cadangan dalam ms, kalau game punya hitungan kuota sendiri. */ atur(x: number, y: number, irama?: number): void; lepas(): void; jalur: 'menyambung' | 'langsung' | 'cadangan' };
  /** Menolak (reject) kalau tidak terkirim. Sukses belum berarti diterima layar: tunggu buktinya di `data`. */
  kirim(input: unknown): Promise<void>;
}

export interface SisiHost {
  logika: LogikaGame;
  HostView: ComponentType<PropsHost<never>>;
  /** Pengganti podium umum, misalnya untuk game per tim. */
  JuaraView?: ComponentType<Pick<PropsHost<never>, 'state' | 'pemain'>>;
  /** Digambar 3D: laptop menampilkan pilihan kualitas gambar. */
  tigaD?: boolean;
  /** Dipanggil saat master membuka pengaturan, untuk mengunduh bagian yang besar lebih awal. */
  siapkan?(): void;
}

export interface SisiHp {
  Pengaturan: ComponentType<PropsPengaturan>;
  PlayerView: ComponentType<PropsPemain>;
  /** Pengganti layar akhir umum, misalnya untuk game per tim. */
  AkhirView?: ComponentType<Pick<PropsPemain, 'data' | 'saya' | 'pemain'>>;
  /** Tombol Lewati minta konfirmasi, untuk game yang diketuk cepat. */
  yakinLewati?: boolean;
  /** Buka jalur joystick sejak pengaturan. */
  gerak?: boolean;
}
