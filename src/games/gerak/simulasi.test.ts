import { expect, it } from 'vitest';
import type { Arah } from '../../core/gerak';
import { Rombongan, terhalang } from '../labirin/awak';
import { arahTim, buatLabirin, JARI, majuBola, petak, sampaiTujuan, UKURAN } from '../labirin/simulasi';
import { buatPadang, LAMA_BAWA, LAMA_JATUH, majuPadang, POIN_EMAS, POIN_MANNA, samakanOrang } from '../manna/simulasi';
import { jariArena, jariBola, majuSumo, PUSAT, susunBola } from '../sumo/simulasi';
import { acakBenih } from './acak';

const DT = 1 / 60;

it('labirin: semua petak tersambung, bisa ditamatkan, dan bola tidak menembus dinding', () => {
  for (let benih = 0; benih < 60; benih++) {
    const l = buatLabirin(benih);
    expect(Math.max(...l.jauh)).toBeLessThan(Infinity);
    let b: [number, number] = [0.5, 0.5];
    let langkah = 0;
    for (; langkah < 60 / DT && !sampaiTujuan(b); langkah++) {
      // Menuju tetangga yang lebih dekat ke tujuan lewat pusat petaknya.
      const p = petak(...b);
      const [x, y] = [p % UKURAN, Math.floor(p / UKURAN)];
      const t = ([[1, 0], [0, 1], [-1, 0], [0, -1]] as const).map(([dx, dy]) => [x + dx, y + dy] as const)
        .find(([a, c]) => a >= 0 && c >= 0 && a < UKURAN && c < UKURAN && l.jauh[c * UKURAN + a] === l.jauh[p]! - 1
          && !l.dinding.some(([x1, y1, x2, y2]) => (a !== x ? x1 === x2 && x1 === Math.max(a, x) && y1 === y : y1 === y2 && y1 === Math.max(c, y) && x1 === x)));
      const tuju = t ?? [x, y];
      // Rapikan dulu ke tengah lorong.
      const [ex, ey] = [tuju[0] + 0.5 - b[0], tuju[1] + 0.5 - b[1]];
      const lurus = tuju[0] !== x ? { x: Math.sign(ex), y: ey * 4 } : { x: ex * 4, y: Math.sign(ey) };
      const n = Math.max(1, Math.hypot(lurus.x, lurus.y));
      b = majuBola(b, { x: lurus.x / n, y: lurus.y / n }, DT, l);
    }
    expect(sampaiTujuan(b), `benih ${benih} di ${b}`).toBe(true);
  }
});

it('labirin: didorong asal ke mana pun, bola tetap di jarak aman dari dinding', () => {
  const acak = acakBenih(3);
  const l = buatLabirin(5);
  let b: [number, number] = [0.5, 0.5];
  let arah = { x: 1, y: 0 };
  for (let i = 0; i < 20_000; i++) {
    if (i % 20 === 0) { const s = acak() * Math.PI * 2; arah = { x: Math.cos(s), y: Math.sin(s) }; }
    b = majuBola(b, arah, DT, l);
    const dekat = Math.min(...l.dinding.map(([x1, y1, x2, y2]) => Math.hypot(b[0] - Math.min(x2, Math.max(x1, b[0])), b[1] - Math.min(y2, Math.max(y1, b[1])))));
    expect(dekat).toBeGreaterThan(JARI * 0.75);
  }
});

it('labirin: tarikan berlawanan saling meniadakan, yang terputus tidak dihitung', () => {
  const arah: Record<string, Arah | null> = { a: { x: 1, y: 0 }, b: { x: -1, y: 0 }, c: null };
  expect(arahTim(['a', 'b'], (id) => arah[id]!).x).toBe(0);
  expect(arahTim(['a', 'c'], (id) => arah[id]!).x).toBe(1);
  // `gerak` milik laptop menerima batas basi sebagai parameter kedua; nomor urut anggota tidak boleh masuk ke sana.
  const gerak = (id: string, basi = 600) => (basi < 600 ? null : arah[id]!);
  expect(arahTim(['a', 'a'], gerak).x).toBe(1);
  expect(arahTim([], () => null)).toEqual({ x: 0, y: 0 });
});

it('labirin: kawan yang berlari di belakang tidak menembus dinding dan tidak tertinggal', () => {
  const acak = acakBenih(8);
  const l = buatLabirin(21);
  let b: [number, number] = [0.5, 0.5];
  const r = new Rombongan(4, b, l);
  let arah = { x: 1, y: 0 };
  for (let i = 0; i < 12_000; i++) {
    if (i % 25 === 0) { const s = acak() * Math.PI * 2; arah = { x: Math.cos(s), y: Math.sin(s) }; }
    b = majuBola(b, arah, DT, l);
    const lama = [...r.kawan];
    r.maju(DT, b);
    r.kawan.forEach((k, n) => {
      const pindah = Math.hypot(k[0] - lama[n]![0], k[1] - lama[n]![1]);
      if (pindah < 0.3) expect(terhalang(lama[n]!, k, l)).toBe(false);
      expect(Math.hypot(k[0] - b[0], k[1] - b[1])).toBeLessThan(2.6);
    });
  }
});

it('manna: yang terdekat yang dapat, dan yang masih jatuh belum bisa diambil', () => {
  const p = buatPadang({});
  samakanOrang(p, ['a', 'b'], () => 0.5);
  p.berikut = 99;
  p.orang.set('a', { x: 300, y: 300 }).set('b', { x: 320, y: 300 });
  p.manna = [
    { id: 1, x: 325, y: 300, jatuh: 0, emas: false }, { id: 2, x: 300, y: 300, jatuh: 500, emas: true },
  ];
  expect(majuPadang(p, DT, () => null, () => 0.5).map((t) => t.id)).toEqual(['b']);
  for (let i = 0; i < 40; i++) majuPadang(p, DT, () => null, () => 0.5);
  expect(p.poin).toEqual({ b: POIN_MANNA, a: POIN_EMAS });
});

it('manna: pemain tetap di dalam arena, dan jumlah manna terbatas', () => {
  const acak = acakBenih(9);
  const p = buatPadang({});
  samakanOrang(p, ['a'], acak);
  for (let i = 0; i < 3600; i++) majuPadang(p, DT, () => ({ x: 1, y: 1 }), acak);
  expect(p.orang.get('a')!.x).toBeLessThan(1280);
  expect(p.orang.get('a')!.y).toBeLessThan(720);
  expect(p.manna.length).toBeLessThanOrEqual(8);
});

it('manna: tempat jatuhnya sudah diketahui sejak masih dibawa burung', () => {
  const p = buatPadang({});
  majuPadang(p, DT, () => null, () => 0.5);
  const { x, y, jatuh } = p.manna[0]!;
  expect(jatuh).toBeGreaterThan(LAMA_JATUH);
  p.berikut = 99;
  for (let t = 0; t < (LAMA_BAWA + LAMA_JATUH) / 1000; t += DT) majuPadang(p, DT, () => null, () => 0.5);
  expect(p.manna).toMatchObject([{ x, y, jatuh: 0 }]);
});

it('manna: yang bertumpuk pelan-pelan terpisah', () => {
  const p = buatPadang({});
  samakanOrang(p, ['a', 'b'], () => 0.5);
  for (let i = 0; i < 120; i++) majuPadang(p, DT, () => null, () => 0.5);
  const [a, b] = [p.orang.get('a')!, p.orang.get('b')!];
  expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(50);
});

it('sumo: 30 pemain muat tanpa bertumpuk, dan diam saja pun rondenya berakhir', () => {
  const ids = Array.from({ length: 30 }, (_, i) => `p${i}`);
  const r = jariBola(30);
  const bola = susunBola(ids);
  const xs = [...bola.values()];
  for (let i = 0; i < 30; i++) for (let j = 0; j < i; j++) expect(Math.hypot(xs[i]!.x - xs[j]!.x, xs[i]!.y - xs[j]!.y)).toBeGreaterThan(r);
  const jatuh = majuSumo(bola, DT, () => null, r, jariArena(30_000, 30_000)).jatuh;
  expect(jatuh).toHaveLength(30);
});

it('sumo: yang ditabrak kencang terpental ke luar', () => {
  const bola = new Map([['a', { x: PUSAT.x - 200, y: PUSAT.y, vx: 700, vy: 0 }], ['b', { x: PUSAT.x + 120, y: PUSAT.y, vx: 0, vy: 0 }]]);
  let jatuh: string[] = [];
  for (let i = 0; i < 240 && !jatuh.length; i++) jatuh = majuSumo(bola, DT, (id) => (id === 'a' ? { x: 1, y: 0 } : null), 45, 330).jatuh;
  expect(jatuh).toEqual(['b']);
});
