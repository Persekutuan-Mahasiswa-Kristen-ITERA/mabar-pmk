/** Bentuk penanda opsi, supaya bisa dibedakan tanpa warna: segitiga, belah ketupat, lingkaran, persegi. */
const BENTUK = [
  <path key="a" d="M12 3 22 21H2Z" />,
  <path key="b" d="M12 1.5 22.5 12 12 22.5 1.5 12Z" />,
  <circle key="c" cx="12" cy="12" r="10" />,
  <rect key="d" x="3" y="3" width="18" height="18" rx="2" />,
];
export const HURUF = ['A', 'B', 'C', 'D'];

export const Bentuk = ({ nomor }: { nomor: number }) => (
  <svg className="bentuk" viewBox="0 0 24 24" fill="currentColor" aria-hidden>{BENTUK[nomor % 4]}</svg>
);
