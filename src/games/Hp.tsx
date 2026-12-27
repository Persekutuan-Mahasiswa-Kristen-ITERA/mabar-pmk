import { useEffect, useState, type ReactNode } from 'react';
import { peringkat } from '../core/room';
import { Galat, IkonBenar } from '../ui';
import type { PropsPemain } from './tipe';

/** Bagian tampilan HP yang dipakai beberapa game. */

/** Kalau layar belum mengakui kiriman selama ini, pemain boleh mengirim ulang. */
const TUNGGU_BUKTI = 4_000;

/** Ketukan sesaat setelah tombol muncul dianggap sisa ketukan ganda. Sama dengan lama animasi `.baru-muncul`. */
export const JEDA_KETUK = 700;

/** Membungkus aksi tombol yang baru muncul, dihitung sejak komponennya dipasang. */
export function pakaiJeda() {
  const [sejak] = useState(() => performance.now());
  return (aksi: () => void) => () => {
    if (performance.now() - sejak > JEDA_KETUK) aksi();
  };
}

/** Kiriman dianggap sampai begitu `bukti` dari layar berubah, bukan begitu server menerimanya. */
export function pakaiKirim(kirim: PropsPemain['kirim'], bukti: string | number | boolean) {
  const [kiriman, setKiriman] = useState<{ bukti: typeof bukti; gagal: boolean } | null>(null);
  const berlaku = kiriman?.bukti === bukti ? kiriman : null;
  const mengirim = berlaku !== null && !berlaku.gagal;

  useEffect(() => {
    if (!mengirim) return;
    const t = setTimeout(() => setKiriman((k) => k && { ...k, gagal: true }), TUNGGU_BUKTI);
    return () => clearTimeout(t);
  }, [mengirim]);

  const kirimkan = async (input: unknown) => {
    if (mengirim) return;
    const ini = { bukti, gagal: false };
    setKiriman(ini);
    try {
      await kirim(input);
    } catch {
      setKiriman((k) => (k === ini ? { ...ini, gagal: true } : k));
    }
  };
  return { mengirim, gagal: berlaku?.gagal ?? false, kirimkan };
}

export function Kepala({ mengirim, detik, children }: { mengirim?: boolean; detik: number; children: ReactNode }) {
  return (
    <p className="kuis-kepala">
      <span role="status">{mengirim ? 'Mengirim…' : children}</span>
      <strong role="timer" aria-label={`Sisa ${detik} detik`} className={detik <= 5 ? 'genting' : ''}>{detik}</strong>
    </p>
  );
}

export const BelumTerkirim = () => <Galat>Belum terkirim. Coba kirim lagi.</Galat>;

export const Terkirim = () => (
  <section className="status-besar" role="status">
    <IkonBenar />
    <h1>Terkirim</h1>
    <p>Tunggu yang lain, lihat layar.</p>
  </section>
);

export const WaktuHabis = () => (
  <section className="status-besar" role="status">
    <h1>Waktu habis</h1>
  </section>
);

export function SkorSaya({ pemain, saya }: Pick<PropsPemain, 'pemain' | 'saya'>) {
  const aku = peringkat(pemain).find((p) => p.id === saya);
  return aku ? <p>Skor {aku.skor}, peringkat {aku.posisi} dari {pemain.length}</p> : null;
}

export const DataRusak = () => <p role="alert">Data game tidak terbaca. Muat ulang halaman ini.</p>;
