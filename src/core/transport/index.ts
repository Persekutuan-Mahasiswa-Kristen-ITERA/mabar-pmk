import type { PesanHost, PesanHp } from '../protokol';
import { TransportAntarTab } from './antar-tab';
import { TransportSupabase } from './supabase';

export type StatusSambungan = 'tersambung' | 'putus';

/** `Kirim` adalah pesan milik sisi ini; yang diterima masih mentah dan wajib divalidasi. */
export interface Transport<Kirim> {
  send(pesan: Kirim): Promise<void>;
  /** Host ke satu pemain saja. */
  sendRahasia(token: string, pesan: PesanHost): Promise<void>;
  onMessage(cb: (mentah: unknown) => void): () => void;
  /** Daftar id yang sedang hadir. Id host diawali `host:`. */
  onHadir(cb: (ids: ReadonlySet<string>) => void): () => void;
  onStatus(cb: (status: StatusSambungan) => void): () => void;
  close(): void;
}

export interface OpsiTransport {
  peran: 'host' | 'hp';
  kode: string;
  id: string;
  /** HP mendengarkan kanal rahasia dengan nama ini. */
  token?: string;
}

export const AWALAN_HOST = 'host:';

export function buatTransport(opsi: OpsiTransport & { peran: 'host' }): Transport<PesanHost>;
export function buatTransport(opsi: OpsiTransport & { peran: 'hp' }): Transport<PesanHp>;
export function buatTransport(opsi: OpsiTransport): Transport<PesanHost> | Transport<PesanHp> {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const kunci = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (url && kunci) return new TransportSupabase(opsi, url, kunci);
  // Tanpa .env saat pengembangan: pesan hanya jalan antar-tab di satu browser.
  if (import.meta.env.DEV) return new TransportAntarTab(opsi);
  throw new Error('VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY belum diisi.');
}
