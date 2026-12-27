import { Avatar } from '../../ui';
import { BelumTerkirim, DataRusak, Kepala, pakaiJeda, pakaiKirim, SkorSaya, Terkirim, WaktuHabis } from '../Hp';
import { buatPengaturan } from '../Pilihan';
import type { PropsPemain } from '../tipe';
import { pakaiSisa } from '../waktu';
import { JUMLAH_RONDE, NgibulPublik, RahasiaNgibul, WAKTU_PETUNJUK } from './tipe';

export const NgibulPengaturan = buatPengaturan(
  'Siapa Ngibul?',
  'Semua mendapat kata yang sama, kecuali satu orang. Beri petunjuk bergiliran, lalu tebak siapa.',
  { judul: 'Jumlah ronde', pilihan: JUMLAH_RONDE },
  { judul: 'Waktu tiap petunjuk', pilihan: WAKTU_PETUNJUK, satuan: ' detik' },
);

export function NgibulPlayer(props: PropsPemain) {
  const baca = NgibulPublik.safeParse(props.data);
  if (!baca.success) return <DataRusak />;
  const isi = { ...props, game: baca.data };
  if (baca.data.hasil) return <Hasil {...isi} />;
  if (!baca.data.peserta.includes(props.saya)) {
    return (
      <section className="status-besar" role="status">
        <h1>Ronde sudah jalan</h1>
        <p>Kamu ikut mulai ronde berikutnya.</p>
      </section>
    );
  }
  return baca.data.langkah === 'petunjuk' ? <Petunjuk key={`${props.roundId}:${baca.data.giliran}`} {...isi} /> : <Voting key={props.roundId} {...isi} />;
}

type Props = PropsPemain & { game: NgibulPublik };

const kataSaya = (rahasia: unknown) => RahasiaNgibul.safeParse(rahasia).data?.kata ?? null;

function Petunjuk({ game, roundId, rahasia, saya, pemain, kirim }: Props) {
  const giliranku = game.giliran === saya;
  const detik = Math.ceil(pakaiSisa(`${roundId}:${game.giliran}`, game.sisa, true) / 1000);
  const { mengirim, gagal, kirimkan } = pakaiKirim(kirim, giliranku);
  const kata = kataSaya(rahasia);
  return (
    <>
      <Kepala mengirim={mengirim} detik={detik}>Ronde {game.nomor}/{game.total}</Kepala>
      <section className={`status-besar ${giliranku ? 'menang' : ''}`}>
        <p>Kata kamu</p>
        <h1>{kata ?? 'Mengambil kata…'}</h1>
        <p role="status">
          {giliranku
            ? 'Giliranmu! Sebutkan satu petunjuk dengan suara, tanpa menyebut katanya.'
            : `${pemain.find((p) => p.id === game.giliran)?.nama ?? 'Pemain'} sedang memberi petunjuk. Dengarkan baik-baik.`}
        </p>
      </section>
      {gagal && <BelumTerkirim />}
      {giliranku && <button className="tombol" disabled={mengirim} onClick={() => void kirimkan({ jenis: 'selesai' })}>Sudah, lanjut</button>}
    </>
  );
}

function Voting({ game, roundId, rahasia, saya, pemain, kirim }: Props) {
  const detik = Math.ceil(pakaiSisa(`${roundId}:voting`, game.sisa, true) / 1000);
  const sudah = game.sudah.includes(saya);
  // Pembicara terakhir yang mengetuk dua kali jangan sampai ikut memilih orang.
  const jeda = pakaiJeda();
  const { mengirim, gagal, kirimkan } = pakaiKirim(kirim, sudah);
  return (
    <>
      <Kepala mengirim={mengirim} detik={detik}>Kata kamu: {kataSaya(rahasia) ?? '…'}</Kepala>
      {sudah ? <Terkirim /> : detik === 0 && !mengirim ? <WaktuHabis /> : (
        <>
          <h1 className="pertanyaan">Siapa yang ngibul?</h1>
          {gagal && <BelumTerkirim />}
          <div className="opsi-orang baru-muncul">
            {pemain.filter((p) => p.id !== saya && game.peserta.includes(p.id)).map((p) => (
              <button key={p.id} disabled={mengirim} onClick={jeda(() => void kirimkan({ jenis: 'suara', target: p.id }))}>
                <Avatar id={p.avatar} /> <span className="nama">{p.nama}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function Hasil({ game, saya, pemain }: Props) {
  const h = game.hasil!;
  const aku = h.ngibul === saya;
  const poin = h.poin[saya] ?? 0;
  const nama = pemain.find((p) => p.id === h.ngibul)?.nama ?? 'pemain lain';
  const judul = aku ? (h.tertangkap ? 'Kamu ketahuan!' : 'Kamu lolos!') : poin ? 'Tebakanmu benar!' : h.suara[saya] ? 'Kamu terkecoh' : 'Tidak memilih';
  return (
    <section className={`status-besar ${poin ? 'benar' : aku || h.suara[saya] ? 'salah' : ''}`} role="status">
      <h1>{judul}</h1>
      <p className="poin">+{poin}</p>
      <p>{aku ? 'Ternyata katamu yang berbeda.' : `Yang ngibul: ${nama}.`}</p>
      <p>Kata pengibul <strong>{h.kataNgibul}</strong>, yang lain <strong>{h.kata}</strong></p>
      <SkorSaya pemain={pemain} saya={saya} />
    </section>
  );
}
