import { useState } from 'react';
import { Galat, IkonBenar } from '../../ui';
import { BelumTerkirim, DataRusak, Kepala, pakaiKirim, SkorSaya, WaktuHabis } from '../Hp';
import { buatPengaturan } from '../Pilihan';
import type { PropsPemain } from '../tipe';
import { pakaiSisa } from '../waktu';
import { Kanvas } from './Kanvas';
import { GambarPublik, JUMLAH_GILIRAN, RahasiaGambar, WAKTU_GAMBAR } from './tipe';

export const GambarPengaturan = buatPengaturan(
  'Gambar dan Tebak',
  'Satu orang menggambar di HP, yang lain menebak dari layar.',
  { judul: 'Jumlah giliran', pilihan: JUMLAH_GILIRAN },
  { judul: 'Waktu menggambar', pilihan: WAKTU_GAMBAR, satuan: ' detik' },
);

export function GambarPlayer(props: PropsPemain) {
  const baca = GambarPublik.safeParse(props.data);
  if (!baca.success) return <DataRusak />;
  const isi = { ...props, game: baca.data };
  if (baca.data.hasil) return <Hasil {...isi} />;
  return baca.data.penggambar === props.saya ? <Menggambar key={props.roundId} {...isi} /> : <Menebak key={props.roundId} {...isi} />;
}

type Props = PropsPemain & { game: GambarPublik };

function Menggambar({ game, roundId, rahasia, tersambung, kirim }: Props) {
  const detik = Math.ceil(pakaiSisa(roundId, game.sisa, true) / 1000);
  const baca = RahasiaGambar.safeParse(rahasia);
  return (
    <>
      <Kepala detik={detik}>Giliran {game.nomor}/{game.total}: kamu menggambar</Kepala>
      {!baca.success ? <p role="status">Mengambil kata…</p> : (
        <>
          <h1 className="kata-rahasia">{baca.data.kata}</h1>
          <Kanvas awal={baca.data.gambar} tersambung={tersambung} kirim={kirim} />
          <p className="petunjuk">Jangan menulis huruf atau angka.</p>
        </>
      )}
    </>
  );
}

function Menebak({ game, roundId, saya, pemain, kirim }: Props) {
  const [teks, setTeks] = useState('');
  const [terakhir, setTerakhir] = useState('');
  const detik = Math.ceil(pakaiSisa(roundId, game.sisa, true) / 1000);
  const berhasil = game.benar.includes(saya);
  const jumlah = game.jumlahTebak[saya] ?? 0;
  const { mengirim, gagal, kirimkan } = pakaiKirim(kirim, jumlah);
  const nama = pemain.find((p) => p.id === game.penggambar)?.nama ?? 'Temanmu';
  return (
    <>
      <Kepala mengirim={mengirim} detik={detik}>Giliran {game.nomor}/{game.total}</Kepala>
      {berhasil ? (
        <section className="status-besar benar" role="status">
          <IkonBenar />
          <h1>Benar!</h1>
          <p>Jangan bocorkan ke yang lain, ya.</p>
        </section>
      ) : detik === 0 && !mengirim ? <WaktuHabis /> : (
        <>
          <h1 className="pertanyaan">{nama} sedang menggambar. Gambar apa itu?</h1>
          <p className="petunjuk">Lihat layar. Petunjuk: {game.panjang.join(' + ')} huruf.</p>
          {gagal && <BelumTerkirim />}
          {!gagal && !mengirim && terakhir && jumlah > 0 && <Galat>“{terakhir}” belum tepat. Tebak lagi!</Galat>}
          <form
            className="formulir"
            onSubmit={(e) => {
              e.preventDefault();
              const isi = teks.trim();
              if (!isi || mengirim) return;
              setTerakhir(isi);
              setTeks('');
              void kirimkan({ jenis: 'tebak', teks: isi });
            }}
          >
            <label htmlFor="tebak">Tebakanmu</label>
            <input id="tebak" value={teks} onChange={(e) => setTeks(e.target.value)} maxLength={40} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="send" />
            <button className="tombol" disabled={mengirim || !teks.trim()}>Tebak</button>
          </form>
        </>
      )}
    </>
  );
}

function Hasil({ game, saya, pemain }: Props) {
  const { kata, poin } = game.hasil!;
  const punyaku = poin[saya] ?? 0;
  const menggambar = game.penggambar === saya;
  const judul = menggambar ? (punyaku ? 'Gambarmu tertebak!' : 'Belum tertebak') : punyaku ? 'Tebakanmu benar!' : 'Belum tertebak';
  return (
    <section className={`status-besar ${punyaku ? 'benar' : ''}`} role="status">
      <h1>{judul}</h1>
      <p className="poin">+{punyaku}</p>
      <p>Jawaban: <strong>{kata}</strong></p>
      <SkorSaya pemain={pemain} saya={saya} />
    </section>
  );
}
