import { Avatar } from '../../ui';
import { TIM } from '../bahtera/tipe';
import { DataRusak, Kepala, SkorSaya, WaktuHabis } from '../Hp';
import { AkhirTim, posisiTim } from '../HpTim';
import type { PropsPemain } from '../tipe';
import { pakaiSisa } from '../waktu';
import { Joystick } from './Joystick';
import { ArenaPublik } from './tipe';
import { pakaiNomor, warnaPeserta } from './warna';

const WARNA_TIM = ['var(--gold)', 'var(--positive)', 'var(--negative)', 'var(--cream)'];

/** HP untuk semua game joystick. `ajakan` tampil di atas joystick selama bermain. */
export const buatPemainArena = (ajakan: string, bernomor = false) =>
  function PemainArena(props: PropsPemain) {
    const baca = ArenaPublik.safeParse(props.data);
    if (!baca.success) return <DataRusak />;
    const game = baca.data;
    return game.hasil
      ? <div className="konsol hasil-konsol"><Hasil {...props} game={game} /></div>
      : <Main key={props.roundId} {...props} game={game} ajakan={ajakan} nomor={bernomor && pakaiNomor(game.peserta.length)} />;
  };

type Props = PropsPemain & { game: ArenaPublik };

const Pesan = ({ judul, children }: { judul: string; children: string }) => (
  <section className="status-besar" role="status"><h1>{judul}</h1><p>{children}</p></section>
);

function Main({ game, ajakan, roundId, saya, pemain, gerak, nomor }: Props & { ajakan: string; nomor: boolean }) {
  const detik = Math.ceil(pakaiSisa(`${roundId}:${game.langkah}`, game.sisa, true) / 1000);
  const aku = pemain.find((p) => p.id === saya);
  const t = game.tim?.findIndex((anggota) => anggota.includes(saya)) ?? -1;
  const ikut = game.tim ? t >= 0 : game.peserta.includes(saya);

  const warna = t >= 0 ? WARNA_TIM[t]! : warnaPeserta(game.peserta.indexOf(saya));
  const gugur = game.gugur.length;

  const isi = () => {
    if (!ikut) return <Pesan judul="Sebentar">Kamu ikut di ronde berikutnya. Tonton dulu di layar.</Pesan>;
    if (game.gugur.includes(saya)) {
      return (
        <section className="status-besar" role="status">
          {aku && <Avatar id={aku.avatar} rasa="sedih" />}
          <h1>Kamu jatuh!</h1>
          <p>Tonton sisanya di layar.</p>
        </section>
      );
    }
    if (game.langkah === 'main' && detik === 0) return <WaktuHabis />;
    return (
      <>
        <h1 className="dayung-tim">{game.langkah === 'siap' && detik > 0 ? 'Siap-siap, lihat layar' : ajakan}</h1>
        <Joystick gerak={gerak} warna={warna}>
          {aku && <Avatar id={aku.avatar} />}
        </Joystick>
        <aside className="kartu-saya" style={{ borderColor: warna }}>
          {nomor ? <><span>Kamu nomor</span><b>{game.peserta.indexOf(saya) + 1}</b></> : aku && <Avatar id={aku.avatar} rasa="senang" />}
          <strong className="nama">{t >= 0 ? TIM[t]!.nama : aku?.nama}</strong>
          {gugur > 0 && <span>{game.peserta.length - gugur} masih bertahan</span>}
        </aside>
        <p className="peran">Sentuh di mana saja di kotak ini, lalu geser.</p>
        {gerak.jalur === 'cadangan' && <p className="joystick-jalur" role="status">Lewat internet, gerakan bisa sedikit telat.</p>}
      </>
    );
  };
  return <div className="konsol"><Kepala detik={detik}>Ronde {game.nomor}/{game.total}</Kepala>{isi()}</div>;
}

function Hasil({ game, saya, pemain }: Props) {
  const poin = game.hasil![saya];
  if (poin === undefined) return <Pesan judul="Ronde selesai">Kamu ikut di ronde berikutnya.</Pesan>;
  const aku = pemain.find((p) => p.id === saya);
  const semua = Object.values(game.hasil!);
  const menang = poin > 0 && poin === Math.max(...semua);
  const seri = menang && semua.length > 1 && semua.every((x) => x === poin);
  const t = game.tim?.findIndex((anggota) => anggota.includes(saya)) ?? -1;
  return (
    <section className={`status-besar ${menang ? 'menang' : ''}`} role="status">
      {aku && <Avatar id={aku.avatar} rasa={menang ? 'senang' : poin > 0 ? 'biasa' : 'sedih'} />}
      <h1>{seri && t < 0 ? 'Seri semua!' : menang ? (t >= 0 ? 'Timmu tercepat!' : 'Kamu terbaik!') : poin > 0 ? 'Lumayan!' : 'Belum dapat poin'}</h1>
      <p className="poin">+{poin}</p>
      {t >= 0 && game.skorTim
        ? <p>Skor tim {game.skorTim[t]}, posisi {posisiTim(game.skorTim, t)} dari {game.skorTim.length} tim</p>
        : <SkorSaya pemain={pemain} saya={saya} />}
    </section>
  );
}

export function LabirinAkhir({ data, saya, pemain }: Pick<PropsPemain, 'data' | 'saya' | 'pemain'>) {
  const baca = ArenaPublik.safeParse(data);
  if (!baca.success || !baca.data.tim || !baca.data.skorTim) return <DataRusak />;
  return <div className="konsol hasil-konsol"><AkhirTim tim={baca.data.tim} skorTim={baca.data.skorTim} saya={saya} pemain={pemain} nama="Labirin Kompak" /></div>;
}
