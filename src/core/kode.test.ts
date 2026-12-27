import { afterEach, describe, expect, it, vi } from 'vitest';
import { buatId, buatKode, HURUF_KODE, POLA_KODE } from './kode';

afterEach(() => vi.unstubAllGlobals());

describe('kode dan id', () => {
  it('kode selalu 4 karakter dari huruf yang diizinkan, dan semua huruf terpakai', () => {
    const terpakai = new Set<string>();
    for (let i = 0; i < 2000; i++) {
      const kode = buatKode();
      expect(kode).toMatch(POLA_KODE);
      for (const h of kode) terpakai.add(h);
    }
    expect(terpakai.size).toBe(HURUF_KODE.length);
  });

  it('buatId tetap jalan tanpa crypto.randomUUID (http lewat IP lokal)', () => {
    const asli = crypto;
    vi.stubGlobal('crypto', { getRandomValues: (a: Uint8Array<ArrayBuffer>) => asli.getRandomValues(a) });
    expect(buatId()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
