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
import { SIFAT } from './kapal';
import { di, GARIS, PUTARAN, putaranKe, SAMPEL } from './lintasan';
import { HITUNG_MUNDUR, type StateBahtera } from './logika';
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
  const jalan = state.langkah === 'balap' || state.langkah === 'akhir';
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
              {b?.kabut && <div className="kabut" aria-hidden><i /><i /><i /><i /><i /></div>}
              {jalan && b && <strong className="posisi" key={b.posisi} aria-label={`Posisi ${b.posisi}`}>{b.posisi}</strong>}
              <div className="papan-tim">
                <b>{TIM[t]!.nama}</b>
                {nakhoda && <span className="nakhoda"><Avatar id={nakhoda.avatar} /> <span className="nama">{nakhoda.nama}</span></span>}
                {jalan && b && <span className="putaran">Putaran {putaranKe(b.s)}/{PUTARAN}</span>}
                <span className="pendayung">{pendayung ? `${pendayung} pendayung` : 'berlayar sendiri'}</span>
              </div>
              {!jalan && <p className={`kapal-tim ${state.kapal[t] ? 'siap' : ''}`} key={state.kapal[t]}>{state.kapal[t] ? SIFAT[state.kapal[t]].nama : state.langkah === 'pilih' ? 'Nakhoda memilih kapal…' : SIFAT.bahtera.nama}</p>}
              {b?.item && <p className="item-tim" key={b.item}><IkonItem item={b.item} /> <span>{NAMA_ITEM[b.item]}</span></p>}
              {b && (b.finis !== null
                ? <p className="finis">Finis! {b.finis.toFixed(1).replace('.', ',')} detik</p>
                : jalan && <div className="tenaga" role="meter" aria-label="Tenaga" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(b.tenaga * 100)}><i style={{ transform: `scaleX(${b.tenaga})` }} /></div>)}
            </li>
          );
        })}
      </ul>}
      {!selesai && jalan && <Peta kabar={kabar} />}
      {!selesai && state.langkah === 'pilih' && <PilihKapal sampai={state.mulaiPada - HITUNG_MUNDUR} />}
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

function PilihKapal({ sampai }: { sampai: number }) {
  return <p className="pilih-kapal" role="timer">Nakhoda, pilih kapalmu di HP <strong>{Math.ceil(pakaiSisaSampai(sampai) / 1000)}</strong></p>;
}

function SisaAkhir({ sampai }: { sampai: number }) {
  return <p className="sisa-akhir" role="timer">Ditutup dalam <strong>{Math.ceil(pakaiSisaSampai(sampai) / 1000)}</strong></p>;
}

const JALUR = `${SAMPEL.filter((_, i) => i % 5 === 0).map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(0)} ${p.z.toFixed(0)}`).join('')}Z`;
const [KIRI, ATAS] = [Math.min(...SAMPEL.map((p) => p.x)) - 34, Math.min(...SAMPEL.map((p) => p.z)) - 34];
const [LEBAR, TINGGI] = [Math.max(...SAMPEL.map((p) => p.x)) + 34 - KIRI, Math.max(...SAMPEL.map((p) => p.z)) + 34 - ATAS];
const G = di(GARIS);

function Peta({ kabar }: { kabar: Kabar | null }) {
  // Yang memimpin digambar terakhir supaya tidak tertutup.
  const urut = kabar?.bahtera.map((b, t) => ({ ...b, t })).sort((a, b) => b.posisi - a.posisi);
  return (
    <svg className="peta" viewBox={`${KIRI} ${ATAS} ${LEBAR} ${TINGGI}`} role="img" aria-label="Peta sungai">
      <path d={JALUR} className="peta-tepi" />
      <path d={JALUR} className="peta-air" />
      <path d={`M${G.x - G.tz * 22} ${G.z + G.tx * 22}L${G.x + G.tz * 22} ${G.z - G.tx * 22}`} className="peta-finis" />
      {urut?.map((b) => <circle key={b.t} r={13} fill={WARNA_TIM[b.t]!.kain} style={{ transform: `translate(${b.x}px, ${b.z}px)` }} />)}
    </svg>
  );
}

/** Podium per tim. */
export const BahteraJuara = ({ state, pemain }: Pick<PropsHost<StateBahtera>, 'state' | 'pemain'>) => (
  <JuaraTim tim={state.tim} skorTim={state.skorTim} pemain={pemain} gambar={(t) => <img src={`/3d/${state.kapal[t] ?? 'bahtera'}-${TIM[t]!.gambar}.webp`} alt="" width={320} height={200} />} />
);
