import { useEffect, useMemo, useRef, useState } from 'react';
import { Avatar } from '../../ui';
import { Joystick } from '../gerak/Joystick';
import { DataRusak, Kepala, WaktuHabis } from '../Hp';
import { AkhirTim, posisiTim } from '../HpTim';
import { buatPengaturan } from '../Pilihan';
import type { PropsPemain } from '../tipe';
import { pakaiSisa } from '../waktu';
import { IkonItem } from './IkonItem';
import { NAMA_ITEM } from './item';
import { KAPAL, SIFAT, type Kapal } from './kapal';
import { BahteraPublik, JUMLAH_BALAPAN, JUMLAH_TIM, TIM } from './tipe';
import { WARNA_TIM } from './warna';

/** Ketukan per detik yang dihitung sebagai tenaga penuh. */
const KETUK_PENUH = 8;
/** Irama di jalur cadangan. Hitungan kuotanya ada di `docs/AUDIT-VISUAL.md`. */
export const iramaNakhoda = (tim: number) => (tim >= 4 ? 250 : 200);
export const IRAMA_PENDAYUNG = 2_000;

export const BahteraPengaturan = buatPengaturan(
  'Balap Bahtera',
  'Tiga putaran sungai. Nakhoda memilih kapal, menyetir, dan memakai item; yang lain mengetuk untuk mendayung. HP dipegang melintang. Tiap tim minimal dua orang, jadi jumlah tim bisa dikurangi otomatis.',
  { judul: 'Jumlah balapan', pilihan: JUMLAH_BALAPAN, awal: 1 },
  { judul: 'Jumlah tim', pilihan: JUMLAH_TIM, awal: 2, satuan: ' tim' },
);

export function BahteraPlayer(props: PropsPemain) {
  const baca = BahteraPublik.safeParse(props.data);
  if (!baca.success) return <DataRusak />;
  const game = baca.data;
  const t = game.tim.findIndex((anggota) => anggota.includes(props.saya));
  if (t < 0) return <div className="konsol hasil-konsol"><section className="status-besar" role="status"><h1>Sebentar</h1><p>{game.hasil ? 'Kamu ikut di balapan berikutnya.' : 'Kamu sedang dimasukkan ke tim.'}</p></section></div>;
  return game.hasil
    ? <div className="konsol hasil-konsol"><Hasil {...props} game={game} t={t} /></div>
    : <Main key={props.roundId} {...props} game={game} t={t} />;
}

type Props = PropsPemain & { game: BahteraPublik; t: number };

function Main(props: Props) {
  const { game, t, roundId, saya, gerak } = props;
  const detik = Math.ceil(pakaiSisa(`${roundId}:${game.langkah}`, game.sisa, true) / 1000);
  const habis = game.langkah !== 'siap' && game.langkah !== 'pilih' && detik === 0;
  const nakhoda = game.nakhoda[t] === saya;
  const Peran = nakhoda ? Nakhoda : Pendayung;
  const mulai = game.langkah === 'balap' || game.langkah === 'akhir' || (game.langkah === 'siap' && detik === 0);
  const finis = game.finis[t];
  if (finis) return (
    <div className="konsol hasil-konsol">
      <section className="status-besar" role="status"><h1>{TIM[t]!.nama} finis ke-{finis}!</h1><p>Lihat layar, menunggu tim lain.</p></section>
    </div>
  );
  return (
    <div className="konsol">
      <Kepala detik={detik}>Balapan {game.nomor}/{game.total}</Kepala>
      {habis ? <WaktuHabis /> : nakhoda && game.langkah === 'pilih' ? <PilihKapal {...props} /> : <Peran {...props} jalan={mulai} />}
      {gerak.jalur === 'cadangan' && !habis && <p className="joystick-jalur" role="status">Lewat internet, gerakan bisa sedikit telat.</p>}
    </div>
  );
}

function PilihKapal({ game, t, kirim }: Props) {
  const [pilihan, setPilihan] = useState<Kapal | null>(null);
  const diterima = game.kapal[t] ?? null;
  const pakai = pilihan ?? diterima;
  const kirimRef = useRef(kirim);
  useEffect(() => { kirimRef.current = kirim; });
  // Diulang sampai laptop membalas dengan kapal yang sama. Mengirim dua kali tidak mengubah apa pun.
  useEffect(() => {
    if (!pilihan || pilihan === diterima) return;
    const lagi = () => void kirimRef.current({ kapal: pilihan }).catch(() => {});
    lagi();
    const id = setInterval(lagi, ULANG_KIRIM);
    return () => clearInterval(id);
  }, [pilihan, diterima]);
  return (
    <>
      <h1 className="dayung-tim">Kamu nakhoda {TIM[t]!.nama}. Pilih kapal</h1>
      <div className="daftar-kapal">
        {KAPAL.map((k) => (
          <button key={k} className="kartu-kapal" aria-pressed={pakai === k} onClick={() => setPilihan(k)}>
            <img src={`/3d/${k}-kartu.webp`} alt="" width={320} height={200} />
            <strong>{SIFAT[k].nama}</strong>
            <span className="ringkas">{SIFAT[k].ringkas}</span>
            {(['laju', 'belok', 'tahan'] as const).map((s) => (
              <span key={s} className="nilai" aria-label={`${SEBUTAN[s]} ${SIFAT[k].nilai[s]} dari 5`}><span>{SEBUTAN[s]}</span><i style={{ width: `${SIFAT[k].nilai[s] * 20}%` }} /></span>
            ))}
          </button>
        ))}
      </div>
      <p className="peran" role="status">{pakai && pakai !== diterima ? `Mengirim ${SIFAT[pakai].nama}…` : pakai ? `${SIFAT[pakai].nama} dipakai. Menunggu tim lain, masih bisa ganti.` : 'Kalau waktunya habis, kamu memakai Bahtera.'}</p>
    </>
  );
}
const ULANG_KIRIM = 2_500;
const SEBUTAN = { laju: 'Laju', belok: 'Belok', tahan: 'Kokoh' } as const;

/** Tombol item ditahan minimal selama ini, supaya tetap terkirim di jalur cadangan yang lambat. */
const LAMA_TEKAN = 600;

function Nakhoda({ game, t, saya, pemain, gerak, jalan }: Props & { jalan: boolean }) {
  const aku = pemain.find((p) => p.id === saya);
  const irama = iramaNakhoda(game.tim.length);
  const { atur, lepas } = gerak;
  // Harus tetap sama, juga saat jalurnya berganti: joystick kembali ke tengah kalau ini berganti.
  const arah = useRef({ x: 0, tekan: false });
  const setir = useMemo(() => {
    const kirim = () => atur(arah.current.x, arah.current.tekan ? -1 : 0, irama);
    return { kirim, atur: (x: number) => { arah.current.x = x; kirim(); }, lepas };
  }, [atur, lepas, irama]);
  // Dihitung, bukan ya/tidak: ketukan beruntun memperpanjang tekanannya.
  const [tekan, setTekan] = useState(0);
  useEffect(() => {
    if (!tekan) return;
    arah.current.tekan = true;
    setir.kirim();
    const id = setTimeout(() => {
      arah.current.tekan = false;
      setir.kirim();
    }, LAMA_TEKAN);
    return () => clearTimeout(id);
  }, [tekan, setir]);
  const item = game.item[t] ?? null;
  return (
    <>
      <h1 className="dayung-tim">Kamu nakhoda {TIM[t]!.nama}</h1>
      <p className="peran">Sentuh di mana saja di kotak ini, lalu geser kiri atau kanan.</p>
      <Joystick mendatar gerak={setir} warna={WARNA_TIM[t]!.ui}>
        {aku && <Avatar id={aku.avatar} />}
      </Joystick>
      <button
        className={`tombol-item ${item && jalan ? 'isi' : ''}`} aria-disabled={!item || !jalan}
        // Tetap mengirim walau HP belum tahu ada item: kabarnya bisa telat sedetik, sedangkan laptop sudah tahu.
        onPointerDown={() => { if (jalan) setTekan((n) => n + 1); }} onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => { if (jalan && !e.repeat && (e.key === ' ' || e.key === 'Enter')) setTekan((n) => n + 1); }}
      >
        {item ? <><IkonItem item={item} /> <strong>{NAMA_ITEM[item]}</strong></> : <span>Ambil bintang untuk dapat item</span>}
      </button>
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
        <span>{jalan ? 'Makin cepat, makin kencang' : game.langkah === 'pilih' ? `${nakhoda ?? 'Nakhoda'} sedang memilih kapal` : `Nakhodamu ${nakhoda ?? 'sedang dipilih'}`}</span>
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
  return <div className="konsol hasil-konsol"><AkhirTim tim={baca.data.tim} skorTim={baca.data.skorTim} saya={saya} pemain={pemain} nama="Balap Bahtera" /></div>;
}
