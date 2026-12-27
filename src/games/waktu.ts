import { useEffect, useRef, useState } from 'react';

/** Hitung mundur lokal dari sisa waktu kiriman host, tanpa membandingkan jam kedua perangkat. */
export function pakaiSisa(kunci: string, sisaMs: number, jalan: boolean): number {
  const akhir = useRef({ kunci: '', pada: 0 });
  const [sisa, setSisa] = useState(sisaMs);

  useEffect(() => {
    const pada = performance.now() + sisaMs;
    // Selisih kecil hanya goyangan jaringan; angka di layar jangan ikut melompat.
    if (akhir.current.kunci !== kunci || Math.abs(akhir.current.pada - pada) > 700) akhir.current = { kunci, pada };
    const hitung = () => setSisa(Math.max(0, akhir.current.pada - performance.now()));
    hitung();
    if (!jalan) return;
    const id = setInterval(hitung, 100);
    return () => clearInterval(id);
  }, [kunci, sisaMs, jalan]);

  return sisa;
}
