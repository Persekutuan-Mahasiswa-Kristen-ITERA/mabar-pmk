import { Avatar } from '../../ui';
import { TIM } from '../bahtera/tipe';
import { WARNA_TIM } from '../bahtera/warna';
import { buatHost3D } from '../gerak/Host3D';
import type { StateArena } from '../gerak/logika';
import { JuaraTim } from '../LayarTim';
import type { PropsHost } from '../tipe';
import type { LaporanLabirin } from './logika';
import { Lorong, type BingkaiLabirin, type PanelLabirin } from './lorong';
import { UKURAN } from './simulasi';

export { siapkanLabirin } from './lorong';

const AWAK_TERLIHAT = 5;

/** Tampak atas. `aku` digambar paling besar; bola tim lain hanya penanda. */
function Peta({ isi: { peta, tim }, aku }: { isi: PanelLabirin; aku?: number }) {
  const urut = tim.map((_, t) => t).sort((a, b) => Number(a === aku) - Number(b === aku));
  return (
    <svg className="peta-labirin" viewBox={`-0.2 -0.2 ${UKURAN + 0.4} ${UKURAN + 0.4}`} aria-hidden>
      <rect width={UKURAN} height={UKURAN} className="lantai" />
      <rect x={UKURAN - 1} y={UKURAN - 1} width={1} height={1} fill="var(--gold-terang)" />
      <path d={`M${UKURAN - 0.68} ${UKURAN - 0.15}V${UKURAN - 0.85}L${UKURAN - 0.2} ${UKURAN - 0.65}L${UKURAN - 0.68} ${UKURAN - 0.45}`} className="tujuan" />
      <path d={peta.dinding.map(([x1, y1, x2, y2]) => `M${x1} ${y1}L${x2} ${y2}`).join('')} className="dinding" />
      {/* Di peta bersama ukurannya bertingkat, supaya bola yang bertumpuk tetap terlihat semua. */}
      {urut.map((t, i) => <circle key={t} r={aku === undefined ? 0.48 - i * 0.14 : t === aku ? 0.36 : 0.27} fill={WARNA_TIM[t]!.kain} style={{ transform: `translate(${tim[t]!.bola[0]}px, ${tim[t]!.bola[1]}px)` }} />)}
    </svg>
  );
}

function Bilah({ isi }: { isi: PanelLabirin }) {
  return (
    <ul className="bilah-tim">
      {isi.tim.map(({ anggota, finis }, t) => (
        <li key={t} className={`tim-${t}`}>
          <div className="papan-tim">
            <b>{TIM[t]!.nama}</b>
            <span className="awak">
              {anggota.slice(0, AWAK_TERLIHAT).map((a) => <span key={a.id} className={a.putus ? 'putus' : ''} title={a.putus ? 'Terputus' : undefined}><Avatar id={a.avatar} rasa={a.putus ? 'sedih' : 'biasa'} /></span>)}
              {anggota.length > AWAK_TERLIHAT && <span>+{anggota.length - AWAK_TERLIHAT}</span>}
            </span>
          </div>
          <Peta isi={isi} aku={t} />
          {finis !== null && <p className="finis">Sampai! {(finis / 1000).toFixed(1).replace('.', ',')} detik</p>}
        </li>
      ))}
      {isi.tim.length === 3 && <li className="peta-besar"><Peta isi={isi} /></li>}
    </ul>
  );
}

function Info({ isi: { tim } }: { isi: PanelLabirin }) {
  const sisa = Math.min(...tim.map((t) => t.jauh));
  const depan = tim.map((_, t) => t).filter((t) => tim[t]!.jauh === sisa);
  if (tim.some((t) => t.finis !== null)) return <span>Sudah ada yang sampai, cepat susul!</span>;
  return <span>{depan.length === 1 ? `${TIM[depan[0]!]!.nama} paling dekat ke bendera` : 'Cari jalan ke bendera'}</span>;
}

export const LabirinHost = buatHost3D<LaporanLabirin, BingkaiLabirin, PanelLabirin>({
  nama: 'Labirin Kompak',
  ajakan: 'Satu bola untuk satu tim. Tarik ke arah yang sama!',
  buat: (masukan, kabari) => new Lorong(masukan, kabari),
  Info,
  Bilah,
  // Petanya sudah ada di tiap kotak tim, tinggal dibesarkan.
  Denah: () => null,
});

export const LabirinJuara = ({ state, pemain }: Pick<PropsHost<StateArena<LaporanLabirin>>, 'state' | 'pemain'>) => (
  <JuaraTim tim={state.tim ?? []} skorTim={state.skorTim ?? []} pemain={pemain} gambar={(t) => <span className={`bola-tim tim-${t}`} />} />
);
