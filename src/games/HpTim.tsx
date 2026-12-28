import { Avatar, IkonMahkota } from '../ui';
import { TIM } from './bahtera/tipe';
import type { PropsPemain } from './tipe';

/** Bagian tampilan HP untuk game per tim. */

export const posisiTim = (skorTim: readonly number[], t: number) => skorTim.filter((n) => n > skorTim[t]!).length + 1;

/** Layar akhir mengikuti tim, supaya sama dengan yang tertulis di laptop. */
export function AkhirTim({ tim, skorTim, saya, pemain, nama }: { tim: readonly string[][]; skorTim: readonly number[]; nama: string } & Pick<PropsPemain, 'saya' | 'pemain'>) {
  const t = tim.findIndex((anggota) => anggota.includes(saya));
  const aku = pemain.find((p) => p.id === saya);
  if (t < 0) return <section className="status-besar" role="status"><h1>{nama} selesai</h1><p>Kamu ikut di game berikutnya, ya.</p></section>;
  const posisi = posisiTim(skorTim, t);
  const juara = posisi === 1 && skorTim[t]! > 0;
  return (
    <section className={`status-besar ${juara ? 'menang' : ''}`} role="status">
      {juara && <IkonMahkota />}
      {aku && <Avatar id={aku.avatar} rasa={juara ? 'senang' : 'biasa'} />}
      <h1>{juara ? 'Timmu juara!' : `${TIM[t]!.nama} posisi ${posisi}`}</h1>
      <p className="poin">{skorTim[t]}</p>
      <p>{juara ? `Selamat untuk ${TIM[t]!.nama}.` : `dari ${tim.length} tim. Terima kasih sudah main ${nama}!`}</p>
    </section>
  );
}
