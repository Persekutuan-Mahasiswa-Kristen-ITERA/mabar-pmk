import { useEffect, useRef, useState } from 'react';
import { buatId } from '../../core/kode';
import { Avatar, IkonMahkota } from '../../ui';
import { DataRusak, Kepala, WaktuHabis } from '../Hp';
import { buatPengaturan } from '../Pilihan';
import type { PropsPemain } from '../tipe';
import { pakaiSisa } from '../waktu';
import { BahteraPublik, JUMLAH_BALAPAN, JUMLAH_TIM, TIM } from './tipe';

/** 30 HP mengirim tiap detik masih di bawah kuota Supabase; lebih cepat dari ini tidak. */
const JEDA_KIRIM = 1_000;

export const BahteraPengaturan = buatPengaturan(
  'Balap Bahtera',
  'Ketuk HP secepat mungkin supaya bahtera timmu sampai duluan. Tim dibagi acak.',
  { judul: 'Jumlah balapan', pilihan: JUMLAH_BALAPAN },
  { judul: 'Jumlah tim', pilihan: JUMLAH_TIM, awal: 2, satuan: ' tim' },
);

export function BahteraPlayer(props: PropsPemain) {
  const baca = BahteraPublik.safeParse(props.data);
  if (!baca.success) return <DataRusak />;
  const game = baca.data;
  const t = game.tim.findIndex((anggota) => anggota.includes(props.saya));
  if (t < 0) return <section className="status-besar" role="status"><h1>Sebentar</h1><p>{game.hasil ? 'Kamu ikut di balapan berikutnya.' : 'Kamu sedang dimasukkan ke tim.'}</p></section>;
  return game.hasil
    ? <Hasil {...props} game={game} t={t} />
    : <Dayung key={props.roundId} {...props} game={game} t={t} />;
}

type Props = PropsPemain & { game: BahteraPublik; t: number };

function Dayung({ game, t, roundId, saya, pemain, kirim }: Props) {
  const detik = Math.ceil(pakaiSisa(`${roundId}:${game.langkah}`, game.sisa, true) / 1000);
  const [ketukan, setKetukan] = useState(0);
  const total = useRef(0);
  // Hitung mundur habis di HP sedikit lebih dulu daripada kabar dari laptop: ketukan langsung diterima.
  const jalan = game.langkah === 'balap' || detik === 0;
  const habis = game.langkah === 'balap' && detik === 0;
  pakaiKirimKetukan(total, kirim, habis);

  const ketuk = () => setKetukan(++total.current);
  const teman = game.tim[t]!.filter((id) => id !== saya).map((id) => pemain.find((p) => p.id === id)?.nama).filter(Boolean);
  const aku = pemain.find((p) => p.id === saya);
  return (
    <>
      <Kepala detik={detik}>Balapan {game.nomor}/{game.total}</Kepala>
      {habis ? <WaktuHabis /> : (
        <>
        <h1 className="dayung-tim">{TIM[t]!.nama}</h1>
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
          <span>{jalan ? `${ketukan} ketukan` : teman.length ? `Bersama ${sebut(teman as string[])}` : 'Kamu sendirian di tim ini'}</span>
        </button>
        </>
      )}
    </>
  );
}

const sebut = (nama: string[]) => (nama.length <= 3 ? nama.join(', ') : `${nama.slice(0, 2).join(', ')}, dan ${nama.length - 2} lainnya`);

function pakaiKirimKetukan(total: { current: number }, kirim: PropsPemain['kirim'], habis: boolean) {
  const [sesi] = useState(buatId);
  const terkirim = useRef(0);
  const kirimTerkini = useRef(kirim);
  useEffect(() => { kirimTerkini.current = kirim; });

  useEffect(() => {
    const setor = () => {
      const n = total.current;
      if (n === terkirim.current) return;
      const lama = terkirim.current;
      terkirim.current = n;
      // Gagal terkirim tidak apa-apa: putaran berikutnya membawa jumlah keseluruhan lagi.
      kirimTerkini.current({ sesi, total: n }).catch(() => { terkirim.current = Math.min(terkirim.current, lama); });
    };
    if (habis) {
      setor();
      return;
    }
    // Mulai di saat yang berbeda-beda supaya 30 HP tidak mengirim serentak.
    let id: ReturnType<typeof setInterval>;
    const awal = setTimeout(() => {
      setor();
      id = setInterval(setor, JEDA_KIRIM);
    }, Math.random() * JEDA_KIRIM);
    return () => {
      clearTimeout(awal);
      clearInterval(id);
    };
  }, [habis, sesi, total]);
}

function Hasil({ game, t, saya, pemain }: Props) {
  const { urutan, poin } = game.hasil![t]!;
  const menang = urutan === 1 && poin > 0;
  const aku = pemain.find((p) => p.id === saya);
  return (
    <section className={`status-besar ${menang ? 'menang' : ''}`} role="status">
      {aku && <Avatar id={aku.avatar} rasa={menang ? 'senang' : poin > 0 ? 'biasa' : 'sedih'} />}
      <h1>{menang ? 'Timmu menang!' : poin > 0 ? `${TIM[t]!.nama} urutan ${urutan}` : 'Bahteranya belum jalan'}</h1>
      <p className="poin">+{poin}</p>
      <p>Skor tim {game.skorTim[t]}, posisi {posisiTim(game.skorTim, t)} dari {game.tim.length} tim</p>
    </section>
  );
}

const posisiTim = (skorTim: readonly number[], t: number) => skorTim.filter((n) => n > skorTim[t]!).length + 1;

/** Layar akhir mengikuti tim, supaya sama dengan yang tertulis di laptop. */
export function BahteraAkhir({ data, saya, pemain }: Pick<PropsPemain, 'data' | 'saya' | 'pemain'>) {
  const baca = BahteraPublik.safeParse(data);
  if (!baca.success) return <DataRusak />;
  const { tim, skorTim } = baca.data;
  const t = tim.findIndex((anggota) => anggota.includes(saya));
  const aku = pemain.find((p) => p.id === saya);
  if (t < 0) return <section className="status-besar" role="status"><h1>Balapan selesai</h1><p>Kamu ikut di game berikutnya, ya.</p></section>;
  const posisi = posisiTim(skorTim, t);
  const juara = posisi === 1 && skorTim[t]! > 0;
  return (
    <section className={`status-besar ${juara ? 'menang' : ''}`} role="status">
      {juara && <IkonMahkota />}
      {aku && <Avatar id={aku.avatar} rasa={juara ? 'senang' : 'biasa'} />}
      <h1>{juara ? 'Timmu juara!' : `${TIM[t]!.nama} posisi ${posisi}`}</h1>
      <p className="poin">{skorTim[t]}</p>
      <p>{juara ? `Selamat untuk ${TIM[t]!.nama}.` : `dari ${tim.length} tim. Terima kasih sudah main Balap Bahtera!`}</p>
    </section>
  );
}
