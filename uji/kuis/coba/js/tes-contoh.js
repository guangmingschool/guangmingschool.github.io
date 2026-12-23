// Soal REKAAN untuk versi coba dan uji. Bukan soal sekolah, jadi aman dibuka siapa saja.
const g = (isi) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="1280" height="800" font-family="Arial" font-size="22"><rect width="640" height="400" fill="#fff"/>${isi}</svg>`);
const batang = [['Senin', 120], ['Selasa', 200], ['Rabu', 80], ['Kamis', 240], ['Jumat', 160]].map(([h, t], i) => `<rect x="${90 + i * 105}" y="${330 - t}" width="66" height="${t}" fill="#2f6fb0"/><text x="${123 + i * 105}" y="362" text-anchor="middle">${h}</text><text x="${123 + i * 105}" y="${322 - t}" text-anchor="middle" font-size="15">${t / 4}</text>`).join('');
export const GAMBAR_CONTOH = {
  'gcontohbatang1.webp': g(`<text x="320" y="34" text-anchor="middle">Buku yang dipinjam</text><path d="M70 60V330H620" fill="none" stroke="#333" stroke-width="2"/>${batang}`),
  'gcontohsegitiga.webp': g('<path d="M320 60L540 330H100Z" fill="#f4c95d" stroke="#333" stroke-width="4"/>'), 'gcontohpersegi1.webp': g('<rect x="200" y="80" width="240" height="240" fill="#8ec5a5" stroke="#333" stroke-width="4"/>'), 'gcontohlingkar1.webp': g('<circle cx="320" cy="200" r="130" fill="#e08a8a" stroke="#333" stroke-width="4"/>'),
};
export const TES_CONTOH = [
  { judul: 'Latihan campuran', mapel_id: 'mtk', jenis: 'soal', isi: { durasi: 20, petunjuk: '', acakSoal: false, acakOpsi: false, tampil: 'bahas', skor: 'sebagian', soal: [
    { id: 'contohsoal01', tipe: 'pg', teks: 'Pada hari apa buku yang dipinjam paling banyak?', gambar: ['gcontohbatang1.webp'], opsi: ['Senin', 'Selasa', 'Kamis', 'Jumat'], kunci: [2], poin: 1, bahas: 'Batang tertinggi ada di hari Kamis, yaitu 60 buku.' },
    { id: 'contohsoal02', tipe: 'pg', teks: 'Hasil {1/2} + {1/4} adalah ...', opsi: ['{2/6}', '{3/4}', '{1/6}', '1'], kunci: [1], poin: 1, bahas: '{1/2} = {2/4}, lalu {2/4} + {1/4} = {3/4}.' },
    { id: 'contohsoal03', tipe: 'bsp', bacaan: 'Dani membuka warung jus. Setiap gelas dijual Rp6.000 dan biaya membuatnya Rp3.500.\n\nHari ini Dani menjual 20 gelas.', teks: 'Tentukan benar atau salah setiap pernyataan.', opsi: ['Uang yang diterima Dani Rp120.000.', 'Untung tiap gelas Rp3.000.', 'Untung hari ini Rp50.000.'], kunci: [1, 0, 1], label: 'bs', poin: 1, bahas: 'Untung tiap gelas Rp2.500, jadi 20 gelas untungnya Rp50.000.' },
    { id: 'contohsoal04', tipe: 'jodoh', teks: 'Jodohkan alat dengan kegunaannya.', opsi: ['Termometer', 'Timbangan', 'Penggaris'], pasangan: ['Mengukur suhu', 'Mengukur berat', 'Mengukur panjang', 'Mengukur waktu'], kunci: [0, 1, 2], poin: 1, bahas: '' },
    { id: 'contohsoal05', tipe: 'urut', teks: 'Urutkan dari yang paling kecil.', opsi: ['0,25', '{1/2}', '0,75', '1'], kunci: [0, 1, 2, 3], poin: 1, bahas: '' },
    { id: 'contohsoal06', tipe: 'pgk', teks: 'Perhatikan harga di kantin.\nMakanan | Harga\nRoti | Rp4.000\nPisang | Rp2.500\nSusu | Rp5.000\nBelanja mana yang tidak lebih dari Rp7.000?', opsi: ['Roti dan pisang', 'Roti dan susu', 'Dua pisang', 'Susu dan pisang'], kunci: [0, 2], poin: 1, bahas: 'Roti dan pisang Rp6.500. Dua pisang Rp5.000.' },
    { id: 'contohsoal07', tipe: 'pg', teks: 'Bangun mana yang memiliki tiga sisi?', opsi: ['', '', ''], opsiGambar: ['gcontohlingkar1.webp', 'gcontohsegitiga.webp', 'gcontohpersegi1.webp'], kunci: [1], poin: 1, bahas: '' },
    { id: 'contohsoal08', tipe: 'isian', teks: 'Hasil 12 x 8 adalah ...', kunci: ['96'], poin: 1, bahas: '12 x 8 = 96.' }] } },
  { judul: 'Kuis 1: Mengenal komputer', mapel_id: 'komputer', jenis: 'soal', isi: { durasi: 10, petunjuk: '', acakSoal: true, acakOpsi: true, tampil: 'bahas', skor: 'sebagian', soal: [
    { id: 'contohsoal11', tipe: 'pg', teks: 'Alat untuk mengetik huruf adalah ...', opsi: ['Papan ketik', 'Monitor', 'Pengeras suara', 'Pencetak'], kunci: [0], poin: 1, bahas: '' },
    { id: 'contohsoal12', tipe: 'pg', teks: 'Alat untuk menampilkan gambar adalah ...', opsi: ['Tetikus', 'Monitor', 'Mikrofon', 'Kabel'], kunci: [1], poin: 1, bahas: '' },
    { id: 'contohsoal13', tipe: 'pg', teks: 'Komputer dimatikan lewat menu Mulai.', opsi: ['Benar', 'Salah'], kunci: [0], poin: 1, bahas: '' }] } },
  { judul: 'Pre-test mengetik', mapel_id: 'komputer', jenis: 'ketik', isi: { petunjuk: 'Pakai sepuluh jari.', tampil: 'nilai', ketik: { teks: 'Pagi ini kami menyapu halaman, menyiram bunga, lalu membaca buku di bawah pohon mangga yang rindang.', detik: 60, dinilai: false } } },
  { judul: 'S2: Mengetik', mapel_id: 'komputer', jenis: 'ketik', isi: { petunjuk: 'Pakai sepuluh jari.', tampil: 'nilai', ketik: { teks: 'Setiap hari Sabtu kami berlatih tari di aula, kemudian merapikan ruangan bersama sebelum pulang ke rumah.', detik: 60, dinilai: true } } },
];
