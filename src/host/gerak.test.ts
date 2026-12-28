import { expect, it } from 'vitest';
import { jedaCadangan } from '../player/gerak';
import { GerakHost } from './gerak';

it('memakai arah terbaru, menolak yang menyalip atau rusak, dan melupakan yang basi', () => {
  let jam = 0;
  const g = new GerakHost(() => jam);
  expect(g.arah('a')).toBeNull();
  g.terima('a', [10, 100, 0]);
  expect(g.arah('a')).toEqual({ x: 1, y: 0 });
  g.terima('a', [9, 0, 100]);
  g.terima('a', [11, 999, 0]);
  g.terima('a', 'rusak');
  expect(g.arah('a')).toEqual({ x: 1, y: 0 });
  // Diagonal tidak boleh lebih cepat.
  g.terima('a', [12, 100, 100]);
  expect(Math.hypot(g.arah('a')!.x, g.arah('a')!.y)).toBeCloseTo(1);
  jam = 2600;
  expect(g.arah('a')).toBeNull();
  // Jam HP mundur (refresh) tetap diterima setelah yang lama basi.
  g.terima('a', [1, 0, 50]);
  expect(g.arah('a')).toEqual({ x: 0, y: 0.5 });
});

it('jalur cadangan tidak melewati kuota 100 kejadian per detik', () => {
  // Terburuk: tekan-lepas terus, dan pesan berhenti jedanya separuh.
  for (let n = 1; n <= 30; n++) expect((n * 2 * 2 * 1000) / (1.5 * jedaCadangan(n))).toBeLessThanOrEqual(90);
});
