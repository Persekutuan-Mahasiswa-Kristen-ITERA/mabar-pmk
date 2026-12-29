import { Avatar } from '../../ui';
import { Papan, Timer } from '../Layar';
import { warnaPeserta } from '../gerak/warna';
import type { OrangPentas, Sikap } from '../panggung/pentas';
import { SATU_LINGKAR } from '../panggung/lingkaran';
import { Panggung3D } from '../panggung/Panggung3D';
import type { PropsHost } from '../tipe';
import { WAKTU_VOTING, type StateNgibul } from './logika';

/** Selama ronde tidak ada bedanya antara pengibul dan yang lain: layarnya dilihat semua orang. */
function sikap(state: StateNgibul, id: string): Sikap {
  if (!state.peserta.includes(id)) return 'tunggu';
  if (state.tahap === 'ronde') return state.langkah === 'petunjuk' ? 'tunggu' : Object.hasOwn(state.suara, id) ? 'sudah' : 'pikir';
  if (state.poin[id]) return 'benar';
  return id === state.ngibul || state.suara[id] ? 'salah' : 'diam';
}

export function NgibulHost({ state, pemain }: PropsHost<StateNgibul>) {
  const orang = (id: string | undefined) => pemain.find((p) => p.id === id);
  const hasil = state.tahap === 'hasil';
  const bicara = hasil ? state.ngibul : state.langkah === 'petunjuk' ? state.peserta[state.giliran] : undefined;
  // Duduknya menurut giliran bicara; yang baru masuk di ujung.
  const duduk = (id: string) => { const i = state.peserta.indexOf(id); return i < 0 ? Infinity : i; };
  const lingkaran = pemain
    .map((p, i): OrangPentas => ({
      id: p.id, nama: p.nama, avatar: p.avatar, warna: warnaPeserta(i), terputus: p.terputusSejak !== null,
      sikap: sikap(state, p.id), sorot: p.id === bicara, poin: hasil ? state.poin[p.id] : undefined,
      // Saat ramai awalan ini menutupi nama tetangga; sorot dan panelnya sudah cukup.
      ...(hasil && p.id === state.ngibul && pemain.length <= SATU_LINGKAR && { tanda: 'Ngibul: ' }),
    }))
    .sort((a, b) => duduk(a.id) - duduk(b.id) || 0);
  return (
    <Panggung3D orang={lingkaran} kelas={`kuis api-3d ${hasil ? 'kuis-hasil' : ''}`} tempat="api">
      <p className="kuis-info">
        <strong>Ronde {state.indeks + 1} dari {state.pasangan.length}</strong>
        {state.tahap === 'ronde' && <span>{state.langkah === 'petunjuk' ? `Petunjuk ${state.giliran + 1} dari ${state.peserta.length}` : 'Voting'}</span>}
      </p>
      {state.tahap !== 'ronde' ? <Hasil state={state} pemain={pemain} /> : state.langkah === 'petunjuk' ? (
        <Petunjuk
          kini={orang(state.peserta[state.giliran])}
          berikut={state.peserta.slice(state.giliran + 1).map(orang).find((p) => p && p.terputusSejak === null)?.nama}
          timer={<Timer mulaiPada={state.mulaiPada} durasi={state.waktu} />}
        />
      ) : (
        <>
          <div className="kuis-soal">
            <h2 className="pendek">Siapa yang ngibul?</h2>
            <Timer mulaiPada={state.mulaiPada} durasi={WAKTU_VOTING} />
          </div>
          <p className="kuis-info">
            <span>Pilih orangnya di HP. Diskusi boleh!</span>
            <strong>{Object.keys(state.suara).length} dari {state.peserta.filter((id) => orang(id)?.terputusSejak === null || Object.hasOwn(state.suara, id)).length} sudah memilih</strong>
          </p>
        </>
      )}
    </Panggung3D>
  );
}

type Orang = PropsHost<unknown>['pemain'][number];

function Petunjuk({ kini, berikut, timer }: { kini: Orang | undefined; berikut: string | undefined; timer: React.ReactNode }) {
  return (
    <>
      <div className="kuis-soal bicara">
        {kini && <Avatar id={kini.avatar} />}
        <h2><span className="nama">{kini?.nama ?? 'Pemain'}</span> <small>sebutkan satu petunjuk tentang katamu.</small></h2>
        {timer}
      </div>
      <p className="kuis-info">
        <span>Satu orang mendapat kata yang berbeda. Jangan sebut katanya!</span>
        <strong>{berikut ? `Berikutnya: ${berikut}` : 'Setelah ini voting'}</strong>
      </p>
    </>
  );
}

function Hasil({ state, pemain }: Pick<PropsHost<StateNgibul>, 'state' | 'pemain'>) {
  const [kata, kataNgibul] = state.pasangan[state.indeks]!;
  const ngibul = pemain.find((p) => p.id === state.ngibul);
  const suara = Object.values(state.suara).filter((t) => t === state.ngibul).length;
  return (
    <>
      <div className="kuis-soal"><h2>{state.tertangkap ? 'Pengibulnya tertangkap!' : 'Pengibulnya lolos!'}</h2></div>
      <div className="kuis-bawah">
        <div className={`kunci ${state.tertangkap ? '' : 'lolos'}`}>
          <h3>Yang ngibul</h3>
          <ul><li className="nama">{ngibul && <Avatar id={ngibul.avatar} />} {ngibul?.nama ?? 'Pemain'}</li></ul>
          <p>Dipilih {suara} dari {Object.keys(state.suara).length} suara</p>
          <dl>
            <dt>Kata pengibul</dt><dd>{kataNgibul}</dd>
            <dt>Kata yang lain</dt><dd>{kata}</dd>
          </dl>
        </div>
        <Papan pemain={pemain} tambah={(id) => state.poin[id]} />
      </div>
    </>
  );
}
