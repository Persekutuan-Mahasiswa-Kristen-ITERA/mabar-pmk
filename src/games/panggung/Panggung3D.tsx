import { useEffect, useRef, useState, type ReactNode } from 'react';
import { pakaiToko } from '../../core/toko';
import { kualitasGambar } from '../../grafis/kualitas';
import type { Tempat } from './adegan';
import type { OrangPentas, Pentas } from './pentas';

const muat = () => import('./adegan');
export const siapkanPanggung = () => void muat().catch(() => {});

/** Tempat 3D di belakang panel game. Kalau WebGL gagal, panelnya memenuhi layar seperti biasa. */
export function Panggung3D({ orang, kelas, tempat = 'panggung', children }: { tempat?: Tempat; orang: readonly OrangPentas[]; kelas: string; children: ReactNode }) {
  const wadah = useRef<HTMLDivElement>(null);
  const adegan = useRef<Pentas | null>(null);
  const terkini = useRef(orang);
  const [gagal, setGagal] = useState(false);
  const [tersendat, setTersendat] = useState(false);
  const { kualitas } = pakaiToko(kualitasGambar);
  useEffect(() => {
    terkini.current = orang;
    if (adegan.current) adegan.current.orang = orang;
  });
  useEffect(() => {
    let batal = false;
    muat().then(({ buatPentas }) => buatPentas(tempat, wadah.current!, kualitas)).then((p) => {
      if (batal) return p.tutup();
      p.orang = terkini.current;
      p.tersendat = () => setTersendat(true);
      adegan.current = p;
      setGagal(false);
    }).catch(() => !batal && setGagal(true));
    return () => {
      batal = true;
      adegan.current?.tutup();
      adegan.current = null;
      setTersendat(false);
    };
  }, [kualitas, tempat]);
  return (
    <section className={`adegan pentas ${gagal ? 'tanpa-3d' : ''}`}>
      <div ref={wadah} className="adegan-kanvas" aria-hidden />
      <div className={`pentas-isi ${kelas}`}>{children}</div>
      {gagal && <p className="pentas-gagal" role="alert">Gambar 3D tidak bisa tampil di laptop ini. Permainan tetap jalan.</p>}
      {tersendat && kualitas === 'tinggi' && (
        <p className="tawar-rendah" role="status">Gambarnya tersendat. <button className="tombol" onClick={() => kualitasGambar.ganti('rendah')}>Pakai kualitas rendah</button></p>
      )}
    </section>
  );
}
