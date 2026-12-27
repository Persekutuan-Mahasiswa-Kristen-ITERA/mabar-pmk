import { useEffect, useState } from 'react';
import { peringkat } from '../../core/room';
import { Galat, IkonBenar, IkonSalah } from '../../ui';
import type { PropsPemain } from '../tipe';
import { pakaiSisa } from '../waktu';
import { Bentuk, HURUF } from './Bentuk';
import { KuisPublik, type Jawaban, type SoalPublik } from './tipe';

/** Kalau layar belum mengakui jawaban selama ini, pemain boleh mengirim ulang. */
const TUNGGU_BUKTI = 4_000;

export function KuisPlayer(props: PropsPemain) {
  const hasil = KuisPublik.safeParse(props.data);
  if (!hasil.success) return <p role="alert">Data soal tidak terbaca. Muat ulang halaman ini.</p>;
  return props.tahap === 'ronde'
    ? <Ronde key={props.roundId} {...props} kuis={hasil.data} />
    : <Hasil {...props} kuis={hasil.data} />;
}

type Props = PropsPemain & { kuis: KuisPublik };

function Ronde({ kuis, roundId, saya, kirim }: Props) {
  const [status, setStatus] = useState<'pilih' | 'mengirim' | 'gagal'>('pilih');
  const sisa = pakaiSisa(roundId, kuis.sisa, true);
  const detik = Math.ceil(sisa / 1000);

  const jawab = async (jawaban: Jawaban) => {
    if (status === 'mengirim') return;
    setStatus('mengirim');
    try {
      await kirim(jawaban);
    } catch {
      setStatus('gagal');
    }
  };

  useEffect(() => {
    if (status !== 'mengirim') return;
    const t = setTimeout(() => setStatus('gagal'), TUNGGU_BUKTI);
    return () => clearTimeout(t);
  }, [status]);

  // Hanya layar yang tahu jawaban sudah diterima.
  const sudah = kuis.sudah.includes(saya);
  return (
    <>
      <p className="kuis-kepala">
        <span role="status">{!sudah && status === 'mengirim' ? 'Mengirim…' : `Soal ${kuis.nomor}/${kuis.total}`}</span>
        <strong role="timer" aria-label={`Sisa ${detik} detik`} className={detik <= 5 ? 'genting' : ''}>{detik}</strong>
      </p>
      {sudah ? (
        <section className="status-besar" role="status">
          <IkonBenar />
          <h1>Terkirim</h1>
          <p>Tunggu yang lain, lihat layar.</p>
        </section>
      ) : detik === 0 && status !== 'mengirim' ? (
        <section className="status-besar" role="status">
          <h1>Waktu habis</h1>
        </section>
      ) : (
        <>
          <h1 className="pertanyaan">{kuis.soal.pertanyaan}</h1>
          {status === 'gagal' && <Galat>Belum terkirim. Coba kirim lagi.</Galat>}
          <Jawab soal={kuis.soal} jawab={jawab} mati={status === 'mengirim'} />
        </>
      )}
    </>
  );
}

function Jawab({ soal, jawab, mati }: { soal: SoalPublik; jawab(j: Jawaban): void; mati: boolean }) {
  switch (soal.tipe) {
    case 'benar_salah':
      return (
        <div className="opsi-hp">
          {[true, false].map((nilai, i) => (
            <button key={i} className={`warna-${i}`} disabled={mati} onClick={() => jawab({ tipe: 'benar_salah', nilai })}>
              <Bentuk nomor={i} /> {nilai ? 'Benar' : 'Salah'}
            </button>
          ))}
        </div>
      );
    case 'pilihan_ganda':
      return (
        <div className="opsi-hp">
          {soal.opsi.map((teks, i) => (
            <button key={i} className={`warna-${i}`} disabled={mati} onClick={() => jawab({ tipe: 'pilihan_ganda', nilai: i })}>
              <Bentuk nomor={i} /> <b>{HURUF[i]}</b> <span>{teks}</span>
            </button>
          ))}
        </div>
      );
    case 'pilih_banyak':
      return <PilihBanyak soal={soal} jawab={jawab} mati={mati} />;
    case 'urutkan':
      return <Urutkan soal={soal} jawab={jawab} mati={mati} />;
    case 'isian':
      return <Isian jawab={jawab} mati={mati} />;
  }
}

function PilihBanyak({ soal, jawab, mati }: { soal: SoalPublik; jawab(j: Jawaban): void; mati: boolean }) {
  const [pilih, setPilih] = useState<number[]>([]);
  const perlu = soal.jumlahKunci ?? 1;
  const ganti = (i: number) =>
    setPilih((p) => (p.includes(i) ? p.filter((n) => n !== i) : p.length < perlu ? [...p, i] : p));
  return (
    <>
      <p className="petunjuk">Pilih {perlu} jawaban ({pilih.length}/{perlu})</p>
      <div className="opsi-hp">
        {soal.opsi.map((teks, i) => (
          <button key={i} className={`warna-${i}`} aria-pressed={pilih.includes(i)} disabled={mati} onClick={() => ganti(i)}>
            <span className="centang">{pilih.includes(i) && <IkonBenar />}</span> <b>{HURUF[i]}</b> <span>{teks}</span>
          </button>
        ))}
      </div>
      <button className="tombol" disabled={mati || pilih.length !== perlu} onClick={() => jawab({ tipe: 'pilih_banyak', nilai: pilih })}>Kirim</button>
    </>
  );
}

function Urutkan({ soal, jawab, mati }: { soal: SoalPublik; jawab(j: Jawaban): void; mati: boolean }) {
  const [urut, setUrut] = useState<number[]>([]);
  return (
    <>
      <p className="petunjuk">Ketuk sesuai urutan, dari yang pertama.</p>
      <div className="opsi-hp">
        {soal.opsi.map((teks, i) => {
          const posisi = urut.indexOf(i);
          return (
            <button
              key={i} className={`warna-${i}`} aria-pressed={posisi >= 0} disabled={mati || posisi >= 0}
              aria-label={posisi >= 0 ? `${teks}, urutan ${posisi + 1}` : teks}
              onClick={() => setUrut((u) => (u.includes(i) ? u : [...u, i]))}
            >
              <span className="centang">{posisi >= 0 && posisi + 1}</span> <span>{teks}</span>
            </button>
          );
        })}
      </div>
      <div className="berdua">
        <button className="tombol kedua" disabled={mati || urut.length === 0} onClick={() => setUrut([])}>Ulang</button>
        <button className="tombol" disabled={mati || urut.length !== soal.opsi.length} onClick={() => jawab({ tipe: 'urutkan', nilai: urut })}>Kirim</button>
      </div>
    </>
  );
}

function Isian({ jawab, mati }: { jawab(j: Jawaban): void; mati: boolean }) {
  const [teks, setTeks] = useState('');
  return (
    <form
      className="formulir"
      onSubmit={(e) => {
        e.preventDefault();
        if (teks.trim()) jawab({ tipe: 'isian', nilai: teks });
      }}
    >
      <label htmlFor="isian">Jawabanmu</label>
      <input id="isian" value={teks} onChange={(e) => setTeks(e.target.value)} maxLength={60} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="send" />
      <button className="tombol" disabled={mati || !teks.trim()}>Kirim</button>
    </form>
  );
}

function Hasil({ kuis, saya, pemain }: Props) {
  const nilai = kuis.hasil[saya];
  const aku = peringkat(pemain).find((p) => p.id === saya);
  const [kelas, judul] = !nilai
    ? ['kosong', 'Tidak menjawab']
    : nilai.ketepatan === 1
      ? ['benar', 'Benar!']
      : nilai.ketepatan > 0
        ? ['sebagian', 'Benar sebagian']
        : ['salah', 'Belum tepat'];
  return (
    <section className={`status-besar ${kelas}`} role="status">
      {nilai && (nilai.ketepatan > 0 ? <IkonBenar /> : <IkonSalah />)}
      <h1>{judul}</h1>
      <p className="poin">+{nilai?.poin ?? 0}</p>
      <p>Jawaban: <strong>{kuis.kunci}</strong></p>
      {aku && <p>Skor {aku.skor}, peringkat {aku.posisi} dari {pemain.length}</p>}
    </section>
  );
}
