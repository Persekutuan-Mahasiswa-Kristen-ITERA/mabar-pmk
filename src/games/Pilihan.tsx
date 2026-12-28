import { useState } from 'react';
import type { PropsPengaturan } from './tipe';

interface PropsPilihan<T> {
  judul: string;
  nama: string;
  nilai: T | null;
  opsi: { nilai: NoInfer<T>; teks: string; mati?: boolean }[];
  ubah(nilai: NoInfer<T>): void;
  kolom?: number;
}

/** Satu baris pilihan di halaman pengaturan. */
export function Pilihan<T extends string | number>({ judul, nama, nilai, opsi, ubah, kolom = 3 }: PropsPilihan<T>) {
  return (
    <fieldset>
      <legend>{judul}</legend>
      <div className="pilihan" style={{ gridTemplateColumns: `repeat(${kolom}, 1fr)` }}>
        {opsi.map((o) => (
          <label key={o.nilai}>
            <input type="radio" name={nama} checked={o.nilai === nilai} disabled={o.mati} onChange={() => ubah(o.nilai)} />
            {o.teks}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface Isian {
  judul: string;
  pilihan: readonly number[];
  /** Kalau tidak diisi, pilihan tengah. */
  awal?: number;
  satuan?: string;
}

/** Pengaturan untuk game yang cukup memilih jumlah dan waktu. */
export const buatPengaturan = (nama: string, cara: string, jumlah: Isian, waktu: Isian) =>
  function Pengaturan({ mulai, batal }: PropsPengaturan) {
    const [n, setN] = useState(awal(jumlah));
    const [w, setW] = useState(awal(waktu));
    const opsi = (isian: Isian) => isian.pilihan.map((nilai) => ({ nilai, teks: `${nilai}${isian.satuan ?? ''}` }));
    return (
      <form className="formulir pengaturan" onSubmit={(e) => { e.preventDefault(); mulai({ jumlah: n, waktu: w }); }}>
        <h1>{nama}</h1>
        <p>{cara}</p>
        <Pilihan judul={jumlah.judul} nama="jumlah" nilai={n} ubah={setN} opsi={opsi(jumlah)} kolom={jumlah.pilihan.length} />
        {waktu.pilihan.length > 1 && <Pilihan judul={waktu.judul} nama="waktu" nilai={w} ubah={setW} opsi={opsi(waktu)} kolom={waktu.pilihan.length} />}
        <div className="aksi-bawah">
          <button className="tombol">Mulai</button>
          <button type="button" className="tombol kedua" onClick={batal}>Batal</button>
        </div>
      </form>
    );
  };

const awal = ({ pilihan, awal: nilai }: Isian) => nilai ?? pilihan[Math.floor(pilihan.length / 2)]!;
