import { useEffect, useRef, useState } from 'react';
import { bunyikan } from '../../host/suara';
import { Avatar, IkonMahkota } from '../../ui';
import { Timer } from '../Layar';
import type { PropsHost } from '../tipe';
import { pakaiSisaSampai } from '../waktu';
import type { Arena, KeadaanArena } from './arena';
import { JARAK_FINIS, nilaiBalapan, WAKTU_BALAP, type StateBahtera } from './logika';
import { TIM } from './tipe';

const muatArena = () => import('./arena');
/** Phaser cukup besar, jadi diunduh sejak master membuka pengaturan. */
export const siapkanBahtera = () => void muatArena().catch(() => {});

export function BahteraHost({ state, pemain }: PropsHost<StateBahtera>) {
  const selesai = state.tahap === 'hasil';
  return (
    <section className={`kuis balap ${selesai ? 'selesai' : ''}`}>
      <p className="kuis-info">
        <strong>Balapan {state.indeks + 1} dari {state.jumlah}</strong>
        <span>{selesai ? 'Tunggu master melanjutkan.' : 'Ketuk HP secepat mungkin!'}</span>
      </p>
      <div className="balap-isi">
        <div className="arena-bingkai">
          <Lintasan state={state} pemain={pemain} />
          {!selesai && state.langkah === 'siap' && <HitungMundur mulaiPada={state.mulaiPada} />}
        </div>
        {selesai
          ? <Urutan state={state} />
          : <Timer mulaiPada={state.langkah === 'balap' ? state.mulaiPada : 0} durasi={WAKTU_BALAP} />}
      </div>
    </section>
  );
}

function Lintasan({ state, pemain }: PropsHost<StateBahtera>) {
  const wadah = useRef<HTMLDivElement>(null);
  const arena = useRef<Arena | null>(null);
  const [gagal, setGagal] = useState(false);
  const keadaan: KeadaanArena = {
    posisi: state.jarak.map((j) => j / JARAK_FINIS),
    awak: state.tim.map((t) => t.flatMap((id) => pemain.find((p) => p.id === id)?.avatar ?? [])),
    menang: state.tim.map((_, t) => state.tahap === 'hasil' && state.hasil[t]!.urutan === 1 && state.hasil[t]!.poin > 0),
  };
  const terkini = useRef(keadaan);
  useEffect(() => {
    terkini.current = keadaan;
    arena.current?.atur(keadaan);
  });

  useEffect(() => {
    let batal = false;
    muatArena().then(
      ({ buatArena }) => {
        if (!batal && wadah.current) arena.current = buatArena(wadah.current, terkini.current);
      },
    ).catch(() => setGagal(true));
    return () => {
      batal = true;
      arena.current?.tutup();
      arena.current = null;
    };
  }, []);

  if (gagal) {
    return (
      <ul className="arena-cadangan">
        {keadaan.posisi.map((p, t) => <li key={t}>{TIM[t]!.nama} <progress max={1.3} value={Math.min(p, 1.3)} aria-label={TIM[t]!.nama} /></li>)}
      </ul>
    );
  }
  return <div ref={wadah} className="arena" role="img" aria-label={`Balapan ${state.tim.length} bahtera`} />;
}

function HitungMundur({ mulaiPada }: { mulaiPada: number }) {
  const detik = Math.ceil(pakaiSisaSampai(mulaiPada) / 1000);
  useEffect(() => {
    if (detik > 0 && detik <= 3) bunyikan('detik');
  }, [detik]);
  return <p className="hitung-mundur" role="timer"><strong key={detik}>{detik > 0 ? detik : 'Ketuk!'}</strong></p>;
}

function Urutan({ state }: { state: StateBahtera }) {
  const hasil = nilaiBalapan(state.jarak);
  const urut = state.tim.map((_, t) => t).sort((a, b) => hasil[a]!.urutan - hasil[b]!.urutan);
  return (
    <ol className="urutan-tim">
      {urut.map((t) => (
        <li key={t} className={`tim-${t}`}>
          <b>{hasil[t]!.urutan}</b>
          <span className="nama">{TIM[t]!.nama}</span>
          <span className="tambah">+{hasil[t]!.poin}</span>
          <strong>{state.skorTim[t]}</strong>
        </li>
      ))}
    </ol>
  );
}

/** Podium per tim: semua anggota tim juara disebut, bukan hanya tiga nama teratas. */
export function BahteraJuara({ state, pemain }: PropsHost<StateBahtera>) {
  const tertinggi = Math.max(...state.skorTim);
  const juara = state.tim.map((_, t) => t).filter((t) => tertinggi > 0 && state.skorTim[t] === tertinggi);
  const lain = state.tim.map((_, t) => t).filter((t) => !juara.includes(t)).sort((a, b) => state.skorTim[b]! - state.skorTim[a]!);
  const awak = (t: number) => pemain.filter((p) => state.tim[t]!.includes(p.id));
  return (
    <section className={`juara juara-tim ${juara.length > 1 || (juara[0] !== undefined && awak(juara[0]).length > 10) ? 'padat' : ''}`}>
      <h2>{juara.length === 0 ? 'Belum ada yang mendapat poin' : juara.length === 1 ? `${TIM[juara[0]!]!.nama} juara!` : 'Juaranya seri!'}</h2>
      <div className="tim-juara">
        {juara.map((t) => (
          <div key={t}>
            <IkonMahkota />
            <img src={`/sprites/bahtera/${TIM[t]!.gambar}.svg`} alt={TIM[t]!.nama} width={260} height={150} />
            <strong>{state.skorTim[t]}</strong>
            <ul>{awak(t).map((p) => <li key={p.id}><Avatar id={p.avatar} rasa="senang" /> <span className="nama">{p.nama}</span></li>)}</ul>
          </div>
        ))}
      </div>
      {lain.length > 0 && (
        <ol className="lainnya">
          {lain.map((t) => <li key={t}><b>{state.skorTim.filter((n) => n > state.skorTim[t]!).length + 1}</b> <span className="nama">{TIM[t]!.nama}</span> <strong>{state.skorTim[t]}</strong></li>)}
        </ol>
      )}
    </section>
  );
}
