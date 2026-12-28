import { describe, expect, it } from 'vitest';
import { ARUS, BATU, cari, di, FINIS, letak, PETI, SAMPEL } from './lintasan';
import { bukaArena, LAMA_GOYAH, langkah, siapkan, undi, urutkan, type Kemudi } from './simulasi';

/** Main sampai semua finis, 30 langkah per detik. */
function balap(kemudi: (b: ReturnType<typeof siapkan>, t: number) => Kemudi[], jumlah = 1, batas = 200) {
  const b = siapkan(jumlah);
  const arena = bukaArena(b);
  let t = 0;
  for (; t < batas && b.some((x) => x.finis === null); t += 1 / 30) langkah(arena, kemudi(b, t), t, 1 / 30);
  return { b, t };
}

describe('lintasan', () => {
  it('tidak bersilang dengan dirinya, dan letak titik bisa dibaca balik', () => {
    for (const s of [30, 300, 555, 1000]) {
      const p = di(s);
      const c = cari(p.x - p.tz * 6, p.z + p.tx * 6, s + 5);
      expect(c.s).toBeCloseTo(s, -0.5);
      expect(c.samping).toBeCloseTo(6, 0);
    }
    SAMPEL.forEach((a, i) => SAMPEL.slice(i + 60).forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(a.lebar + 15)));
  });
});

describe('simulasi bahtera', () => {
  it('mengetuk kencang jauh lebih cepat, tetapi tanpa ketukan pun tetap finis sebelum waktu habis', () => {
    const penuh = balap(() => [{ setir: null, tenaga: 1 }]).t;
    const kosong = balap(() => [{ setir: null, tenaga: 0 }]).t;
    expect(penuh).toBeGreaterThan(55);
    expect(penuh).toBeLessThan(85);
    expect(kosong).toBeGreaterThan(penuh * 1.5);
    expect(kosong).toBeLessThan(150);
  });

  it('setir ditahan ke satu sisi, atau tidak disentuh: lebih lambat, tidak keluar sungai, tidak macet', () => {
    const rapi = balap(() => [{ setir: null, tenaga: 0.6 }]).t;
    for (const setir of [-1, 0, 1]) {
      const { b, t } = balap((semua) => {
        const c = cari(semua[0]!.x, semua[0]!.z, semua[0]!.s);
        expect(Math.abs(c.samping)).toBeLessThan(c.sampel.lebar);
        return [{ setir, tenaga: 0.6 }];
      });
      expect(b[0]!.finis).not.toBeNull();
      expect(t).toBeGreaterThan(rapi);
    }
  });

  it('menyetir ke kanan berarti belok kanan', () => {
    const [kiri, kanan] = [bukaArena(siapkan(1)), bukaArena(siapkan(1))];
    for (let i = 0; i < 60; i++) {
      langkah(kiri, [{ setir: -1, tenaga: 0.5 }], 0, 1 / 60);
      langkah(kanan, [{ setir: 1, tenaga: 0.5 }], 0, 1 / 60);
    }
    expect(kanan.bahtera[0]!.x).toBeGreaterThan(kiri.bahtera[0]!.x + 1);
  });

  it('dua bahtera tidak saling menembus', () => {
    const b = siapkan(2);
    const arena = bukaArena(b);
    const benturan: string[] = [];
    for (let i = 0; i < 300; i++) {
      benturan.push(...langkah(arena, [{ setir: 1, tenaga: 0.7 }, { setir: -1, tenaga: 0.7 }], 0, 1 / 60).map((x) => x.jenis));
      expect(Math.hypot(b[0]!.x - b[1]!.x, b[0]!.z - b[1]!.z)).toBeGreaterThan(4.5);
    }
    expect(benturan).toContain('bahtera');
  });

  it('urutan: yang finis dulu, lalu yang paling jauh', () => {
    expect(urutkan([{ s: 500, finis: null }, { s: FINIS, finis: 80 }, { s: 900, finis: null }, { s: FINIS, finis: 75 }])).toEqual([3, 1, 2, 0]);
  });

  const taruh = (jumlah: number, ...s: number[]) => {
    const arena = bukaArena(siapkan(jumlah));
    arena.bahtera.forEach((b, i) => { const p = di(s[i]!); Object.assign(b, { x: p.x, z: p.z, s: s[i]!, arah: Math.atan2(p.tx, -p.tz) }); });
    return arena;
  };
  const diam: Kemudi = { setir: null, tenaga: 0 };
  const jalan = (arena: ReturnType<typeof bukaArena>, detik: number, kemudi: Kemudi[]) => {
    const hasil = [];
    for (let t = 0; t < detik; t += 1 / 60) hasil.push(...langkah(arena, kemudi.map((k) => ({ ...k, pakai: k.pakai && t === 0 })), t, 1 / 60, () => 0.99));
    return hasil;
  };

  it('peti memberi satu item dan muncul lagi; yang sudah memegang item tidak mengambil', () => {
    const p = PETI[1]!;
    const arena = taruh(1, p.s - 3);
    expect(jalan(arena, 1.5, [diam]).filter((x) => x.jenis === 'peti')).toEqual([{ tim: 0, jenis: 'peti', item: 'pelindung' }]);
    expect(arena.peti.filter((x) => x > 0)).toHaveLength(1);
    const penuh = taruh(1, p.s - 3);
    penuh.bahtera[0]!.item = 'angin';
    expect(jalan(penuh, 1.5, [diam])).toEqual([]);
  });

  it('angin menambah laju, dan item hanya terpakai sekali', () => {
    const [biasa, cepat] = [taruh(1, 700 - 90), taruh(1, 700 - 90)];
    cepat.bahtera[0]!.item = 'angin';
    jalan(biasa, 2, [diam]);
    expect(jalan(cepat, 2, [{ ...diam, pakai: true }]).filter((x) => x.jenis === 'pakai')).toHaveLength(1);
    expect(cepat.bahtera[0]!.s).toBeGreaterThan(biasa.bahtera[0]!.s + 5);
    expect(cepat.bahtera[0]!.item).toBeNull();
  });

  it('ombak hanya mengenai yang di depan, dan pelindung menahannya sekali', () => {
    const arena = taruh(4, 440, 480, 500, 400);
    arena.bahtera[0]!.item = 'ombak';
    arena.bahtera[2]!.pelindung = 9;
    const hasil = jalan(arena, 3, [{ ...diam, pakai: true }, diam, diam, diam]).filter((x) => x.jenis === 'terhempas' || x.jenis === 'tangkis');
    expect(hasil).toEqual([{ tim: 1, jenis: 'terhempas' }, { tim: 2, jenis: 'tangkis' }]);
    expect(arena.bahtera[2]!.pelindung).toBe(0);
    expect(LAMA_GOYAH).toBeLessThan(3);
  });

  it('batu bisa dilewati dari dua sisi, dan peti serta arus tidak menempel batu', () => {
    for (const b of BATU) {
      const { lebar } = di(b.s);
      expect(Math.max(lebar - b.samping, lebar + b.samping) - b.r).toBeGreaterThan(8);
      for (const p of PETI) expect(Math.hypot(p.x - b.x, p.z - b.z)).toBeGreaterThan(7);
      for (const a of ARUS) for (let s = a.s; s < a.s + a.panjang; s += 4) { const l = letak(s, a.pecahan); expect(Math.hypot(l.x - b.x, l.z - b.z)).toBeGreaterThan(5); }
    }
  });

  it('yang tertinggal lebih sering mendapat angin', () => {
    const angin = (posisi: number) => Array.from({ length: 100 }, (_, i) => undi(posisi, 4, i / 100)).filter((x) => x === 'angin').length;
    expect(angin(4)).toBeGreaterThan(angin(1) * 1.8);
    expect(undi(1, 1, 0.99)).toBe('pelindung');
  });
});
