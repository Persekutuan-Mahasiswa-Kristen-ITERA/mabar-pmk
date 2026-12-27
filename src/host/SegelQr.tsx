import { renderSVG } from 'uqr';

/** QR di dalam cincin emas bersegmen dengan tulisan melingkar, mengikuti bentuk segel PMK. */
export function SegelQr({ alamat }: { alamat: string }) {
  return (
    <div className="segel" role="img" aria-label={`QR menuju ${alamat}`}>
      <svg viewBox="0 0 400 400" aria-hidden>
        <defs>
          <path id="busur-atas" d="M28 200a172 172 0 0 1 344 0" />
          <path id="busur-bawah" d="M15 200a185 185 0 0 0 370 0" />
        </defs>
        <circle cx="200" cy="200" r="190" className="segel-pita" />
        <circle cx="200" cy="200" r="195" className="segel-putar" pathLength={72} />
        <circle cx="200" cy="200" r="163" className="segel-emas" />
        <circle cx="200" cy="200" r="161" className="segel-isi" />
        <text textAnchor="middle"><textPath href="#busur-atas" startOffset="50%">Scan untuk gabung</textPath></text>
        <text textAnchor="middle"><textPath href="#busur-bawah" startOffset="50%">Persekutuan Mahasiswa Kristen ITERA</textPath></text>
      </svg>
      <div className="qr" dangerouslySetInnerHTML={{ __html: renderSVG(alamat, { border: 0 }) }} />
    </div>
  );
}
