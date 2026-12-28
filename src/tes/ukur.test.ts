import { expect, it } from 'vitest';
import { nilai, ringkas } from './ukur';

it('meringkas jeda dan pesan hilang', () => {
  expect(ringkas([], 10)).toBeNull();
  expect(ringkas([30, 10, 20, 200], 5)).toEqual({ tengah: 30, terburuk: 200, hilang: 20 });
});

it('menilai sambungan', () => {
  expect(nilai({ tengah: 12, terburuk: 40, hilang: 0 })).toBe('lancar');
  expect(nilai({ tengah: 90, terburuk: 200, hilang: 3 })).toBe('lumayan');
  expect(nilai({ tengah: 20, terburuk: 40, hilang: 30 })).toBe('tersendat');
});
