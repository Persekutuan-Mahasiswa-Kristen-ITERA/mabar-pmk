import { gambarAvatar } from '../../core/avatar';
import { buatHost3D } from '../gerak/Host3D';
import { pakaiNomor } from '../gerak/warna';
import { Padang, type BingkaiManna, type PanelManna } from './padang';
import type { LaporanManna } from './logika';
import { LAMA_JATUH, LEBAR, TINGGI } from './simulasi';

export { siapkanManna } from './padang';

/** Tampak atas sederhana, hanya kalau 3D gagal. */
function Denah({ isi: { orang, manna } }: { isi: PanelManna }) {
  return (
    <svg className="denah" viewBox={`0 0 ${LEBAR} ${TINGGI}`} aria-hidden>
      <rect width={LEBAR} height={TINGGI} rx={30} fill="#d9a968" stroke="#3a2016" strokeWidth={8} />
      {manna.map((m) => <circle key={m.id} cx={m.x} cy={m.y} r={18} fill={m.emas ? '#f4c64e' : '#fff6e2'} stroke="#3a2016" strokeWidth={5} opacity={m.jatuh > 0 ? 0.4 : 1} />)}
      {orang.map(({ id, nama, poin, avatar, warna, x, y }) => (
        <g key={id} transform={`translate(${x} ${y})`}>
          <circle r={34} fill={warna} stroke="#3a2016" strokeWidth={4} />
          <image href={gambarAvatar(avatar)} x={-27} y={-27} width={54} height={54} />
          <text y={-40} textAnchor="middle">{nama} {poin}</text>
        </g>
      ))}
    </svg>
  );
}

/** Peta kecil di tiap kotak layar: kameranya mengikuti satu orang, jadi manna di luar pandangannya perlu ditunjukkan. */
function Bilah({ isi: { orang, manna } }: { isi: PanelManna }) {
  // Lebih dari empat pemain berbagi satu kamera yang sudah memperlihatkan seluruh lapangan.
  if (orang.length > 4) return null;
  return (
    <ul className="peta-manna" data-n={orang.length}>
      {orang.map((aku) => (
        <li key={aku.id}>
          <svg viewBox={`0 0 ${LEBAR} ${TINGGI}`} role="img" aria-label={`Peta manna untuk ${aku.nama}`}>
            <rect width={LEBAR} height={TINGGI} />
            {manna.map((m) => (
              <g key={m.id} className={m.emas ? 'emas' : ''} transform={`translate(${m.x} ${m.y})`}>
                {m.jatuh > 0 && <circle r={44 + Math.min(1, m.jatuh / LAMA_JATUH) * 34} className="akan" />}
                <circle r={m.jatuh > 0 ? 16 : 32} className="roti" />
              </g>
            ))}
            {[...orang.filter((o) => o.id !== aku.id), aku].map((o) => <circle key={o.id} r={o === aku ? 54 : 36} className="orang" fill={o.warna} style={{ transform: `translate(${o.x}px, ${o.y}px)` }} />)}
          </svg>
        </li>
      ))}
    </ul>
  );
}

function Info({ isi: { orang } }: { isi: PanelManna }) {
  const tertinggi = Math.max(0, ...orang.map((o) => o.poin));
  const depan = orang.filter((o) => o.poin === tertinggi);
  const satu = depan[0] && (pakaiNomor(orang.length) ? `Nomor ${depan[0].nomor} (${depan[0].nama})` : depan[0].nama);
  return <span>{tertinggi === 0 ? 'Belum ada yang dapat' : `${depan.length === 1 ? satu : `${depan.length} orang`} memimpin, ${tertinggi} poin`}</span>;
}

export const MannaHost = buatHost3D<LaporanManna, BingkaiManna, PanelManna>({
  nama: 'Tangkap Manna',
  ajakan: 'Burung menjatuhkan manna, kejar! Yang emas nilainya tiga kali!',
  buat: (masukan, kabari) => new Padang(masukan, kabari),
  Info,
  Bilah,
  Denah,
});
