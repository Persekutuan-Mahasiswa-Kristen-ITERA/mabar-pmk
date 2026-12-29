import { useEffect, type ReactNode } from 'react';
import { bunyikan } from '../host/suara';
import { Dermaga3D } from '../host/Dermaga3D';
import { Avatar, IkonMahkota } from '../ui';
import { TIM } from './bahtera/tipe';
import { WARNA_TIM } from './bahtera/warna';
import type { PropsHost } from './tipe';
import { pakaiSisaSampai } from './waktu';

/** Bagian layar laptop untuk game per tim dan game berarena. */

export function HitungMundur({ mulaiPada, aba = 'Mulai!' }: { mulaiPada: number; aba?: string }) {
  const detik = Math.ceil(pakaiSisaSampai(mulaiPada) / 1000);
  useEffect(() => {
    if (detik > 0 && detik <= 3) bunyikan('detik');
  }, [detik]);
  return <p className="hitung-mundur" role="timer"><strong key={detik}>{detik > 0 ? detik : aba}</strong></p>;
}

const urutan = (nilai: readonly number[], t: number) => nilai.filter((n) => n > nilai[t]!).length + 1;

export function UrutanTim({ poin, skorTim }: { poin: readonly number[]; skorTim: readonly number[] }) {
  return (
    <ol className="urutan-tim">
      {poin.map((_, t) => t).sort((a, b) => poin[b]! - poin[a]!).map((t) => (
        <li key={t} className={`tim-${t}`}>
          <b>{urutan(poin, t)}</b>
          <span className="nama">{TIM[t]!.nama}</span>
          <span className="tambah">+{poin[t]}</span>
          <strong>{skorTim[t]}</strong>
        </li>
      ))}
    </ol>
  );
}

/** Podium per tim: semua anggota tim juara disebut, bukan hanya tiga nama teratas. */
export function JuaraTim({ tim, skorTim, pemain, gambar }: { tim: readonly string[][]; skorTim: readonly number[]; pemain: PropsHost<unknown>['pemain']; gambar(t: number): ReactNode }) {
  const tertinggi = Math.max(...skorTim);
  const juara = tim.map((_, t) => t).filter((t) => tertinggi > 0 && skorTim[t] === tertinggi);
  const lain = tim.map((_, t) => t).filter((t) => !juara.includes(t)).sort((a, b) => skorTim[b]! - skorTim[a]!);
  const awak = (t: number) => pemain.filter((p) => tim[t]!.includes(p.id));
  return (
    <section className={`juara juara-tim panggung ${juara.length > 1 || (juara[0] !== undefined && awak(juara[0]).length > 10) ? 'padat' : ''}`}>
      <h2>{juara.length === 0 ? 'Belum ada yang mendapat poin' : juara.length === 1 ? `${TIM[juara[0]!]!.nama} juara!` : 'Juaranya seri!'}</h2>
      {juara.length > 0 && <p className="skor-juara">{juara.length > 1 && `${juara.map((t) => TIM[t]!.nama).join(' dan ')}, `}{tertinggi} poin</p>}
      <Dermaga3D
        orang={juara.flatMap((t) => awak(t).map((p) => ({ id: p.id, nama: p.nama, avatar: p.avatar, warna: WARNA_TIM[t]!.kain, sorak: true })))}
        tutupKiri={0} pesta={juara.length > 0}
      >
      <div className="tim-juara">
        {juara.map((t) => (
          <div key={t}>
            <IkonMahkota />
            {gambar(t)}
            <strong>{skorTim[t]}</strong>
            <ul>{awak(t).map((p) => <li key={p.id}><Avatar id={p.avatar} rasa="senang" /> <span className="nama">{p.nama}</span></li>)}</ul>
          </div>
        ))}
      </div>
      </Dermaga3D>
      {lain.length > 0 && (
        <ol className="lainnya">
          {lain.map((t) => <li key={t}><b>{urutan(skorTim, t)}</b> <span className="nama">{TIM[t]!.nama}</span> <strong>{skorTim[t]}</strong></li>)}
        </ol>
      )}
    </section>
  );
}
