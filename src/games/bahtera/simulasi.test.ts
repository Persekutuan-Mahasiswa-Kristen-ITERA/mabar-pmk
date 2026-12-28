import { describe, expect, it } from 'vitest';
import { cari, di, FINIS, SAMPEL } from './lintasan';
import { langkah, siapkan, urutkan, type Kemudi } from './simulasi';

/** Main sampai semua finis, 30 langkah per detik. */
function balap(kemudi: (b: ReturnType<typeof siapkan>, t: number) => Kemudi[], jumlah = 1, batas = 200) {
  const b = siapkan(jumlah);
  let t = 0;
  for (; t < batas && b.some((x) => x.finis === null); t += 1 / 30) langkah(b, kemudi(b, t), t, 1 / 30);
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
    const [kiri, kanan] = [siapkan(1), siapkan(1)];
    for (let i = 0; i < 60; i++) {
      langkah(kiri, [{ setir: -1, tenaga: 0.5 }], 0, 1 / 60);
      langkah(kanan, [{ setir: 1, tenaga: 0.5 }], 0, 1 / 60);
    }
    expect(kanan[0]!.x).toBeGreaterThan(kiri[0]!.x + 1);
  });

  it('dua bahtera tidak saling menembus', () => {
    const b = siapkan(2);
    const benturan: string[] = [];
    for (let i = 0; i < 300; i++) {
      benturan.push(...langkah(b, [{ setir: 1, tenaga: 0.7 }, { setir: -1, tenaga: 0.7 }], 0, 1 / 60).map((x) => x.jenis));
      expect(Math.hypot(b[0]!.x - b[1]!.x, b[0]!.z - b[1]!.z)).toBeGreaterThan(4.5);
    }
    expect(benturan).toContain('bahtera');
  });

  it('urutan: yang finis dulu, lalu yang paling jauh', () => {
    expect(urutkan([{ s: 500, finis: null }, { s: FINIS, finis: 80 }, { s: 900, finis: null }, { s: FINIS, finis: 75 }])).toEqual([3, 1, 2, 0]);
  });
});
