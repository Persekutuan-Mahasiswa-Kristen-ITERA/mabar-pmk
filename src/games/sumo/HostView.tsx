import { gambarAvatar } from '../../core/avatar';
import { buatHost3D } from '../gerak/Host3D';
import { Gelanggang, type BingkaiSumo, type PanelSumo } from './gelanggang';
import type { LaporanSumo } from './logika';
import { JARI_AWAL, PUSAT } from './simulasi';

export { siapkanSumo } from './gelanggang';

/** Tampak atas sederhana, hanya kalau 3D gagal. */
function Denah({ isi: { orang, arena, jari } }: { isi: PanelSumo }) {
  const j = JARI_AWAL + 20;
  return (
    <svg className="denah" viewBox={`${PUSAT.x - j} ${PUSAT.y - j} ${j * 2} ${j * 2}`} aria-hidden>
      <circle cx={PUSAT.x} cy={PUSAT.y} r={arena} fill="#d9a968" stroke="#3a2016" strokeWidth={8} />
      {orang.map(({ id, nomor, avatar, warna, bola }) => bola && (
        <g key={id} transform={`translate(${bola.x} ${bola.y})`}>
          <circle r={jari} fill={warna} stroke="#3a2016" strokeWidth={4} />
          <image href={gambarAvatar(avatar)} x={-jari * 0.75} y={-jari * 0.75} width={jari * 1.5} height={jari * 1.5} />
          <text y={-jari - 6} textAnchor="middle">{nomor}</text>
        </g>
      ))}
    </svg>
  );
}

export const SumoHost = buatHost3D<LaporanSumo, BingkaiSumo, PanelSumo>({
  nama: 'Sumo Bola',
  ajakan: 'Dorong yang lain ke air. Lantainya runtuh dari pinggir!',
  buat: (masukan, kabari) => new Gelanggang(masukan, kabari),
  Info: ({ isi }) => <span>{isi.bertahan} masih bertahan</span>,
  Denah,
});
