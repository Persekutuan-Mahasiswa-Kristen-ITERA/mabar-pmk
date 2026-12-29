import { useEffect, useRef, useState, type ReactNode } from 'react';
import { pakaiToko } from '../core/toko';
import { kualitasGambar } from '../grafis/kualitas';
import type { Dermaga, IsiDermaga } from './dermaga';

const muat = () => import('./dermaga');

/** Latar 3D untuk lobby dan podium. `children`: tampilan biasa, dipakai selama memuat dan kalau WebGL gagal. */
export function Dermaga3D({ children, ...isi }: IsiDermaga & { children: ReactNode }) {
  const wadah = useRef<HTMLDivElement>(null);
  const adegan = useRef<Dermaga | null>(null);
  const terkini = useRef<IsiDermaga>(isi);
  const [siap, setSiap] = useState(false);
  const { kualitas } = pakaiToko(kualitasGambar);
  useEffect(() => {
    terkini.current = isi;
    if (adegan.current) adegan.current.isi = isi;
  });
  useEffect(() => {
    let batal = false;
    muat().then(({ buatDermaga }) => buatDermaga(wadah.current!, kualitas)).then((d) => {
      if (batal) return d.tutup();
      d.isi = terkini.current;
      adegan.current = d;
      setSiap(true);
    }).catch(() => {});
    return () => {
      batal = true;
      adegan.current?.tutup();
      adegan.current = null;
      setSiap(false);
    };
  }, [kualitas]);
  return (
    <>
      <div ref={wadah} className={`dermaga ${siap ? 'siap' : ''}`} aria-hidden />
      <div className={siap ? 'hanya-baca' : 'cadangan'}>{children}</div>
    </>
  );
}
