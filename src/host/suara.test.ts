import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { AVATAR_ID, gambarAvatar } from '../core/avatar';
import { KAPAL } from '../games/bahtera/kapal';
import { TIM } from '../games/bahtera/tipe';
import { bunyiUntuk, type Tanda } from './suara';

const lobby = (pemain: number): Tanda => ({ pemain, ronde: null });
const main = (id: string, tahap: 'ronde' | 'hasil' | 'juara' = 'ronde', langkah = ''): Tanda => ({ pemain: 3, ronde: { id, tahap, langkah } });

it('memilih bunyi dari perubahan room', () => {
  expect(bunyiUntuk(lobby(1), lobby(2))).toBe('gabung');
  expect(bunyiUntuk(lobby(2), lobby(1))).toBeNull();
  expect(bunyiUntuk(lobby(3), main('1'))).toBe('mulai');
  expect(bunyiUntuk(main('1'), main('1'))).toBeNull();
  expect(bunyiUntuk(main('1'), main('1', 'ronde', 'balap'))).toBe('langkah');
  expect(bunyiUntuk(main('1'), main('1', 'hasil'))).toBe('hasil');
  expect(bunyiUntuk(main('1', 'hasil'), main('2'))).toBe('ronde');
  expect(bunyiUntuk(main('2', 'hasil'), main('2', 'juara'))).toBe('juara');
  expect(bunyiUntuk(main('2', 'juara'), lobby(3))).toBeNull();
});

it('semua gambar karakter dan bahtera ada', () => {
  for (const id of AVATAR_ID) for (const rasa of ['biasa', 'senang', 'sedih'] as const) expect(existsSync(`public${gambarAvatar(id, rasa)}`)).toBe(true);
  for (const kapal of KAPAL) for (const { gambar } of TIM) expect(existsSync(`public/3d/${kapal}-${gambar}.webp`)).toBe(true);
});
