import { useEffect, useRef, useState } from 'react';
import { Timer } from '../Layar';
import { HitungMundur, JuaraTim, UrutanTim } from '../LayarTim';
import type { PropsHost } from '../tipe';
import type { Arena, KeadaanArena } from './arena';
import { JARAK_FINIS, WAKTU_BALAP, type StateBahtera } from './logika';
import { TIM } from './tipe';

type PropsState = Pick<PropsHost<StateBahtera>, 'state' | 'pemain'>;

const muatArena = () => import('./arena');
/** Phaser cukup besar, jadi diunduh sejak master membuka pengaturan. */
export const siapkanBahtera = () => void muatArena().catch(() => {});

export function BahteraHost({ state, pemain }: PropsState) {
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
          {!selesai && state.langkah === 'siap' && <HitungMundur mulaiPada={state.mulaiPada} aba="Ketuk!" />}
        </div>
        {selesai
          ? <UrutanTim poin={state.hasil.map((h) => h.poin)} skorTim={state.skorTim} />
          : <Timer mulaiPada={state.langkah === 'balap' ? state.mulaiPada : 0} durasi={WAKTU_BALAP} />}
      </div>
    </section>
  );
}

function Lintasan({ state, pemain }: PropsState) {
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

/** Podium per tim. */
export const BahteraJuara = ({ state, pemain }: PropsState) => (
  <JuaraTim tim={state.tim} skorTim={state.skorTim} pemain={pemain} gambar={(t) => <img src={`/sprites/bahtera/${TIM[t]!.gambar}.svg`} alt="" width={260} height={150} />} />
);
