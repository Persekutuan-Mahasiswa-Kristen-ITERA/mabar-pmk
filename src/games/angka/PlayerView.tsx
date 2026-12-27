import { useState } from 'react';
import { BelumTerkirim, DataRusak, Kepala, pakaiKirim, SkorSaya, Terkirim, WaktuHabis } from '../Hp';
import { buatPengaturan } from '../Pilihan';
import type { PropsPemain } from '../tipe';
import { pakaiSisa } from '../waktu';
import { AngkaPublik, JUMLAH_RONDE, MAKS_ANGKA, tulisAngka, WAKTU_TEBAK } from './tipe';

export const AngkaPengaturan = buatPengaturan(
  'Tebak Angka',
  'Semua menebak angka dari pertanyaan di layar. Yang paling dekat menang.',
  { judul: 'Jumlah ronde', pilihan: JUMLAH_RONDE },
  { judul: 'Waktu menebak', pilihan: WAKTU_TEBAK, satuan: ' detik' },
);

export function AngkaPlayer(props: PropsPemain) {
  const baca = AngkaPublik.safeParse(props.data);
  if (!baca.success) return <DataRusak />;
  return baca.data.hasil ? <Hasil {...props} game={baca.data} /> : <Ronde key={props.roundId} {...props} game={baca.data} />;
}

type Props = PropsPemain & { game: AngkaPublik };

/** "1.000.000" jadi 1000000. Koma tetap terlihat, tapi bagian di belakangnya tidak dihitung ("12,5" jadi 12). */
const bersihkan = (teks: string) => {
  const [bulat = '', ...koma] = teks.replace(/[^\d,]/g, '').split(',');
  const angka = bulat.replace(/^0+(?=\d)/, '').slice(0, String(MAKS_ANGKA).length);
  return koma.length && angka ? `${angka},${koma.join('').slice(0, 2)}` : angka;
};

function Ronde({ game, roundId, saya, kirim }: Props) {
  const [teks, setTeks] = useState('');
  const detik = Math.ceil(pakaiSisa(roundId, game.sisa, true) / 1000);
  const sudah = game.sudah.includes(saya);
  const { mengirim, gagal, kirimkan } = pakaiKirim(kirim, sudah);
  const nilai = teks === '' ? null : Number(teks.split(',')[0]);
  return (
    <>
      <Kepala mengirim={mengirim} detik={detik}>Ronde {game.nomor}/{game.total}</Kepala>
      {sudah ? <Terkirim /> : detik === 0 && !mengirim ? <WaktuHabis /> : (
        <>
          <h1 className="pertanyaan">{game.pertanyaan}</h1>
          {gagal && <BelumTerkirim />}
          <form className="formulir" onSubmit={(e) => { e.preventDefault(); if (nilai !== null) void kirimkan({ nilai }); }}>
            <label htmlFor="angka">Tebakanmu{game.satuan && ` (${game.satuan})`}, angka bulat</label>
            <input
              id="angka" className="isian-angka" inputMode="numeric" autoComplete="off" enterKeyHint="send"
              value={teks}
              onChange={(e) => setTeks(bersihkan(e.target.value))}
            />
            <button className="tombol" disabled={mengirim || nilai === null}>Kirim</button>
          </form>
        </>
      )}
    </>
  );
}

const JUDUL = ['Paling dekat!', 'Terdekat kedua', 'Terdekat ketiga'];

function Hasil({ game, saya, pemain }: Props) {
  const { jawaban, tebakan } = game.hasil!;
  const aku = tebakan[saya];
  return (
    <section className={`status-besar ${!aku ? '' : aku.urutan === 1 ? 'benar' : aku.poin > 0 ? 'sebagian' : 'salah'}`} role="status">
      <h1>{!aku ? 'Tidak menebak' : (JUDUL[aku.urutan - 1] ?? 'Masih jauh')}</h1>
      <p className="poin">+{aku?.poin ?? 0}</p>
      {aku && <p>Tebakanmu: {tulisAngka(aku.nilai, { tahun: game.tahun })}</p>}
      <p>Jawaban: <strong>{tulisAngka(jawaban, game)}</strong></p>
      <SkorSaya pemain={pemain} saya={saya} />
    </section>
  );
}
