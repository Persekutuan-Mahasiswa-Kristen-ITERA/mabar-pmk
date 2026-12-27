/** Tanpa 0, O, 1, I, dan L supaya tidak tertukar saat diketik. */
export const HURUF_KODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const POLA_KODE = /^[A-HJKMNP-Z2-9]{4}$/i;

export function buatKode(): string {
  // Byte di atas kelipatan terakhir dibuang supaya semua huruf berpeluang sama.
  const batas = 256 - (256 % HURUF_KODE.length);
  let kode = '';
  while (kode.length < 4) {
    const [byte = 0] = crypto.getRandomValues(new Uint8Array(1));
    if (byte < batas) kode += HURUF_KODE[byte % HURUF_KODE.length];
  }
  return kode;
}

/** `crypto.randomUUID` tidak ada di http biasa (uji lewat IP lokal), jadi ada cadangannya. */
export function buatId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const hex = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}
