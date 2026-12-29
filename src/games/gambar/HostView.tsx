import { memo } from 'react';
import { Avatar, IkonBenar } from '../../ui';
import { Papan, Timer } from '../Layar';
import { warnaPeserta } from '../gerak/warna';
import type { OrangPentas } from '../panggung/adegan';
import { Panggung3D } from '../panggung/Panggung3D';
import type { PropsHost } from '../tipe';
import { panjangKata, type StateGambar } from './logika';
import { UKURAN } from './tipe';

const BARIS_TEBAKAN = 4;

export function GambarHost({ state, pemain }: PropsHost<StateGambar>) {
  const hasil = state.tahap !== 'ronde';
  const kata = state.kata[state.indeks]!;
  const nama = (id: string) => pemain.find((p) => p.id === id)?.nama ?? 'Pemain';
  const penggambar = pemain.find((p) => p.id === state.penggambar);
  const benar = pemain.filter((p) => Object.hasOwn(state.benar, p.id));
  // Panelnya hanya muat empat baris; lebih dari itu menutupi pemain di bawahnya.
  const kena = benar.slice(state.tebakan.length ? -2 : -BARIS_TEBAKAN);
  const salah = state.tebakan.slice(kena.length - BARIS_TEBAKAN);
  const orang = pemain.map((p, i): OrangPentas => ({
    id: p.id, nama: p.nama, avatar: p.avatar, warna: warnaPeserta(i), terputus: p.terputusSejak !== null, pelukis: p.id === state.penggambar,
    sikap: Object.hasOwn(state.benar, p.id) || (hasil && (state.poin[p.id] ?? 0) > 0) ? 'benar' : !hasil ? 'pikir' : state.jumlahTebak[p.id] ? 'salah' : 'diam',
    poin: hasil ? state.poin[p.id] : undefined,
  }));
  return (
    <Panggung3D orang={orang} kelas={`kuis gambar-3d ${pemain.length > 17 ? 'ramai' : ''}`} tempat="bengkel">
      <p className="kuis-info">
        <strong>Giliran {state.indeks + 1} dari {state.kata.length}</strong>
        {penggambar && <span><Avatar id={penggambar.avatar} /> {penggambar.nama} menggambar</span>}
      </p>
      <div className="gambar-layar">
        <svg className="kertas" viewBox={`0 0 ${UKURAN} ${UKURAN}`} role="img" aria-label={`Gambar buatan ${nama(state.penggambar)}`}>
          {state.gambar.map((titik, i) => <Garis key={i} titik={titik} />)}
        </svg>
        {hasil ? (
          <div className="gambar-samping">
            <div className="kunci">
              <h2><IkonBenar /> Jawabannya</h2>
              <ul><li>{kata}</li></ul>
              <p>{benar.length ? `${benar.length} pemain menebak dengan benar.` : 'Tidak ada yang berhasil menebak.'}</p>
            </div>
            <Papan pemain={pemain} tambah={(id) => state.poin[id]} />
          </div>
        ) : (
          <div className="gambar-samping">
            <div className="gambar-atas">
              <Timer mulaiPada={state.mulaiPada} durasi={state.durasi} />
              <div>
                <h2>Gambar apa ini?</h2>
                <p className="kotak-huruf" role="img" aria-label={`Kata: ${panjangKata(kata).join(' dan ')} huruf`}>
                  {panjangKata(kata).map((n, i) => <span key={i} aria-hidden>{Array.from({ length: n }, (_, j) => <i key={j} />)}</span>)}
                </p>
              </div>
            </div>
            <ul className="tebakan" aria-label="Tebakan terbaru">
              {kena.map((p) => <li key={p.id} className="kena"><IkonBenar /> <span className="nama">{p.nama}</span> berhasil!</li>)}
              {salah.map((t, i) => (
                <li key={i}><strong className="nama">{nama(t.id)}</strong> <span className="nama">{t.teks ?? 'hampir benar!'}</span></li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Panggung3D>
  );
}

const Garis = memo(function Garis({ titik }: { titik: number[] }) {
  // Satu titik tetap terlihat karena ujung garisnya bulat.
  return <polyline points={(titik.length === 2 ? [...titik, ...titik] : titik).join(' ')} />;
});
