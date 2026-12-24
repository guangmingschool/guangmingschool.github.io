// Halaman latihan siswa (/kuis/latihan/): keenam cara menjawab dengan satu siswa karangan (permintaan Panji 24 Des 2026).
// Semuanya berjalan di browser ini: tidak ada panggilan ke server, dan tidak ada yang ditulis ke penyimpanan perangkat. Jangan memuat soal, kunci, atau nama siswa asli di sini.
// Alamat dan PIN-nya tetap. Jangan pernah diubah, karena sudah dibagikan ke siswa.
import { buatPratinjau } from './inti.js?v=analisis4';
import { pasangSiswa } from './siswa.js?v=analisis4';
export const PIN_LATIHAN = '0000', NAMA_LATIHAN = 'Siswa Demo';
const gambar = { 'glatihansegitiga.webp': 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="1280" height="720"><rect width="640" height="360" fill="#fff"/><path d="M320 40L530 310H110Z" fill="#f4c95d" stroke="#333" stroke-width="5"/></svg>') };
const soal = (id, tipe, teks, opsi, kunci, bahas, lain = {}) => ({ id, tipe, teks, ...(opsi ? { opsi } : {}), kunci, poin: 1, bahas, ...lain });
export const SOAL_LATIHAN = [
  soal('latihsoal1', 'pg', 'Bangun apa yang ada di gambar?', ['Lingkaran', 'Segitiga', 'Persegi', 'Persegi panjang'], [1], 'Bangun itu punya tiga sisi, jadi namanya segitiga.', { gambar: ['glatihansegitiga.webp'] }),
  soal('latihsoal2', 'pgk', 'Mana saja yang termasuk buah?', ['Apel', 'Meja', 'Mangga', 'Sepatu'], [0, 2], 'Apel dan mangga adalah buah, jadi keduanya dicentang.'),
  soal('latihsoal3', 'bsp', 'Tentukan benar atau salah setiap pernyataan.', ['Satu minggu ada 7 hari.', 'Ikan hidup di air.', 'Matahari terbit di sebelah barat.'], [1, 1, 0], 'Matahari terbit di sebelah timur, jadi pernyataan ketiga salah.', { label: 'bs' }),
  soal('latihsoal4', 'jodoh', 'Jodohkan hewan dengan suaranya.', ['Kucing', 'Ayam jantan', 'Kambing'], [0, 1, 2], 'Kucing mengeong, ayam jantan berkokok, dan kambing mengembik.', { pasangan: ['Mengeong', 'Berkokok', 'Mengembik', 'Menggonggong'] }),
  soal('latihsoal5', 'urut', 'Urutkan dari bilangan yang paling kecil.', ['3', '12', '25', '40'], [0, 1, 2, 3], 'Urutannya 3, 12, 25, 40.'),
  soal('latihsoal6', 'isian', '5 + 3 = ...', null, ['8', 'delapan'], '5 ditambah 3 sama dengan 8.'),
];
/** Petunjuk di atas tiap soal: cara menjawabnya, lalu satu tombol yang perlu dikenal. */
const CARA = {
  latihsoal1: '<b>Satu jawaban, tandanya lingkaran.</b> Ketuk satu pilihan. Mau ganti? Ketuk pilihan lain. Gambarnya bisa diketuk supaya lebih besar. Lalu tekan <b>berikutnya</b> di bawah.',
  latihsoal2: '<b>Jawaban lebih dari satu, tandanya kotak centang.</b> Ketuk semua yang benar. Ketuk sekali lagi untuk membatalkan.',
  latihsoal3: '<b>Benar atau salah.</b> Pilih satu di setiap baris sampai semua baris terisi. Belum yakin? Centang Ragu-ragu di bawah.',
  latihsoal4: '<b>Menjodohkan.</b> Ketuk kotak di bawah tiap baris, lalu pilih pasangannya. Boleh ada pilihan yang tidak terpakai.',
  latihsoal5: '<b>Mengurutkan.</b> Ketuk satu per satu, mulai dari yang pertama. Nomor urutnya muncul sendiri. Mau kembali ke nomor 1? Tekan Daftar Soal di atas.',
  latihsoal6: '<b>Isian singkat.</b> Ketik jawabanmu. Kalau sudah, tekan Selesai Tes di bawah.',
};
/** Server tiruan di browser: hanya menerima PIN latihan. */
export function buatLatihan() {
  const P = buatPratinjau({ judul: 'Latihan mengerjakan kuis', mapel_id: 'latihan', jenis: 'soal', isi: { durasi: 20, petunjuk: '', acakSoal: false, acakOpsi: true, tampil: 'bahas', skor: 'sebagian', soal: SOAL_LATIHAN } }, { kelas: 'Latihan', tautan: gambar, nama: NAMA_LATIHAN });
  return { kode: P.kode, panggil: async (aksi, data) => {
    if (aksi === 's.mulai' && String(data?.pin || '').trim() !== PIN_LATIHAN) return { ok: false, error: `Untuk latihan, isi PIN ${PIN_LATIHAN}.`, code: 'PIN' };
    const r = await P.panggil(aksi, data); return aksi === 's.kode' && r.ok ? { ok: true, data: { ...r.data, pin: true } } : r;
  } };
}
/** Pengganti penyimpanan perangkat: hilang begitu halaman ditutup, dan tidak menyentuh kuis asli di perangkat yang sama. */
const simpananSementara = () => { const m = new Map(); return { baca: (k) => (m.has(k) ? JSON.parse(m.get(k)) : null), tulis: (k, v) => { if (v === null) m.delete(k); else m.set(k, JSON.stringify(v)); } }; };
export function pasangLatihan(akar) { const L = buatLatihan(); return pasangSiswa(akar, L.panggil, { kode: L.kode, simpanan: simpananSementara(), latihan: { pin: PIN_LATIHAN, cara: CARA } }); }
