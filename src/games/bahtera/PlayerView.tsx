import { useEffect, useMemo, useRef, useState } from 'react';
import { Avatar } from '../../ui';
import { Joystick } from '../gerak/Joystick';
import { DataRusak, Kepala, WaktuHabis } from '../Hp';
import { AkhirTim, posisiTim } from '../HpTim';
import { buatPengaturan } from '../Pilihan';
import type { PropsPemain } from '../tipe';
import { pakaiSisa } from '../waktu';
import { BahteraPublik, JUMLAH_BALAPAN, JUMLAH_TIM, TIM } from './tipe';
import { WARNA_TIM } from './warna';

/** Ketukan per detik yang dihitung sebagai tenaga penuh. */
const KETUK_PENUH = 8;
/** Irama di jalur cadangan. Hitungan kuotanya ada di `docs/AUDIT-VISUAL.md`. */
export const iramaNakhoda = (tim: number) => (tim >= 4 ? 250 : 200);
export const IRAMA_PENDAYUNG = 2_000;

export const BahteraPengaturan = buatPengaturan(
  'Balap Bahtera',
  'Satu nakhoda menyetir, yang lain mengetuk HP untuk mendayung. Tim dan nakhoda dipilih acak.',
  { judul: 'Jumlah balapan', pilihan: JUMLAH_BALAPAN, awal: 1 },
  { judul: 'Jumlah tim', pilihan: JUMLAH_TIM, satuan: ' tim' },
);

export function BahteraPlayer(props: PropsPemain) {
  const baca = BahteraPublik.safeParse(props.data);
  if (!baca.success) return <DataRusak />;
  const game = baca.data;
  const t = game.tim.findIndex((anggota) => anggota.includes(props.saya));
  if (t < 0) return <section className="status-besar" role="status"><h1>Sebentar</h1><p>{game.hasil ? 'Kamu ikut di balapan berikutnya.' : 'Kamu sedang dimasukkan ke tim.'}</p></section>;
  return game.hasil
    ? <Hasil {...props} game={game} t={t} />
    : <Main key={props.roundId} {...props} game={game} t={t} />;
}

type Props = PropsPemain & { game: BahteraPublik; t: number };

function Main(props: Props) {
  const { game, t, roundId, saya, gerak } = props;
  const detik = Math.ceil(pakaiSisa(`${roundId}:${game.langkah}`, game.sisa, true) / 1000);
  const habis = game.langkah !== 'siap' && detik === 0;
  const Peran = game.nakhoda[t] === saya ? Nakhoda : Pendayung;
  return (
    <>
      <Kepala detik={detik}>Balapan {game.nomor}/{game.total}</Kepala>
      {habis ? <WaktuHabis /> : <Peran {...props} jalan={game.langkah !== 'siap' || detik === 0} />}
      {gerak.jalur === 'cadangan' && !habis && <p className="joystick-jalur" role="status">Lewat internet, gerakan bisa sedikit telat.</p>}
    </>
  );
}

function Nakhoda({ game, t, saya, pemain, gerak }: Props) {
  const aku = pemain.find((p) => p.id === saya);
  const irama = iramaNakhoda(game.tim.length);
  const { atur, lepas } = gerak;
  // Harus tetap sama, juga saat jalurnya berganti: joystick kembali ke tengah kalau ini berganti.
  const setir = useMemo(() => ({ atur: (x: number) => atur(x, 0, irama), lepas }), [atur, lepas, irama]);
  return (
    <>
      <h1 className="dayung-tim">Kamu nakhoda {TIM[t]!.nama}</h1>
      <p className="peran">Geser jempol ke kiri dan kanan untuk menyetir.</p>
      <Joystick mendatar gerak={setir} warna={WARNA_TIM[t]!.ui}>
        {aku && <Avatar id={aku.avatar} />}
      </Joystick>
    </>
  );
}

function Pendayung({ game, t, saya, pemain, gerak, jalan }: Props & { jalan: boolean }) {
  const [ketukan, setKetukan] = useState(0);
  const saat = useRef<number[]>([]);
  pakaiKirimKetukan(saat, gerak, jalan);
  const ketuk = () => {
    saat.current.push(performance.now());
    setKetukan((n) => n + 1);
  };
  const aku = pemain.find((p) => p.id === saya);
  const nakhoda = pemain.find((p) => p.id === game.nakhoda[t])?.nama;
  return (
    <>
      <h1 className="dayung-tim">Kamu pendayung {TIM[t]!.nama}</h1>
      <button
        className={`dayung tim-${t} ${jalan ? '' : 'menunggu'}`}
        aria-disabled={!jalan}
        // pointerdown, bukan click: dua jempol bergantian semuanya terhitung.
        onPointerDown={() => { if (jalan) ketuk(); }}
        onKeyDown={(e) => { if (jalan && !e.repeat && (e.key === ' ' || e.key === 'Enter')) ketuk(); }}
        onContextMenu={(e) => e.preventDefault()}
      >
        {aku && <span className={`dayung-avatar ${ketukan ? `ketuk-${ketukan % 2}` : ''}`}><Avatar id={aku.avatar} rasa={jalan ? 'senang' : 'biasa'} /></span>}
        <strong>{jalan ? 'Ketuk!' : 'Siap-siap'}</strong>
        <span>{jalan ? 'Makin cepat, makin kencang' : `Nakhodamu ${nakhoda ?? 'sedang dipilih'}`}</span>
      </button>
    </>
  );
}

/** Yang dikirim kecepatan mengetuk, bukan tiap ketukan: pesan yang hilang tidak merusak apa pun. */
function pakaiKirimKetukan(saat: { current: number[] }, gerak: PropsPemain['gerak'], jalan: boolean) {
  const { atur, lepas, jalur } = gerak;
  useEffect(() => {
    if (!jalan) return;
    const lama = jalur === 'langsung' ? 1_000 : IRAMA_PENDAYUNG;
    let terakhir = -1;
    const id = setInterval(() => {
      const kini = performance.now();
      saat.current = saat.current.filter((p) => kini - p < lama);
      const laju = document.hidden ? 0 : Math.min(1, saat.current.length / (lama / 1000) / KETUK_PENUH);
      const bulat = Math.round(laju * 20) / 20;
      if (bulat === terakhir) return;
      terakhir = bulat;
      atur(0, -bulat, IRAMA_PENDAYUNG);
    }, 150);
    return () => {
      clearInterval(id);
      lepas();
    };
  }, [jalan, jalur, atur, lepas, saat]);
}

function Hasil({ game, t, saya, pemain }: Props) {
  const { urutan, poin } = game.hasil![t]!;
  const menang = urutan === 1;
  const aku = pemain.find((p) => p.id === saya);
  return (
    <section className={`status-besar ${menang ? 'menang' : ''}`} role="status">
      {aku && <Avatar id={aku.avatar} rasa={menang ? 'senang' : 'biasa'} />}
      <h1>{menang ? 'Timmu menang!' : `${TIM[t]!.nama} urutan ${urutan}`}</h1>
      <p className="poin">+{poin}</p>
      <p>Skor tim {game.skorTim[t]}, posisi {posisiTim(game.skorTim, t)} dari {game.tim.length} tim</p>
    </section>
  );
}

export function BahteraAkhir({ data, saya, pemain }: Pick<PropsPemain, 'data' | 'saya' | 'pemain'>) {
  const baca = BahteraPublik.safeParse(data);
  if (!baca.success) return <DataRusak />;
  return <AkhirTim tim={baca.data.tim} skorTim={baca.data.skorTim} saya={saya} pemain={pemain} nama="Balap Bahtera" />;
}
