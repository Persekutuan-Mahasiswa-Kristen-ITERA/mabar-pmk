import { describe, expect, it } from 'vitest';
import { ITEM } from './item';
import { KAPAL, type Kapal } from './kapal';
import { ARUS, BATU, beda, cari, di, FINIS, letak, PANJANG, CAHAYA, PUSARAN, putaranKe, SAMPEL } from './lintasan';
import { bukaArena, LAMA_GOYAH, langkah, siapkan, undi, urutkan, type Kemudi } from './simulasi';

/** Main sampai semua finis, 30 langkah per detik. */
function balap(kemudi: (b: ReturnType<typeof siapkan>, t: number) => Kemudi[], jumlah = 1, batas = 400, kapal: Kapal[] = []) {
  const b = siapkan(jumlah, kapal);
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
const n = SAMPEL.length;
    SAMPEL.forEach((a, i) => SAMPEL.forEach((b, j) => {
      if (Math.min(Math.abs(i - j), n - Math.abs(i - j)) > 45) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(a.lebar + b.lebar + 20);
    }));
  });

  it('sirkuit tertutup: putaran bersambung dan terus bertambah', () => {
    const [awal, akhir] = [di(0), di(PANJANG)];
    expect(Math.hypot(awal.x - akhir.x, awal.z - akhir.z)).toBeLessThan(0.01);
    const [a, b] = [SAMPEL.at(-1)!, SAMPEL[0]!];
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeCloseTo(2, 0);
    const p = di(10);
    expect(cari(p.x, p.z, PANJANG + 4).s).toBeCloseTo(PANJANG + 10, 0);
    expect([20, 40, 40 + PANJANG, 40 + PANJANG * 2, FINIS + 5].map(putaranKe)).toEqual([1, 1, 2, 3, 3]);
    expect(beda(5, PANJANG - 5)).toBeCloseTo(10);
  });
});

describe('simulasi bahtera', () => {
  it('mengetuk kencang jauh lebih cepat, tetapi tanpa ketukan pun tetap finis sebelum waktu habis', () => {
    const penuh = balap(() => [{ setir: null, tenaga: 1 }]).t;
    const kosong = balap(() => [{ setir: null, tenaga: 0 }]).t;
    expect(penuh).toBeGreaterThan(120);
    expect(penuh).toBeLessThan(180);
    expect(kosong).toBeGreaterThan(penuh * 1.5);
    expect(kosong).toBeLessThan(400);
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
      expect(Math.hypot(b[0]!.x - b[1]!.x, b[0]!.z - b[1]!.z)).toBeGreaterThan(3.2);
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

  /** Satu bahtera tepat di belakang sebuah titik, menghadap ke sana. */
  const dekati = ({ x, z, s }: { x: number; z: number; s: number }) => {
    const arena = taruh(1, s);
    const p = di(s);
    Object.assign(arena.bahtera[0]!, { x: x - p.tx * 3, z: z - p.tz * 3, s: s - 3 });
    return arena;
  };

  it('cahaya memberi satu item dan muncul lagi; yang sudah memegang item tidak mengambil', () => {
    const arena = dekati(CAHAYA[1]!);
    expect(jalan(arena, 1, [diam]).filter((x) => x.jenis === 'cahaya')).toEqual([{ tim: 0, jenis: 'cahaya', item: 'ikan' }]);
    expect(arena.cahaya.filter((x) => x > 0)).toHaveLength(1);
    const penuh = dekati(CAHAYA[1]!);
    penuh.bahtera[0]!.item = 'angin';
    expect(jalan(penuh, 1, [diam])).toEqual([]);
  });

  it('angin dan ikan besar menambah laju, dan item hanya terpakai sekali', () => {
    const maju = (item: 'angin' | 'ikan' | null) => {
      const arena = taruh(1, 580);
      arena.bahtera[0]!.item = item;
      const hasil = jalan(arena, 2, [{ ...diam, pakai: true }]);
      expect(hasil.filter((x) => x.jenis === 'pakai')).toHaveLength(item ? 1 : 0);
      expect(arena.bahtera[0]!.item).toBeNull();
      return arena.bahtera[0]!.s;
    };
    const biasa = maju(null);
    expect(maju('angin')).toBeGreaterThan(biasa + 5);
    expect(maju('ikan')).toBeGreaterThan(biasa + 8);
  });

  it('arus cepat mendorong jauh lebih kencang, dan masih terasa sebentar setelah lewat', () => {
    const laju = (geser: number) => {
      const a = ARUS[1]!;
      const p = di(a.s - 2);
      const { x, z } = letak(a.s - 2, a.pecahan);
      const arena = taruh(1, a.s - 2);
      Object.assign(arena.bahtera[0]!, { x: x + p.tz * geser, z: z - p.tx * geser });
      const hasil = jalan(arena, 1.4, [{ setir: 0, tenaga: 0.5 }]);
      return { maju: arena.bahtera[0]!.s - a.s, arus: hasil.filter((h) => h.jenis === 'arus').length, sisa: arena.bahtera[0]!.deras };
    };
    const [kena, luput] = [laju(0), laju(9)];
    expect([kena.arus, luput.arus]).toEqual([1, 0]);
    expect(kena.maju).toBeGreaterThan(luput.maju * 1.6);
    expect(kena.sisa).toBeGreaterThan(0);
  });

  it('ombak hanya mengenai yang di depan, dan pelindung menahannya sekali', () => {
    const arena = taruh(4, 440, 475, 505, 400);
    arena.bahtera[0]!.item = 'ombak';
    arena.bahtera[2]!.pelindung = 9;
    const hasil = jalan(arena, 3, [{ ...diam, pakai: true }, diam, diam, diam]).filter((x) => x.jenis === 'terhempas' || (x.jenis === 'tangkis' && x.tim === 2));
    expect(hasil).toEqual([{ tim: 1, jenis: 'terhempas' }, { tim: 2, jenis: 'tangkis' }]);
    expect(arena.bahtera[2]!.pelindung).toBe(0);
    expect(LAMA_GOYAH).toBeLessThan(3);
  });

  it('jala tertinggal di belakang pemakainya dan menjerat yang menabraknya, sekali', () => {
    const arena = taruh(2, 120, 100);
    arena.bahtera[0]!.item = 'jala';
    const hasil = jalan(arena, 2.5, [{ ...diam, pakai: true }, diam]);
    expect(hasil.filter((x) => x.jenis === 'terjala')).toEqual([{ tim: 1, jenis: 'terjala' }]);
    expect(arena.jala).toEqual([]);
  });

  it('kabut menutupi semua lawan kecuali yang terlindung', () => {
    const arena = taruh(3, 440, 480, 400);
    arena.bahtera[0]!.item = 'kabut';
    arena.bahtera[2]!.pelindung = 9;
    jalan(arena, 0.1, [{ ...diam, pakai: true }, diam, diam]);
    expect(arena.bahtera.map((b) => b.kabut > 0)).toEqual([false, true, false]);
  });

  it('kail menarik yang terdekat di depan; tanpa sasaran jadi dorongan pendek', () => {
    const arena = taruh(3, 440, 520, 480);
    arena.bahtera[0]!.item = 'kail';
    jalan(arena, 0.1, [{ ...diam, pakai: true }, diam, diam]);
    expect([arena.bahtera[0]!.kailKe, arena.bahtera[0]!.kail > 0]).toEqual([2, true]);
    const sendiri = taruh(1, 440);
    sendiri.bahtera[0]!.item = 'kail';
    jalan(sendiri, 0.1, [{ ...diam, pakai: true }]);
    expect([sendiri.bahtera[0]!.kail, sendiri.bahtera[0]!.angin > 0]).toEqual([0, true]);
  });

  it('rintangan bisa dilewati, dan cahaya serta arus tidak menempel batu', () => {
    for (const b of [...BATU, ...PUSARAN]) {
      const { lebar } = di(b.s);
      expect(Math.max(lebar - b.samping, lebar + b.samping) - b.r).toBeGreaterThan(8);
      for (const p of CAHAYA) expect(Math.hypot(p.x - b.x, p.z - b.z)).toBeGreaterThan(b.r + 3);
      for (const a of ARUS) for (let s = a.s; s < a.s + a.panjang; s += 4) { const l = letak(s, a.pecahan); expect(Math.hypot(l.x - b.x, l.z - b.z)).toBeGreaterThan(b.r + 1.5); }
    }
  });

  it('kapalnya berbeda tetapi seimbang', () => {
    const waktu = KAPAL.map((kapal) => balap(() => [{ setir: null, tenaga: 0.8 }], 1, 400, [kapal]).t);
    expect(Math.max(...waktu) / Math.min(...waktu)).toBeLessThan(1.13);
  });

  it('yang tertinggal mendapat item pengejar, yang memimpin item bertahan', () => {
    const undian = (posisi: number) => Array.from({ length: 200 }, (_, i) => undi(posisi, 4, i / 200));
    const banyak = (posisi: number, pilih: string[]) => undian(posisi).filter((x) => pilih.includes(x)).length;
    expect(banyak(4, ['angin', 'ikan', 'kail'])).toBeGreaterThan(banyak(1, ['angin', 'ikan', 'kail']) * 2.5);
    expect(banyak(1, ['pelindung', 'jala'])).toBeGreaterThan(banyak(4, ['pelindung', 'jala']) * 4);
    expect(new Set([...undian(1), ...undian(4)])).toEqual(new Set(ITEM));
  });
});
