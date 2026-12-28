import { useEffect, type CSSProperties } from 'react';
import { peringkat } from '../core/room';
import { bunyikan } from '../host/suara';
import { Avatar } from '../ui';
import type { PropsHost } from './tipe';
import { pakaiSisaSampai } from './waktu';

/** Bagian layar laptop yang dipakai beberapa game. */

type Pemain = PropsHost<unknown>['pemain'];

export const ukuran = (teks: string) => (teks.length <= 50 ? 'pendek' : teks.length <= 90 ? 'sedang' : 'panjang');

/** `mulaiPada` 0 berarti belum mulai. */
export function Timer({ mulaiPada, durasi }: { mulaiPada: number; durasi: number }) {
  const berjalan = pakaiSisaSampai(mulaiPada ? mulaiPada + durasi : null);
  const sisa = mulaiPada ? Math.min(berjalan, durasi) : durasi;
  const detik = Math.ceil(sisa / 1000);
  useEffect(() => {
    if (mulaiPada && detik > 0 && detik <= 5) bunyikan('detik');
  }, [mulaiPada, detik]);
  return (
    <div className={`timer ${detik <= 5 ? 'genting' : ''}`} role="timer" aria-label={`Sisa ${detik} detik`}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle cx="50" cy="50" r="44" className="timer-rel" />
        <circle cx="50" cy="50" r="44" className="timer-sisa" pathLength={1} style={{ strokeDashoffset: 1 - sisa / durasi } as CSSProperties} />
      </svg>
      <span>{detik}</span>
    </div>
  );
}

/** "3 dari 5": pemain terputus yang belum mengirim tidak ikut dihitung. */
export function hitungSudah(pemain: Pemain, sudah: (id: string) => boolean): string {
  const kirim = pemain.filter((p) => sudah(p.id)).length;
  return `${kirim} dari ${pemain.filter((p) => p.terputusSejak === null || sudah(p.id)).length}`;
}

export function Papan({ pemain, tambah, judul: Judul = 'h3' }: { pemain: Pemain; tambah(id: string): number | undefined; judul?: 'h2' | 'h3' }) {
  return (
    <div className="papan">
      <Judul>Peringkat</Judul>
      <ol>
        {peringkat(pemain).slice(0, 5).map((p) => (
          <li key={p.id} className={p.posisi === 1 && p.skor > 0 ? 'teratas' : ''}>
            <b>{p.posisi}</b>
            <Avatar id={p.avatar} />
            <span className="nama">{p.nama}</span>
            {(tambah(p.id) ?? 0) > 0 && <span className="tambah">+{tambah(p.id)}</span>}
            <strong>{p.skor}</strong>
          </li>
        ))}
      </ol>
    </div>
  );
}
