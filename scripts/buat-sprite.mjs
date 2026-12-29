/**
 * Menggambar semua sprite SVG ke `public/sprites/`. Jalankan: `node scripts/buat-sprite.mjs`.
 * Ubah gambarnya di sini, jangan di berkas hasilnya.
 */
import { mkdirSync, writeFileSync } from 'node:fs';

const TINTA = '#281E18';
const PUTIH = '#FFFFFF';
const EMAS = '#C9A227';
const EMAS_MUDA = '#F0CF63';
const COKLAT = '#7A4A1E';
const KREM = '#F8EFDC';
const HIJAU = '#2E7D4F';
const MERAH = '#B3412F';
const PIPI = '#E79A7F';
const DAUN = '#63B870';
const DAUN_TUA = '#3E8E57';
const BATA = '#D07A4A';

const garis = `stroke="${TINTA}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const bentuk = (d, isi) => `<path d="${d}" fill="${isi}" ${garis}/>`;
const bulat = (x, y, rx, isi, ry = rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${isi}" ${garis}/>`;
const goresan = (d, tebal = 5) => `<path d="${d}" fill="none" stroke="${TINTA}" stroke-width="${tebal}" stroke-linecap="round" stroke-linejoin="round"/>`;
const noda = (x, y, rx, isi, ry = rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${isi}"/>`;
/** Garis berwarna yang punya outline, untuk ekor dan kaki tipis. */
const tali = (d, isi, tebal = 5) => goresan(d, tebal + 7) + `<path d="${d}" fill="none" stroke="${isi}" stroke-width="${tebal}" stroke-linecap="round" stroke-linejoin="round"/>`;
const lapis = (nama, ...isi) => `<g id="${nama}">${isi.join('')}</g>`;

/** Wajah dipakai semua karakter: mata di (x tiap mata, y), mulut di (mx, my). */
function wajah(rasa, { mata, y, r = 5.5, mx, my, pipi = true }) {
  const satu = (x) => {
    if (rasa === 'senang') return goresan(`M${x - r - 1} ${y + 2}Q${x} ${y - r - 4} ${x + r + 1} ${y + 2}`);
    return noda(x, y, r, TINTA, r * 1.2) + noda(x + r * 0.35, y - r * 0.45, r * 0.36, PUTIH);
  };
  const tengah = mata.reduce((a, b) => a + b, 0) / mata.length;
  // Alis sedih naik ke arah tengah wajah.
  const alis = rasa !== 'sedih' ? '' : mata.map((x) => {
    const arah = mata.length > 1 && x > tengah ? -1 : 1;
    return goresan(`M${x - arah * (r + 1)} ${y - r - 5}L${x + arah * r} ${y - r - 10}`, 4);
  }).join('');
  const mulut = {
    biasa: goresan(`M${mx - 6} ${my}Q${mx} ${my + 6} ${mx + 6} ${my}`, 4),
    senang: `<path d="M${mx - 8} ${my - 2}H${mx + 8}Q${mx + 7} ${my + 10} ${mx} ${my + 10}T${mx - 8} ${my - 2}Z" fill="${MERAH}" stroke="${TINTA}" stroke-width="4" stroke-linejoin="round"/>`,
    sedih: goresan(`M${mx - 6} ${my + 5}Q${mx} ${my - 3} ${mx + 6} ${my + 5}`, 4),
  }[rasa];
  const rona = pipi ? mata.map((x) => noda(x + (x < tengah ? -7 : x > tengah ? 7 : 0), y + r + 6, 5, PIPI, 3.5)).join('') : '';
  return lapis('mata', rona, mata.map(satu).join(''), alis) + lapis('mulut', mulut);
}

const KARAKTER = {
  dombi: (rasa) => [
    lapis('kaki', bentuk('M44 104V118H54V104ZM74 104V118H84V104Z', COKLAT)),
    lapis('badan', bentuk(
      'M40 110Q24 112 22 96Q8 90 14 76Q4 62 18 52Q16 36 32 34Q38 18 54 22Q64 10 76 22Q92 18 97 34Q112 36 110 52Q124 62 114 76Q120 90 106 96Q104 112 88 110Q78 118 64 112Q50 118 40 110Z', PUTIH)),
    lapis('kepala',
      bentuk('M38 56Q18 52 14 68Q16 80 28 78Q36 74 40 66Z', COKLAT),
      bentuk('M90 56Q110 52 114 68Q112 80 100 78Q92 74 88 66Z', COKLAT),
      bentuk('M64 44Q90 44 90 66Q90 96 64 96Q38 96 38 66Q38 44 64 44Z', KREM),
      bentuk('M42 50Q40 38 52 40Q56 30 65 36Q76 30 78 41Q89 40 86 51Q76 58 64 53Q52 58 42 50Z', PUTIH)),
    wajah(rasa, { mata: [52, 76], y: 68, mx: 64, my: 81 }),
  ],
  pati: (rasa) => [
    lapis('kaki', tali('M52 106V119H45M52 119H58M76 106V119H70M76 119H83', EMAS, 4)),
    lapis('ekor', bentuk('M34 88L6 96L14 104L10 114L38 106Z', PUTIH)),
    lapis('badan', bentuk('M64 16Q92 16 94 46Q106 62 102 84Q96 110 64 110Q32 110 26 84Q22 62 34 46Q36 16 64 16Z', PUTIH)),
    lapis('sayap',
      bentuk('M31 58Q10 66 14 92Q24 92 28 86Q32 94 42 88Q46 70 31 58Z', '#E4E6EA'),
      bentuk('M97 58Q118 66 114 92Q104 92 100 86Q96 94 86 88Q82 70 97 58Z', '#E4E6EA')),
    lapis('mata', wajah(rasa, { mata: [50, 78], y: 42, mx: 64, my: 200 }).replace(/<g id="mulut">.*?<\/g>/, '')),
    lapis('mulut',
      goresan('M66 62Q88 64 106 44', 4),
      `<path d="M94 57Q86 44 97 33Q107 46 94 57ZM103 49Q105 32 121 31Q121 46 103 49ZM92 57Q106 54 114 64Q102 73 92 57Z" fill="#4FA36F" stroke="${TINTA}" stroke-width="3" stroke-linejoin="round"/>`,
      rasa === 'senang' ? bentuk('M56 60H72L64 74Z', MERAH) : '',
      bentuk(rasa === 'senang' ? 'M52 52H76L64 63Z' : 'M53 53H75L64 69Z', EMAS)),
  ],
  iko: (rasa) => [
    lapis('ekor', bentuk('M34 64Q18 46 6 40Q12 64 6 90Q20 84 34 68Z', EMAS)),
    lapis('sirip',
      bentuk('M46 40Q54 16 82 18Q80 30 88 38Z', EMAS),
      bentuk('M56 92Q58 110 74 112Q74 100 82 94Z', EMAS)),
    lapis('badan',
      bentuk('M26 66Q46 28 84 32Q120 38 120 66Q118 98 84 100Q46 104 26 66Z', '#3F8FA8'),
      `<path d="M31 70Q50 98 84 97Q110 95 116 74Q92 88 66 82Q46 78 31 70Z" fill="#BFE0E6"/>`,
      goresan('M50 56Q57 65 50 74M63 50Q71 63 63 77', 4)),
    rasa === 'senang'
      ? wajah(rasa, { mata: [88], y: 58, r: 10, mx: 98, my: 77 })
      : lapis('putih-mata', bulat(90, 57, 14, PUTIH)) + wajah(rasa, { mata: [92], y: 58, r: 7, mx: 103, my: 80, pipi: false })
        .replace(/(<g id="mata">.*?)(<path[^>]*stroke-width="4"[^>]*>)/, rasa === 'sedih' ? `$1${goresan('M80 38L100 32', 5)}` : '$1$2'),
  ],
  leo: (rasa) => [
    lapis('ekor', tali('M88 112Q112 112 113 92', EMAS), bulat(114, 88, 8, COKLAT)),
    lapis('badan', bentuk('M40 92H88Q94 120 84 120H44Q34 120 40 92Z', EMAS), goresan('M64 108V120', 4)),
    lapis('surai', bentuk(
      'M64 4L76 13L91 9L97 23L112 27L110 42L121 53L112 65L116 80L102 86L97 100L82 97L64 107L46 97L31 100L26 86L12 80L16 65L7 53L18 42L16 27L31 23L37 9L52 13Z', COKLAT)),
    lapis('kepala',
      bulat(36, 34, 10, EMAS), bulat(92, 34, 10, EMAS),
      bulat(64, 57, 34, EMAS_MUDA, 33),
      noda(64, 74, 15, KREM, 11),
      `<path d="M57 63H71L64 71Z" fill="${TINTA}" stroke="${TINTA}" stroke-width="3" stroke-linejoin="round"/>`),
    wajah(rasa, { mata: [49, 79], y: 53, mx: 64, my: 76 }),
  ],
  uta: (rasa) => [
    lapis('ekor', tali('M16 74Q7 82 10 96', '#C98F4E', 4)),
    lapis('kaki', bentuk('M24 84V120H36V96H58V120H70V84Z', '#C98F4E')),
    lapis('badan', bentuk('M14 84Q12 64 24 60Q30 30 44 30Q56 30 62 58Q72 62 76 54L78 34H98L96 74Q92 100 70 98H26Q14 98 14 84Z', '#DDA560')),
    lapis('kepala',
      bentuk('M76 18Q72 6 80 4Q88 8 86 18Z', '#C98F4E'),
      bentuk('M72 36Q70 14 92 14Q106 14 110 26Q124 28 123 40Q122 52 106 51H86Q73 50 72 36Z', '#DDA560'),
      noda(117, 34, 2.4, TINTA)),
    lapis('syal', bentuk('M74 56Q86 64 99 57L99 70Q86 77 73 69Z', MERAH), bentuk('M78 70L74 92L86 94L89 73Z', MERAH)),
    wajah(rasa, { mata: [91], y: 29, r: 5, mx: 109, my: 41, pipi: false }),
  ],
  kedo: (rasa) => [
    lapis('ekor', tali('M88 108Q108 108 106 92', '#8D8379'), bulat(106, 85, 6, '#5E564E', 8)),
    lapis('badan', bentuk('M42 90H86Q94 120 84 120H44Q34 120 42 90Z', '#8D8379'), goresan('M64 108V120', 4)),
    lapis('telinga',
      bentuk('M46 42Q24 26 30 4Q50 8 56 36Z', '#8D8379'), bentuk('M82 42Q104 26 98 4Q78 8 72 36Z', '#8D8379'),
      `<path d="M45 32Q36 22 36 13Q46 18 50 31ZM83 32Q92 22 92 13Q82 18 78 31Z" fill="${PIPI}"/>`),
    lapis('kepala',
      bentuk('M64 30Q90 30 90 56Q90 66 94 78Q94 102 64 102Q34 102 34 78Q38 66 38 56Q38 30 64 30Z', '#A79C90'),
      bentuk('M64 72Q92 72 91 86Q88 102 64 102Q40 102 37 86Q36 72 64 72Z', KREM),
      bentuk('M54 34Q52 20 62 18Q64 12 70 20Q78 22 74 36Q68 48 64 44Q58 46 54 34Z', TINTA),
      noda(54, 81, 2.6, TINTA), noda(74, 81, 2.6, TINTA)),
    wajah(rasa, { mata: [50, 78], y: 58, mx: 64, my: 88, pipi: false }),
  ],
  tusi: (rasa) => [
    lapis('kaki', bentuk('M46 108V120H57V108ZM71 108V120H82V108Z', DAUN_TUA)),
    lapis('lengan', bentuk('M36 70Q14 74 14 54V44Q15 36 22 36T30 44V52Q30 58 38 56ZM92 64Q114 68 114 46V38Q113 30 106 30T98 38V44Q98 52 90 50Z', DAUN)),
    lapis('badan', bentuk('M64 14Q94 14 94 50V90H34V50Q34 14 64 14Z', DAUN), `<path d="M44 26V38M84 26V38M64 20V32" stroke="${DAUN_TUA}" stroke-width="4" stroke-linecap="round"/>`),
    lapis('pot', bentuk('M36 90H92L86 114H42Z', BATA), bentuk('M30 82H98V94H30Z', BATA)),
    lapis('bunga', ...[[54, 14], [64, 7], [74, 14], [70, 21], [58, 21]].map(([x, y]) => bulat(x, y, 6, PIPI)), noda(64, 15, 5, EMAS_MUDA)),
    wajah(rasa, { mata: [51, 77], y: 52, mx: 64, my: 66 }),
  ],
  jami: (rasa) => [
    lapis('kaki', bentuk('M48 104V119H59V104ZM69 104V119H80V104Z', KREM)),
    lapis('badan', bentuk('M42 58Q36 112 48 114H80Q92 112 86 58Z', KREM)),
    lapis('topi', bentuk('M64 8Q112 10 118 52Q118 66 104 66H24Q10 66 10 52Q16 10 64 8Z', MERAH), noda(64, 24, 12, PUTIH, 9), noda(32, 44, 9, PUTIH), noda(97, 43, 10, PUTIH), noda(66, 53, 7, PUTIH, 5)),
    wajah(rasa, { mata: [53, 75], y: 82, mx: 64, my: 94 }),
  ],
  suri: (rasa) => [
    lapis('batang', bentuk('M58 88H70V120H58Z', DAUN), bentuk('M58 112Q36 114 30 98Q50 94 58 108ZM70 112Q92 114 98 98Q78 94 70 108Z', DAUN)),
    lapis('kelopak', ...Array.from({ length: 12 }, (_, i) => `<g transform="rotate(${i * 30} 64 52)">${bulat(64, 15, 11, EMAS_MUDA, 14)}</g>`)),
    lapis('kepala', bulat(64, 52, 32, '#B87A43'), noda(64, 53, 26, '#F6D58A')),
    wajah(rasa, { mata: [53, 75], y: 49, mx: 64, my: 62 }),
  ],
  lapi: (rasa) => [
    lapis('kaki', bentuk('M44 106V120H55V106ZM73 106V120H84V106Z', '#8C95A8')),
    lapis('layar', bentuk('M20 14H108Q114 14 114 20V84H14V20Q14 14 20 14Z', '#C7CEDA'), `<path d="M24 24H104V76H24Z" fill="#CDEFF8"/>`),
    lapis('papan', bentuk('M14 84H114L122 106H6Z', '#C7CEDA'), `<path d="M26 91H102M23 98H45M57 98H71M83 98H105" stroke="${TINTA}" stroke-width="4" stroke-linecap="round"/>`),
    wajah(rasa, { mata: [48, 80], y: 46, mx: 64, my: 59 }),
  ],
  hapi: (rasa) => [
    lapis('kaki', bentuk('M46 106V120H57V106ZM71 106V120H82V106Z', '#8C95A8')),
    lapis('badan', bentuk('M42 8H86Q98 8 98 20V98Q98 110 86 110H42Q30 110 30 98V20Q30 8 42 8Z', '#3D4866'), `<path d="M38 22H90V98H38Z" fill="#CDEFF8"/>`, `<path d="M58 15H70" stroke="${PUTIH}" stroke-width="4" stroke-linecap="round"/>`),
    lapis('aplikasi', noda(48, 88, 5, DAUN), noda(64, 88, 5, EMAS), noda(80, 88, 5, MERAH)),
    wajah(rasa, { mata: [52, 76], y: 50, mx: 64, my: 64 }),
  ],
  kopi: (rasa) => [
    lapis('uap', tali('M50 24Q42 16 50 8', PUTIH, 4), tali('M72 24Q64 16 72 8', PUTIH, 4)),
    lapis('kaki', bentuk('M44 104V119H55V104ZM69 104V119H80V104Z', COKLAT)),
    lapis('gagang', tali('M94 50Q118 48 114 68Q110 86 90 82', '#FBF5EA', 9)),
    lapis('cangkir', bentuk('M24 36H100L94 100Q92 110 82 110H42Q32 110 30 100Z', '#FBF5EA'), bulat(62, 36, 38, '#FBF5EA', 9), noda(62, 36, 30, '#6E4427', 5), `<path d="M29.500 92H94.500L94 100H30Z" fill="${EMAS}"/>`),
    wajah(rasa, { mata: [49, 75], y: 64, mx: 62, my: 78 }),
  ],
};

const akar = new URL('../public/sprites/', import.meta.url);
const tulis = (nama, lebar, tinggi, isi) =>
  writeFileSync(new URL(nama, akar), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lebar} ${tinggi}" width="${lebar}" height="${tinggi}">${isi}</svg>\n`);

for (const [nama, gambar] of Object.entries(KARAKTER)) {
  mkdirSync(new URL(`${nama}/`, akar), { recursive: true });
  for (const rasa of ['biasa', 'senang', 'sedih']) tulis(`${nama}/${rasa}.svg`, 128, 128, gambar(rasa).join(''));
}
