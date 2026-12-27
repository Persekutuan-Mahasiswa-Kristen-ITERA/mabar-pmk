import type { ComponentType } from 'react';
import type { ZodType } from 'zod';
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
  | { jenis: 'geser'; ms: number };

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
  init(opsi: O): S | null;
  /** Mengembalikan objek yang sama kalau tidak ada yang berubah. */
  reduce(state: S, kejadian: Kejadian<I>, konteks: Konteks): S;
  tahap(state: S): Tahap;
  roundId(state: S): string;
  skor(state: S): Readonly<Record<string, number>>;
  /** Dibaca semua HP: jangan pernah memuat kunci atau rahasia sebelum ronde selesai. */
  publicState(state: S, konteks: Konteks): unknown;
}

export interface PropsHost<S> {
  state: S;
  pemain: Room['pemain'];
}

export interface PropsPengaturan {
  info: unknown;
  mulai(opsi: unknown): void;
  batal(): void;
}

export interface PropsPemain {
  data: unknown;
  tahap: Tahap;
  roundId: string;
  saya: string;
  pemain: StatePublik['pemain'];
  /** Menolak (reject) kalau tidak terkirim. Sukses belum berarti diterima layar: tunggu buktinya di `data`. */
  kirim(input: unknown): Promise<void>;
}

export interface SisiHost {
  logika: LogikaGame;
  HostView: ComponentType<PropsHost<never>>;
}

export interface SisiHp {
  Pengaturan: ComponentType<PropsPengaturan>;
  PlayerView: ComponentType<PropsPemain>;
}
