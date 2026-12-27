import { Avatar } from '../../ui';
import { Papan, Timer } from '../Layar';
import type { PropsHost } from '../tipe';
import { WAKTU_VOTING, type StateNgibul } from './logika';

export function NgibulHost({ state, pemain }: PropsHost<StateNgibul>) {
  const orang = (id: string | undefined) => pemain.find((p) => p.id === id);
  const kunci = `${state.sesi}:${state.indeks}:${state.langkah}:${state.giliran}`;
  return (
    <section className={`kuis ${state.tahap === 'hasil' ? 'kuis-hasil' : ''}`}>
      <p className="kuis-info">
        <strong>Ronde {state.indeks + 1} dari {state.pasangan.length}</strong>
        {state.tahap === 'ronde' && <span>{state.langkah === 'petunjuk' ? `Petunjuk ${state.giliran + 1} dari ${state.peserta.length}` : 'Voting'}</span>}
      </p>
      {state.tahap !== 'ronde' ? <Hasil state={state} pemain={pemain} /> : state.langkah === 'petunjuk' ? (
        <Petunjuk
          kini={orang(state.peserta[state.giliran])}
          berikut={state.peserta.slice(state.giliran + 1).map(orang).find((p) => p && p.terputusSejak === null)?.nama}
          timer={<Timer kunci={kunci} mulaiPada={state.mulaiPada} durasi={state.waktu} />}
        />
      ) : (
        <>
          <div className="kuis-soal">
            <h2 className="pendek">Siapa yang ngibul?</h2>
            <Timer kunci={kunci} mulaiPada={state.mulaiPada} durasi={WAKTU_VOTING} />
          </div>
          <p className="kuis-info">
            <span>Pilih orangnya di HP. Diskusi boleh!</span>
            <strong>{Object.keys(state.suara).length} dari {state.peserta.filter((id) => orang(id)?.terputusSejak === null || Object.hasOwn(state.suara, id)).length} sudah memilih</strong>
          </p>
        </>
      )}
    </section>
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

function Hasil({ state, pemain }: PropsHost<StateNgibul>) {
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
