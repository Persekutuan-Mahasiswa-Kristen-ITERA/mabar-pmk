import { Avatar, IkonBenar } from '../../ui';
import { hitungSudah, Papan, Timer, ukuran } from '../Layar';
import { warnaPeserta } from '../gerak/warna';
import type { OrangPentas } from '../panggung/pentas';
import { Panggung3D } from '../panggung/Panggung3D';
import type { PropsHost } from '../tipe';
import type { StateAngka } from './logika';
import { tulisAngka } from './tipe';

export function AngkaHost({ state, pemain }: PropsHost<StateAngka>) {
  const soal = state.soal[state.indeks]!;
  const hasil = state.tahap !== 'ronde';
  const terdekat = pemain
    .flatMap((p) => (state.hasil[p.id] ? [{ ...p, ...state.hasil[p.id]! }] : []))
    .sort((a, b) => a.urutan - b.urutan)
    .slice(0, 3);
  const orang = pemain.map((p, i): OrangPentas => {
    const h = hasil ? state.hasil[p.id] : undefined;
    // Selama ronde angkanya tidak ditampilkan, supaya tidak ditiru.
    const sikap = !hasil ? (Object.hasOwn(state.tebakan, p.id) ? 'sudah' : 'pikir') : !h ? 'diam' : !h.poin ? 'salah' : h.urutan === 1 ? 'benar' : 'sebagian';
    return {
      id: p.id, nama: p.nama, avatar: p.avatar, warna: warnaPeserta(i), terputus: p.terputusSejak !== null, sikap,
      ...(hasil && { tanda: h?.poin ? `${h.urutan}. ` : '', papan: h && tulisAngka(h.nilai, { tahun: soal.tahun }) }),
    };
  });
  return (
    <Panggung3D orang={orang} kelas={`kuis ${hasil ? 'kuis-hasil' : ''}`}>
      <p className="kuis-info"><strong>Ronde {state.indeks + 1} dari {state.soal.length}</strong></p>
      <div className="kuis-soal">
        <h2 className={ukuran(soal.pertanyaan)}>{soal.pertanyaan}</h2>
        {!hasil && <Timer mulaiPada={state.mulaiPada} durasi={state.durasi} />}
      </div>
      {hasil ? (
        <div className="kuis-bawah">
          <div className="kunci">
            <h3><IkonBenar /> Jawaban</h3>
            <ul><li>{tulisAngka(soal.jawaban, soal)}</li></ul>
            {terdekat.length > 0 ? (
              <ol className="terdekat" aria-label="Tebakan terdekat">
                {terdekat.map((p) => (
                  <li key={p.id}><Avatar id={p.avatar} /> <span className="nama">{p.nama}</span> <strong>{tulisAngka(p.nilai, { tahun: soal.tahun })}</strong></li>
                ))}
              </ol>
            ) : <p>Tidak ada yang menebak.</p>}
            {soal.sumber && <p>{soal.sumber}</p>}
          </div>
          <Papan pemain={pemain} tambah={(id) => state.hasil[id]?.poin} />
        </div>
      ) : (
        <p className="kuis-info">
          <span>Ketik tebakanmu di HP. Yang paling dekat menang.</span>
          <strong>{hitungSudah(pemain, (id) => Object.hasOwn(state.tebakan, id))} sudah menebak</strong>
        </p>
      )}
    </Panggung3D>
  );
}
