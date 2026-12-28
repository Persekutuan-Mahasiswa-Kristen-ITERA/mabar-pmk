import { describe, expect, it } from 'vitest';
import { bacaRute } from './rute';

describe('bacaRute', () => {
  it('mengenali beranda dan host, dengan atau tanpa garis miring di akhir', () => {
    expect(bacaRute('/')).toEqual({ halaman: 'beranda' });
    expect(bacaRute('/host')).toEqual({ halaman: 'host' });
    expect(bacaRute('/host/')).toEqual({ halaman: 'host' });
  });

  it('membaca kode room dan menjadikannya huruf besar', () => {
    expect(bacaRute('/play/ab2d')).toEqual({ halaman: 'play', kode: 'AB2D' });
  });

  it('mengenali halaman tes sambungan', () => {
    expect(bacaRute('/tes')).toEqual({ halaman: 'tes', kode: null });
    expect(bacaRute('/tes/ab2d')).toEqual({ halaman: 'tes', kode: 'AB2D' });
  });

  it.each(['/tes/0O1I', '/play', '/play/ABC', '/play/ABCDE', '/play/AB%20', '/play/ABCD/x', '/play/0O1I', '/play/ABCL', '/lain'])(
    'menolak %s',
    (path) => expect(bacaRute(path)).toEqual({ halaman: 'tidak-ada' }),
  );
});
