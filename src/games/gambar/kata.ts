/** Kata yang bisa digambar dengan satu jari. Hanya dimuat di laptop. */
export const KATA_GAMBAR: readonly string[] = [
  'bahtera', 'salib', 'gereja', 'merpati', 'domba', 'ikan', 'Alkitab', 'mahkota', 'lilin', 'roti',
  'anggur', 'pelangi', 'unta', 'singa', 'malaikat', 'bintang', 'harpa', 'jangkar', 'kaktus', 'ular',
  'gajah', 'jerapah', 'kucing', 'ayam', 'bebek', 'monyet', 'kura-kura', 'kupu-kupu', 'laba-laba', 'siput',
  'sepeda', 'mobil', 'kereta api', 'pesawat', 'helikopter', 'roket', 'kapal selam', 'payung', 'kacamata', 'sepatu',
  'topi', 'tas', 'kunci', 'jam', 'lampu', 'gunting', 'pensil', 'sikat gigi', 'tangga', 'kipas angin',
  'televisi', 'laptop', 'gitar', 'drum', 'bola', 'balon', 'layang-layang', 'robot', 'rumah', 'jembatan',
  'pohon', 'bunga', 'matahari', 'bulan', 'awan', 'hujan', 'gunung', 'pulau', 'api', 'petir',
  'pisang', 'semangka', 'nanas', 'durian', 'telur', 'es krim', 'sate', 'kopi', 'kue ulang tahun', 'permen',
];

/** Nama lain yang juga diterima sebagai tebakan benar. */
export const SINONIM: Readonly<Record<string, readonly string[]>> = {
  bahtera: ['kapal', 'perahu', 'bahtera Nuh', 'kapal Nuh'],
  merpati: ['burung', 'burung merpati'],
  domba: ['kambing', 'biri-biri'],
  Alkitab: ['kitab', 'Injil', 'kitab suci'],
  televisi: ['tv', 'tivi'],
  petir: ['kilat', 'halilintar'],
  pulau: ['pantai'],
  kopi: ['teh', 'secangkir kopi'],
  'kereta api': ['kereta'],
  pesawat: ['pesawat terbang'],
  'kipas angin': ['kipas'],
  'kue ulang tahun': ['kue', 'kue ultah'],
  jam: ['jam tangan', 'jam dinding'],
  lampu: ['bohlam'],
  gereja: ['rumah gereja'],
  bunga: ['kembang'],
  anggur: ['buah anggur'],
  pensil: ['pena', 'pulpen'],
};
