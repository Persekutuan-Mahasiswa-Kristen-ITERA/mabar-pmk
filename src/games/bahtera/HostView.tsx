import { useEffect, useRef, useState } from 'react';
import { pakaiToko } from '../../core/toko';
import { kualitasGambar } from '../../grafis/kualitas';
import { Avatar } from '../../ui';
import { HitungMundur, JuaraTim, UrutanTim } from '../LayarTim';
import type { PropsHost } from '../tipe';
import { pakaiSisaSampai } from '../waktu';
import { Balapan, type Kabar } from './balapan';
import { IkonItem } from './IkonItem';
import { NAMA_ITEM } from './item';
import { FINIS, MULAI, SAMPEL } from './lintasan';
import type { StateBahtera } from './logika';
import { TIM } from './tipe';
import { WARNA_TIM } from './warna';

export { siapkanBahtera } from './balapan';

export function BahteraHost(props: PropsHost<StateBahtera>) {
  const { state, pemain } = props;
  const wadah = useRef<HTMLDivElement>(null);
  const terkini = useRef(props);
  useEffect(() => { terkini.current = props; });
  const balapan = useRef<Balapan | null>(null);
  const [kabar, setKabar] = useState<Kabar | null>(null);
  const [gambar, setGambar] = useState<'memuat' | 'siap' | 'gagal'>('memuat');
  const { kualitas } = pakaiToko(kualitasGambar);

  useEffect(() => {
    const b = new Balapan(() => terkini.current, setKabar);
    balapan.current = b;
    return () => b.tutup();
  }, []);
  useEffect(() => {
    let batal = false;
    setGambar('memuat');
    balapan.current!.pasangAdegan(wadah.current!, kualitas).then(() => !batal && setGambar('siap'), () => !batal && setGambar('gagal'));
    return () => { batal = true; };
  }, [kualitas]);

  const selesai = state.tahap === 'hasil';
  const nama = (id: string) => pemain.find((p) => p.id === id);
  return (
    <section className="adegan" data-tim={selesai ? 1 : state.tim.length}>
      <div ref={wadah} className="adegan-kanvas" role="img" aria-label={`Balapan ${state.tim.length} bahtera`} />
      {gambar === 'memuat' && <p className="adegan-pesan" role="status">Menyiapkan sungai…</p>}
      {gambar === 'gagal' && <p className="adegan-pesan gagal" role="alert">Gambar 3D tidak bisa tampil di laptop ini. Balapan tetap jalan, ikuti lewat peta.</p>}
      {!selesai && <ul className="bilah-tim">
        {state.tim.map((anggota, t) => {
          const b = kabar?.bahtera[t];
          const nakhoda = nama(state.nakhoda[t]!);
          const pendayung = anggota.length - 1;
          return (
            <li key={t} className={`tim-${t}`}>
              {state.langkah !== 'siap' && b && <strong className="posisi" key={b.posisi} aria-label={`Posisi ${b.posisi}`}>{b.posisi}</strong>}
              <div className="papan-tim">
                <b>{TIM[t]!.nama}</b>
                {nakhoda && <span className="nakhoda"><Avatar id={nakhoda.avatar} /> <span className="nama">{nakhoda.nama}</span></span>}
                <span className="pendayung">{pendayung ? `${pendayung} pendayung` : 'berlayar sendiri'}</span>
              </div>
              {b?.item && <p className="item-tim" key={b.item}><IkonItem item={b.item} /> <span>{NAMA_ITEM[b.item]}</span></p>}
              {b && (b.finis !== null
                ? <p className="finis">Finis! {b.finis.toFixed(1).replace('.', ',')} detik</p>
                : state.langkah !== 'siap' && <div className="tenaga" role="meter" aria-label="Tenaga" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(b.tenaga * 100)}><i style={{ transform: `scaleX(${b.tenaga})` }} /></div>)}
            </li>
          );
        })}
      </ul>}
      {!selesai && state.langkah !== 'siap' && <Peta kabar={kabar} rebah={state.tim.length === 3} />}
      {!selesai && state.langkah === 'siap' && <HitungMundur mulaiPada={state.mulaiPada} aba="Dayung!" />}
      {!selesai && state.langkah === 'akhir' && <SisaAkhir sampai={state.tutupPada} />}
      {!selesai && <p className="nomor-balapan">Balapan {state.indeks + 1} dari {state.jumlah}</p>}
      {!selesai && kabar?.tersendat && kualitas === 'tinggi' && (
        <p className="tawar-rendah" role="status">Gambarnya tersendat. <button className="tombol" onClick={() => kualitasGambar.ganti('rendah')}>Pakai kualitas rendah</button></p>
      )}
      {selesai && (
        <div className="hasil-balap">
          <h2>{TIM[state.hasil.findIndex((h) => h.urutan === 1)]!.nama} menang!</h2>
          <UrutanTim poin={state.hasil.map((h) => h.poin)} skorTim={state.skorTim} />
          <p>Tunggu master melanjutkan.</p>
        </div>
      )}
    </section>
  );
}

function SisaAkhir({ sampai }: { sampai: number }) {
  return <p className="sisa-akhir" role="timer">Ditutup dalam <strong>{Math.ceil(pakaiSisaSampai(sampai) / 1000)}</strong></p>;
}

const JALUR = SAMPEL.filter((_, i) => i * 2 >= MULAI && i * 2 <= FINIS && i % 5 === 0).map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(0)} ${p.z.toFixed(0)}`).join('');
const [AWAL, AKHIR] = [SAMPEL[MULAI / 2]!, SAMPEL[FINIS / 2]!];

/** `rebah`: garis finis di kanan, untuk mengisi kotak keempat saat ada tiga tim. */
function Peta({ kabar, rebah }: { kabar: Kabar | null; rebah: boolean }) {
  const panjang = AWAL.z - AKHIR.z + 110;
  return (
    <svg className="peta" viewBox={rebah ? `${-AWAL.z - 55} -125 ${panjang} 240` : `-125 ${AKHIR.z - 55} 240 ${panjang}`} role="img" aria-label="Peta sungai">
      <g transform={rebah ? 'rotate(90)' : undefined}>
      <path d={JALUR} className="peta-tepi" />
      <path d={JALUR} className="peta-air" />
      <path d={`M${AKHIR.x - 38} ${AKHIR.z}h76`} className="peta-finis" />
      {kabar?.bahtera.map((b, t) => <circle key={t} r={25} fill={WARNA_TIM[t]!.kain} style={{ transform: `translate(${b.x + (t - (kabar.bahtera.length - 1) / 2) * 34}px, ${b.z}px)` }} />)}
      </g>
    </svg>
  );
}

/** Podium per tim. */
export const BahteraJuara = ({ state, pemain }: Pick<PropsHost<StateBahtera>, 'state' | 'pemain'>) => (
  <JuaraTim tim={state.tim} skorTim={state.skorTim} pemain={pemain} gambar={(t) => <img src={`/sprites/bahtera/${TIM[t]!.gambar}.svg`} alt="" width={260} height={150} />} />
);
