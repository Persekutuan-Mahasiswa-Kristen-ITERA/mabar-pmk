import { memo } from 'react';
import { Avatar, IkonBenar } from '../../ui';
import { Papan, Timer } from '../Layar';
import type { PropsHost } from '../tipe';
import { panjangKata, type StateGambar } from './logika';
import { UKURAN } from './tipe';

export function GambarHost({ state, pemain }: PropsHost<StateGambar>) {
  const hasil = state.tahap !== 'ronde';
  const kata = state.kata[state.indeks]!;
  const nama = (id: string) => pemain.find((p) => p.id === id)?.nama ?? 'Pemain';
  const penggambar = pemain.find((p) => p.id === state.penggambar);
  const benar = pemain.filter((p) => Object.hasOwn(state.benar, p.id));
  return (
    <section className="kuis">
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
              <Timer kunci={`${state.sesi}:${state.indeks}`} mulaiPada={state.mulaiPada} durasi={state.durasi} />
              <div>
                <h2>Gambar apa ini?</h2>
                <p className="kotak-huruf" role="img" aria-label={`Kata: ${panjangKata(kata).join(' dan ')} huruf`}>
                  {panjangKata(kata).map((n, i) => <span key={i} aria-hidden>{Array.from({ length: n }, (_, j) => <i key={j} />)}</span>)}
                </p>
              </div>
            </div>
            <ul className="tebakan" aria-label="Tebakan terbaru">
              {benar.slice(-4).map((p) => <li key={p.id} className="kena"><IkonBenar /> <span className="nama">{p.nama}</span> berhasil!</li>)}
              {state.tebakan.slice(benar.length ? -3 : -6).map((t, i) => (
                <li key={i}><strong className="nama">{nama(t.id)}</strong> <span className="nama">{t.teks ?? 'hampir benar!'}</span></li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

const Garis = memo(function Garis({ titik }: { titik: number[] }) {
  // Satu titik tetap terlihat karena ujung garisnya bulat.
  return <polyline points={(titik.length === 2 ? [...titik, ...titik] : titik).join(' ')} />;
});
