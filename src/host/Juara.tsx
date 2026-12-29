import { peringkat, type Room } from '../core/room';
import { warnaPeserta } from '../games/gerak/warna';
import { Avatar, IkonMahkota } from '../ui';
import { Dermaga3D } from './Dermaga3D';

/** Podium untuk semua game. */
export function Juara({ pemain }: { pemain: Room['pemain'] }) {
  const urut = peringkat(pemain);
  const podium = urut.slice(0, 3);
  const lain = urut.slice(3, 11);
  const adaSkor = (urut[0]?.skor ?? 0) > 0;
  return (
    <section className="juara panggung">
      <h2>{adaSkor ? 'Selamat untuk para juara!' : 'Belum ada yang mendapat poin'}</h2>
      <Dermaga3D
        orang={podium.map((p, i) => ({ id: p.id, nama: p.nama, avatar: p.avatar, warna: warnaPeserta(pemain.findIndex((x) => x.id === p.id)), tanda: String(p.skor), sorak: p.skor > 0, podium: adaSkor ? { tempat: i, posisi: p.posisi } : undefined }))}
        tutupKiri={0} pesta={adaSkor}
      >
      <ol className="podium">
        {podium.map((p, i) => (
          <li key={p.id} className={`tempat-${i + 1} ${p.posisi === 1 && adaSkor ? 'pertama' : ''}`}>
            {p.posisi === 1 && adaSkor && <IkonMahkota />}
            <Avatar id={p.avatar} rasa={adaSkor ? 'senang' : 'biasa'} />
            <span className="nama">{p.nama}</span>
            <strong>{p.skor}</strong>
            <b>{p.posisi}</b>
          </li>
        ))}
      </ol>
      </Dermaga3D>
      {lain.length > 0 && (
        <ol className="lainnya">
          {lain.map((p) => (
            <li key={p.id}><b>{p.posisi}</b> <span className="nama">{p.nama}</span> <strong>{p.skor}</strong></li>
          ))}
        </ol>
      )}
    </section>
  );
}
