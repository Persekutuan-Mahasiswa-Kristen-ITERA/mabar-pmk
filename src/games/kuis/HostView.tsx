import { IkonBenar } from '../../ui';
import { hitungSudah, Papan, Timer, ukuran } from '../Layar';
import { warnaPeserta } from '../gerak/warna';
import type { OrangPentas, Sikap } from '../panggung/pentas';
import { Panggung3D } from '../panggung/Panggung3D';
import type { PropsHost } from '../tipe';
import { Bentuk, HURUF } from './Bentuk';
import type { StateKuis } from './logika';
import { publikkan, teksKunci, type SoalTampil } from './soal';
import type { SoalPublik } from './tipe';

const PETUNJUK: Record<SoalPublik['tipe'], (s: SoalPublik) => string> = {
  benar_salah: () => 'Benar atau salah?',
  pilihan_ganda: () => 'Pilih satu jawaban di HP.',
  pilih_banyak: (s) => `Pilih ${s.jumlahKunci} jawaban di HP, lalu kirim.`,
  urutkan: () => 'Ketuk di HP sesuai urutan yang benar.',
  isian: () => 'Ketik jawabanmu di HP.',
};

/** Benar atau salah baru terlihat setelah ronde selesai: layarnya dilihat semua orang. */
function sikap(state: StateKuis, id: string): Sikap {
  const jawaban = state.jawaban[id];
  if (state.tahap === 'ronde') return jawaban ? 'sudah' : 'pikir';
  if (!jawaban) return 'diam';
  return !jawaban.ketepatan ? 'salah' : jawaban.ketepatan === 1 ? 'benar' : 'sebagian';
}

export function KuisHost({ state, pemain }: PropsHost<StateKuis>) {
  const tampil = state.soal[state.indeks]!;
  const soal = publikkan(tampil);
  const hasil = state.tahap !== 'ronde';
  const { gambar } = tampil.soal;
  const orang = pemain.map((p, i): OrangPentas => ({
    id: p.id, nama: p.nama, avatar: p.avatar, warna: warnaPeserta(i), terputus: p.terputusSejak !== null,
    sikap: sikap(state, p.id), poin: hasil ? state.jawaban[p.id]?.poin : undefined,
  }));
  return (
    <Panggung3D orang={orang} kelas={`kuis ${hasil ? 'kuis-hasil' : ''}`}>
      <p className="kuis-info"><strong>Soal {state.indeks + 1} dari {state.soal.length}</strong> {state.kategori}</p>
      <div className="kuis-soal">
        {/* Kalau gagal dimuat, `alt` jangan sampai tertulis di layar. */}
        {gambar && <img key={gambar.berkas} src={`/soal/${gambar.berkas}`} alt={gambar.alt} onError={(e) => { e.currentTarget.hidden = true; }} />}
        <h2 className={ukuran(soal.pertanyaan)}>{soal.pertanyaan}</h2>
        {!hasil && (
          <Timer mulaiPada={state.mulaiPada} durasi={state.durasi} />
        )}
      </div>
      {hasil ? (
        <div className="kuis-bawah">
          <Kunci tampil={tampil} />
          <Papan pemain={pemain} tambah={(id) => state.jawaban[id]?.poin} />
        </div>
      ) : (
        <>
          <Opsi soal={soal} />
          <p className="kuis-info">
            <span>{PETUNJUK[soal.tipe](soal)}</span>
            <strong>{hitungSudah(pemain, (id) => Object.hasOwn(state.jawaban, id))} sudah menjawab</strong>
          </p>
        </>
      )}
    </Panggung3D>
  );
}

function Opsi({ soal }: { soal: SoalPublik }) {
  if (soal.tipe === 'isian') return null;
  const opsi = soal.tipe === 'benar_salah' ? ['Benar', 'Salah'] : soal.opsi;
  return (
    <ul className="opsi-layar">
      {opsi.map((teks, i) => (
        <li key={i} className={`warna-${i}`}>
          <Bentuk nomor={i} />
          {soal.tipe !== 'benar_salah' && soal.tipe !== 'urutkan' && <strong>{HURUF[i]}</strong>}
          <span>{teks}</span>
        </li>
      ))}
    </ul>
  );
}

function Kunci({ tampil: { soal } }: { tampil: SoalTampil }) {
  const isi =
    soal.tipe === 'urutkan' ? soal.item : soal.tipe === 'pilih_banyak' ? soal.kunci.map((n) => soal.opsi[n]!) : [teksKunci(soal)];
  const Daftar = soal.tipe === 'urutkan' ? 'ol' : 'ul';
  return (
    <div className="kunci">
      <h3><IkonBenar /> {soal.tipe === 'urutkan' ? 'Urutan yang benar' : 'Jawaban benar'}</h3>
      <Daftar className={isi.length > 1 ? 'banyak' : ''}>{isi.map((t) => <li key={t}>{t}</li>)}</Daftar>
      {soal.sumber && <p>{soal.sumber}</p>}
    </div>
  );
}
