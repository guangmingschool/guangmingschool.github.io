// Kelompok materi untuk soal TKA kelas VI, dipakai halaman Analisis jawaban. Soal, kunci, dan nilai tidak disentuh.
// Satu baris satu soal: nomor, huruf kelompok, materi asli soalnya, lalu (kalau ada) "= materi yang ditampilkan".
// Kalau guru mengganti materi sebuah soal di Buat Soal, materi tulisan guru yang dipakai, bukan daftar ini.
export const KELOMPOK = {
  H: 'Hitungan bilangan', F: 'Faktor dan kelipatan', P: 'Pecahan dan persen', R: 'Perbandingan dan skala', U: 'Satuan ukur dan waktu', D: 'Bangun datar dan sudut', V: 'Bangun ruang dan dadu', T: 'Data dan diagram',
  I: 'Isi dan jenis bacaan', S: 'Isi surat dan pidato', C: 'Cerita dan puisi', A: 'Arti kata dan ungkapan', K: 'Kata baku dan bentuk kata', L: 'Menyusun kalimat dan paragraf', E: 'Ejaan dan tanda baca',
};
export const DAFTAR = {
tkadrillo: `
01 P Matematika = Pecahan sebagai bagian benda utuh
02 P Matematika = Membandingkan pecahan, desimal, dan persen
03 F Matematika = Faktor bilangan
04 H Matematika = Soal cerita pengurangan dan pembagian
05 H Matematika = Hitung campuran
06 P Matematika = Hitung campuran pecahan
07 H Matematika = Bilangan ganjil dan genap
08 H Matematika = Soal cerita penjumlahan dan pengurangan
09 H Matematika = Soal cerita perkalian dan pengurangan
10 H Matematika = Soal cerita pembagian
11 H Matematika = Soal cerita perkalian
12 F Matematika = KPK dan tanggal
13 D Matematika = Sisi dan sudut bangun datar
14 D Matematika = Menyusun bangun datar
15 V Matematika = Susunan kubus
16 U Matematika = Menaksir ukuran
17 U Matematika = Satuan isi (mL)
18 U Matematika = Satuan berat
19 U Matematika = Lama waktu
20 D Matematika = Keliling bangun datar
21 D Matematika = Luas bangun datar
22 D Matematika = Luas persegi panjang
23 D Matematika = Sisi dan sudut bangun datar
24 U Matematika = Satuan berat
25 D Matematika = Besar sudut
26 T Matematika = Membaca diagram
27 T Matematika = Membaca data waktu
28 T Matematika = Diagram batang
29 T Matematika = Membaca diagram
30 T Matematika = Membaca data`,
tkap1m: `
01 P Pecahan Senilai = Pecahan senilai
02 P Perbandingan Pecahan = Membandingkan pecahan
03 P Relasi Pecahan = Mengurutkan pecahan, desimal, dan persen
04 H Operasi Bilangan Cacah = Kali dan bagi bilangan
05 H Operasi Bilangan Cacah = Kali dan bagi bilangan
06 P Operasi Pecahan = Hitung pecahan
07 P Operasi Pecahan = Hitung pecahan
08 F KPK
09 F KPK
10 D Bangun Datar = Mengenali bangun datar
11 D Bangun Datar = Mengenali bangun datar
12 V Visualisasi Spasial = Sisi dadu yang berhadapan
13 U Satuan Panjang = Satuan panjang
14 D Satuan Panjang = Keliling dan satuan panjang
15 V Volume = Volume balok
16 U Satuan Volume = Satuan isi (liter)
17 U Satuan Berat = Satuan berat
18 U Satuan Berat = Satuan berat
19 U Waktu = Satuan waktu
20 U Satuan Waktu = Satuan waktu
21 U Kecepatan
22 D Keliling dan Luas = Keliling dan luas
23 D Luas Bangun Datar = Luas bangun datar
24 V Volume Gabungan = Volume bangun gabungan
25 D Sudut = Besar sudut
26 T Penyajian Data = Membaca diagram
27 T Tabel Frekuensi = Membaca tabel data
28 T Diagram Batang = Membaca diagram
29 T Prediksi Data = Membaca tabel data
30 T Piktogram = Diagram gambar`,
tkap2m: `
01 P Pecahan Senilai = Pecahan senilai
02 T Diagram Gambar (Piktogram) = Rata-rata dari diagram
03 P Diskon dan Persentase = Diskon
04 R Perbandingan dan Proporsi = Pembagian menurut perbandingan
05 U Volume dan Konversi Satuan = Satuan isi (liter)
06 D Luas dan Biaya = Luas dan biaya
07 U Waktu dan Kecepatan = Waktu dan kecepatan
08 F FPB dan KPK = FPB
09 P Data Diagram Batang = Menghitung persen dari data
10 V Bangun Ruang Gabungan = Volume bangun gabungan
11 P Pecahan dan Operasi = Pecahan dari suatu jumlah
12 R Perbandingan Harga = Membandingkan harga
13 R Skala dan Jarak = Skala
14 D Keliling dan Biaya = Keliling dan biaya
15 H Operasi Bilangan Bulat = Soal cerita tambah dan kurang
16 T Diagram Piktogram = Diagram gambar
17 D Luas Gabungan = Luas bangun datar gabungan
18 R Perbandingan Skala = Skala
19 P Pecahan Desimal dan Diskon = Diskon
20 V Volume Tabung = Volume tabung
21 P Pecahan dan Operasi Hitung = Hitung pecahan dan satuan isi
22 D Bangun Datar = Luas bangun datar gabungan
23 T Data dan Statistik = Rata-rata, modus, dan median
24 U Konversi Satuan Waktu = Satuan waktu
25 V Dadu dan Visualisasi Spasial = Sisi dadu yang berhadapan
26 P Pecahan Senilai = Pecahan senilai
27 U Konversi Satuan Berat = Satuan berat
28 D Luas Bangun Datar = Luas bangun datar
29 F Kelipatan dan Faktor = Faktor dan kelipatan bilangan
30 V Volume Bangun Ruang = Volume bangun ruang`,
tkap3m: `
01 P Pecahan dan Operasi = Hitung pecahan dan satuan isi
02 T Diagram Piktogram = Diagram gambar
03 P Diskon Bertingkat = Diskon
04 H Keuntungan dan Kerugian = Untung dan rugi
05 P Pecahan Campuran = Hitung pecahan campuran
06 F FPB
07 F KPK dan Waktu = KPK
08 D Luas Bangun Datar Gabungan = Luas bangun datar gabungan
09 V Volume Kubus = Volume kubus
10 R Perbandingan dan Proporsi = Harga sebanding
11 U Waktu dan Kecepatan = Waktu dan kecepatan
12 V Dadu dan Visualisasi Spasial = Sisi dadu yang berhadapan
13 U Satuan Berat = Satuan berat
14 D Luas Trapesium dan Biaya = Luas dan biaya
15 T Data dan Rata-rata = Rata-rata
16 D Keliling Lingkaran = Keliling lingkaran
17 R Skala Denah = Skala
18 P Pecahan Desimal dan Diskon = Diskon
19 R Perbandingan Bertingkat = Pembagian menurut perbandingan
20 V Volume Balok = Volume balok
21 F FPB dan KPK = KPK
22 P Pecahan dan Persentase = Diskon
23 D Bangun Datar = Luas bangun datar gabungan
24 T Data dan Statistik = Rata-rata, modus, dan median
25 F Bilangan Prima = Bilangan prima
26 P Pecahan dan Desimal = Pecahan, desimal, dan persen yang senilai
27 U Konversi Satuan Waktu = Satuan waktu
28 V Bangun Ruang = Volume bangun ruang
29 H Operasi Bilangan Bulat = Bilangan bulat positif dan negatif
30 R Perbandingan dan Persen = Perbandingan dan persen`,
tkap4m: `
01 P Pecahan dan Perbandingan = Perkalian pecahan
02 T Diagram Piktogram = Diagram gambar
03 P Diskon dan Persentase = Diskon
04 H Operasi Hitung Campuran = Hitung campuran
05 H Keuntungan dan Kerugian = Untung dan rugi
06 P Pecahan Campuran = Hitung pecahan campuran
07 F FPB
08 F KPK
09 D Luas Gabungan Bangun Datar = Luas bangun datar gabungan
10 V Volume Balok = Volume balok
11 R Perbandingan Bertingkat = Pembagian menurut perbandingan
12 U Waktu dan Kecepatan = Waktu dan kecepatan
13 V Dadu dan Visualisasi Spasial = Sisi dadu yang berhadapan
14 V Satuan Volume = Volume tabung dan persen
15 D Luas Segitiga dan Biaya = Luas dan biaya
16 T Data Diagram Batang = Rata-rata dari diagram
17 D Keliling Lingkaran dan Biaya = Keliling lingkaran
18 R Skala Peta = Skala
19 P Pecahan Desimal dan Bunga Bank = Persen bunga tabungan
20 U Konversi Satuan Berat = Satuan berat
21 V Pecahan dan Volume = Volume balok dan pecahan
22 D Bangun Datar Gabungan = Luas bangun datar gabungan
23 T Data Piktogram = Diagram gambar
24 U Konversi Satuan Waktu = Satuan waktu
25 P Pecahan Senilai = Pecahan senilai
26 P Pecahan dan Perbandingan = Membandingkan pecahan
27 U Konversi Satuan Panjang = Satuan panjang
28 D Keliling Bangun Datar = Keliling bangun datar
29 H Bilangan Bulat = Bilangan bulat positif dan negatif
30 F FPB dan KPK`,
tkap5m: `
01 P Pecahan = Pecahan dari suatu jumlah
02 P Pecahan dan Diskon = Diskon
03 H Operasi Hitung dan Perbandingan = Untung dan rugi
04 P Pecahan Senilai = Pecahan senilai
05 P Perbandingan Pecahan = Membandingkan pecahan
06 P Relasi Pecahan = Diskon dan pecahan
07 F KPK
08 F FPB
09 D Bangun Datar = Keliling dan biaya
10 D Luas Bangun Datar = Luas bangun datar
11 V Dadu dan Probabilitas = Sisi dadu yang berhadapan
12 U Satuan Berat = Satuan berat
13 U Satuan Panjang = Satuan panjang
14 U Waktu = Satuan waktu
15 U Kecepatan
16 V Volume Bangun Ruang = Volume bangun ruang
17 H Operasi Bilangan Cacah = Kali dan bagi bilangan
18 U Volume Kubus = Mengubah satuan isi (cm³ ke liter)
19 P Perbandingan Pecahan = Pecahan dan persen dari suatu jumlah
20 D Keliling Lingkaran = Keliling lingkaran
21 P Operasi Pecahan = Hitung pecahan
22 F Kelipatan dan Faktor = Faktor dan kelipatan bilangan
23 D Bangun Datar Gabungan = Luas bangun datar gabungan
24 T Data dan Statistik = Rata-rata, modus, dan median
25 V Volume Gabungan = Volume bangun gabungan
26 U Konversi Satuan = Mengubah satuan
27 P Pecahan Desimal Persen = Pecahan, desimal, dan persen yang senilai
28 D Sudut = Besar sudut
29 P Operasi Hitung Campuran = Hitung campuran pecahan
30 U Penaksiran Ukuran = Menaksir ukuran`,
tkap6m: `
01 P Pecahan = Pecahan dari suatu jumlah
02 H Operasi Hitung = Soal cerita tambah dan kurang
03 P Pecahan = Pecahan dari suatu jumlah
04 D Bangun Datar = Luas bangun datar gabungan
05 F FPB dan KPK = KPK
06 U Waktu dan Kecepatan = Waktu dan kecepatan
07 V Bangun Ruang = Volume bangun ruang
08 T Data = Rata-rata
09 U Satuan Ukuran = Satuan luas dan debit air
10 R Perbandingan = Pembagian menurut perbandingan
11 D Bangun Datar = Luas bangun datar gabungan
12 H Operasi Hitung = Soal cerita tambah dan kurang
13 F FPB dan KPK = FPB
14 P Pecahan = Diskon dan pecahan
15 U Waktu = Satuan waktu
16 D Bangun Datar = Luas bangun datar gabungan
17 P Pecahan = Pecahan dari suatu jumlah
18 V Dadu = Sisi dadu yang berhadapan
19 V Bangun Ruang = Volume bangun ruang
20 P Operasi Hitung = Pecahan dalam jual beli
21 F FPB dan KPK = Kelipatan persekutuan
22 F Faktor = Faktor persekutuan
23 F Bilangan = Bilangan habis dibagi
24 F Kelipatan = Kelipatan bilangan
25 P Pecahan = Hitung pecahan
26 U Satuan Ukuran = Mengubah satuan
27 H Operasi Hitung = Hitung campuran
28 P Perbandingan = Pecahan, desimal, dan persen yang senilai
29 H Bilangan = Pangkat dan akar
30 F Bilangan Prima = Bilangan prima`,
tkap7m: `
01 P Pecahan = Pecahan dari suatu jumlah
02 H Operasi Hitung = Soal cerita kali, bagi, dan persen
03 D Bangun Datar = Luas bangun datar gabungan
04 F FPB dan KPK = KPK
05 U Waktu dan Kecepatan = Waktu dan kecepatan
06 P Data = Menghitung persen dari data
07 V Bangun Ruang = Volume bangun ruang
08 R Perbandingan = Pembagian menurut perbandingan
09 P Pecahan = Diskon dan pecahan
10 V Satuan Ukuran = Volume tabung dan debit air
11 P Operasi Hitung = Persen keuntungan
12 D Bangun Datar = Luas bangun datar gabungan
13 F FPB dan KPK = FPB
14 U Waktu = Satuan waktu
15 P Pecahan = Pecahan dalam jual beli
16 D Bangun Datar = Keliling dan luas
17 V Dadu = Sisi dadu yang berhadapan
18 V Bangun Ruang = Volume bangun ruang
19 P Pecahan = Pecahan dalam jual beli
20 H Operasi Hitung = Pangkat dan akar
21 F FPB dan KPK = Kelipatan persekutuan
22 F Faktor = Faktor persekutuan
23 H Bilangan = Pangkat dan akar
24 F Kelipatan = Bilangan habis dibagi
25 P Pecahan = Hitung pecahan
26 U Satuan Ukuran = Mengubah satuan
27 P Perbandingan = Pecahan, desimal, dan persen yang senilai
28 H Operasi Hitung = Pangkat dan akar
29 F Bilangan = Bilangan prima
30 F Bilangan Prima = Bilangan prima`,
tkap8m: `
01 P Pecahan = Pecahan dari suatu jumlah
02 H Operasi Hitung = Soal cerita kali, bagi, dan persen
03 P Bangun Datar = Pecahan dan persen dari luas tanah
04 F FPB dan KPK = KPK
05 U Waktu dan Kecepatan = Waktu dan kecepatan
06 T Data = Rata-rata
07 V Bangun Ruang = Luas dinding balok
08 R Perbandingan = Pembagian menurut perbandingan
09 P Pecahan = Pecahan dan persen dalam soal cerita
10 V Satuan Ukuran = Volume balok dan debit air
11 P Operasi Hitung = Pecahan dan persen dalam soal cerita
12 D Bangun Datar = Luas bangun datar gabungan
13 F FPB dan KPK = FPB
14 U Waktu = Satuan waktu
15 P Pecahan = Diskon bertingkat dan keuntungan
16 D Bangun Datar = Luas bangun datar gabungan
17 V Dadu = Sisi dadu yang berhadapan
18 V Bangun Ruang = Volume bangun ruang
19 P Pecahan = Pecahan dalam jual beli
20 H Operasi Hitung = Pangkat dan akar
21 F FPB dan KPK = Kelipatan persekutuan
22 F Faktor = Faktor persekutuan
23 H Bilangan = Pangkat dan akar
24 F Kelipatan = Bilangan habis dibagi
25 P Pecahan = Hitung pecahan
26 U Satuan Ukuran = Mengubah satuan
27 H Operasi Hitung = Pangkat dan akar
28 R Perbandingan = Perbandingan dan persen
29 F Bilangan = Bilangan prima dan KPK
30 F Bilangan Prima = Bilangan prima`,
tkap1b: `
01 A Kosakata Khusus = Istilah khusus
02 I Informasi Tersurat = Informasi yang tertulis di bacaan
03 I Ide Pokok = Ide pokok
04 I Langkah-langkah Prosedur = Urutan proses
05 I Perubahan pada Objek = Informasi yang tertulis di bacaan
06 I Relevansi dengan Kehidupan = Menerapkan isi bacaan
07 A Kosakata Umum = Kata umum
08 I Menyusun Bagan = Urutan proses
09 A Makna Ungkapan = Makna ungkapan
10 I Informasi Tersurat = Informasi yang tertulis di bacaan
11 I Gagasan Pendukung = Gagasan pendukung
12 I Kesesuaian Informasi = Kesesuaian dengan isi bacaan
13 I Informasi Tersurat = Informasi yang tertulis di bacaan
14 I Perubahan pada Objek = Informasi yang tertulis di bacaan
15 I Kesesuaian Informasi = Kesesuaian dengan isi bacaan
16 S Informasi Tersurat = Isi surat
17 A Kosakata Khusus = Istilah khusus
18 A Makna Ungkapan = Makna ungkapan
19 S Informasi Tersurat = Isi pidato
20 A Makna Ungkapan = Makna ungkapan
21 C Ikhtisar Cerita = Isi cerita
22 A Makna Ungkapan = Makna peribahasa
23 C Respons Emosional = Perasaan tokoh
24 C Objek dalam Puisi = Isi puisi
25 C Amanat Puisi = Amanat
26 C Makna Ungkapan Puisi = Makna ungkapan dalam puisi
27 I Kesesuaian Informasi = Kesesuaian dengan isi bacaan
28 I Jenis Teks = Jenis teks
29 C Unsur Cerita = Tokoh, latar, dan alur
30 C Nilai dalam Cerita = Amanat`,
tkap2b: `
01 I Teks Deskripsi = Isi teks deskripsi
02 I Teks Deskripsi = Isi teks deskripsi
03 I Teks Prosedur = Isi teks prosedur
04 I Teks Prosedur = Isi teks prosedur
05 I Teks Eksplanasi = Isi teks eksplanasi
06 I Teks Eksplanasi = Isi teks eksplanasi
07 I Teks Eksposisi = Isi teks eksposisi
08 I Teks Eksposisi = Isi teks eksposisi
09 S Surat Pribadi = Isi surat
10 S Surat Pribadi = Isi surat
11 S Pidato = Isi pidato
12 S Pidato = Isi pidato
13 C Fabel = Amanat
14 C Fabel = Isi cerita
15 C Puisi = Makna ungkapan dalam puisi
16 C Puisi = Isi puisi
17 K Kosakata Baku = Kata baku
18 A Makna Kata = Makna kata
19 I Gagasan Utama = Ide pokok
20 I Informasi Tersirat = Informasi yang tertulis di bacaan
21 C Unsur Cerita = Tokoh, latar, dan alur
22 I Struktur Teks = Kesesuaian dengan isi bacaan
23 A Makna Ungkapan = Makna ungkapan
24 L Jenis Kalimat = Jenis kalimat
25 E Ejaan dan Tanda Baca = Tanda baca
26 K Kata Baku dan Tidak Baku = Kata baku
27 K Jenis Kata = Jenis kata
28 A Sinonim
29 A Antonim
30 E Penggunaan Huruf Kapital = Huruf kapital`,
tkap3b: `
01 I Teks Deskripsi = Isi teks deskripsi
02 I Teks Deskripsi = Isi teks deskripsi
03 I Teks Prosedur = Isi teks prosedur
04 I Teks Prosedur = Isi teks prosedur
05 I Teks Eksplanasi = Isi teks eksplanasi
06 I Teks Eksplanasi = Isi teks eksplanasi
07 I Teks Eksposisi = Isi teks eksposisi
08 I Teks Eksposisi = Isi teks eksposisi
09 S Surat Pribadi = Isi surat
10 S Surat Pribadi = Isi surat
11 S Pidato = Isi pidato
12 S Pidato = Isi pidato
13 C Fabel = Amanat
14 C Fabel = Isi cerita
15 C Puisi = Amanat
16 C Puisi = Isi puisi
17 A Kosakata = Istilah khusus
18 A Makna Kata = Makna ungkapan
19 I Gagasan Utama = Ide pokok
20 I Informasi Tersirat = Menyimpulkan dari bacaan
21 C Unsur Cerita = Tokoh, latar, dan alur
22 I Struktur Teks = Kesesuaian dengan isi bacaan
23 A Makna Ungkapan = Makna ungkapan
24 L Jenis Kalimat = Jenis kalimat
25 K Kata Berimbuhan = Imbuhan
26 K Kata Baku = Kata baku
27 K Jenis Kata = Jenis kata
28 A Sinonim
29 A Antonim
30 E Penggunaan Huruf Kapital = Huruf kapital`,
tkap4b: `
01 I Teks Deskripsi = Isi teks deskripsi
02 I Teks Deskripsi = Isi teks deskripsi
03 I Teks Prosedur = Isi teks prosedur
04 I Teks Prosedur = Isi teks prosedur
05 I Teks Eksplanasi = Isi teks eksplanasi
06 I Teks Eksplanasi = Isi teks eksplanasi
07 I Teks Eksposisi = Isi teks eksposisi
08 I Teks Eksposisi = Isi teks eksposisi
09 S Surat Pribadi = Isi surat
10 S Surat Pribadi = Isi surat
11 S Pidato = Isi pidato
12 S Pidato = Isi pidato
13 C Fabel = Isi cerita
14 C Fabel = Amanat
15 C Puisi = Makna ungkapan dalam puisi
16 C Puisi = Makna ungkapan dalam puisi
17 A Kosakata = Istilah khusus
18 A Makna Kata = Makna kata
19 I Gagasan Utama = Ide pokok
20 I Informasi Tersirat = Menyimpulkan dari bacaan
21 C Unsur Cerita = Tokoh, latar, dan alur
22 I Struktur Teks = Kesesuaian dengan isi bacaan
23 A Makna Ungkapan = Makna ungkapan
24 L Jenis Kalimat = Jenis kalimat
25 K Kata Berimbuhan = Imbuhan
26 K Kata Baku = Kata baku
27 K Jenis Kata = Jenis kata
28 A Sinonim
29 A Antonim
30 E Penggunaan Huruf Kapital = Huruf kapital`,
tkap5b: `
01 I Pemahaman Teks Informasi = Informasi yang tertulis di bacaan
02 I Ide Pokok = Ide pokok
03 C Pemahaman Teks Fiksi = Perasaan tokoh
04 A Kosakata = Makna kata
05 A Sinonim
06 A Antonim
07 E Ejaan dan Tanda Baca = Tanda baca
08 K Kata Baku = Kata baku
09 L Jenis Kalimat = Jenis kalimat
10 C Unsur Intrinsik Cerita = Tokoh, latar, dan alur
11 C Pesan Moral = Amanat
12 K Penggunaan Kata Hubung = Kata hubung
13 I Teks Prosedur = Isi teks prosedur
14 S Surat Pribadi = Bagian-bagian surat
15 C Puisi = Tema puisi
16 A Majas
17 L Paragraf
18 L Kalimat Efektif = Kalimat efektif
19 I Teks Deskripsi = Jenis teks
20 I Fakta dan Opini = Fakta dan pendapat
21 L Kalimat Efektif = Kalimat efektif
22 K Kata Baku = Kata baku
23 C Unsur Intrinsik = Tokoh, latar, dan alur
24 I Jenis Teks = Jenis teks
25 E Penggunaan Tanda Baca = Tanda baca
26 K Kata Baku = Kata baku
27 L Jenis Kalimat = Jenis kalimat
28 A Sinonim dan Antonim
29 E Huruf Kapital = Huruf kapital
30 I Struktur Teks = Struktur teks`,
tkap6b: `
01 A Kosakata = Istilah khusus
02 I Ide Pokok = Ide pokok
03 I Gagasan Pendukung = Gagasan pendukung
04 A Makna Ungkapan = Makna ungkapan
05 I Informasi Tersurat = Informasi yang tertulis di bacaan
06 I Pemahaman Teks = Kesesuaian dengan isi bacaan
07 I Kesimpulan = Menyimpulkan dari bacaan
08 A Sinonim
09 A Antonim
10 E Ejaan = Huruf kapital
11 E Tanda Baca = Tanda baca
12 L Kalimat Efektif = Kalimat efektif
13 K Kata Baku = Kata baku
14 A Makna Kata = Makna kata
15 L Paragraf
16 A Peribahasa = Makna peribahasa
17 A Majas
18 C Puisi = Isi puisi
19 C Cerita Rakyat = Jenis cerita (legenda, fabel)
20 C Amanat
21 K Kata Baku = Kata baku
22 K Konjungsi = Kata hubung
23 L Jenis Kalimat = Jenis kalimat
24 A Majas
25 E Tanda Baca = Tanda baca
26 I Struktur Teks = Jenis teks
27 C Unsur Cerita = Tokoh, latar, dan alur
28 K Jenis Kata = Jenis kata
29 K Imbuhan
30 L Kalimat Majemuk = Kalimat majemuk`,
tkap7b: `
01 A Kosakata = Istilah khusus
02 I Ide Pokok = Ide pokok
03 I Gagasan Pendukung = Ide pokok
04 A Makna Ungkapan = Makna ungkapan
05 I Informasi Tersurat = Informasi yang tertulis di bacaan
06 I Pemahaman Teks = Kesesuaian dengan isi bacaan
07 I Kesimpulan = Menyimpulkan dari bacaan
08 A Sinonim
09 A Antonim
10 E Ejaan = Huruf kapital
11 E Tanda Baca = Tanda baca
12 L Kalimat Efektif = Kalimat efektif
13 K Kata Baku = Kata baku
14 A Makna Kata = Makna kata
15 L Paragraf
16 A Peribahasa = Makna peribahasa
17 A Majas
18 C Puisi = Tema puisi
19 C Cerita Rakyat = Jenis cerita (legenda, fabel)
20 C Amanat
21 K Kata Baku = Kata baku
22 K Konjungsi = Kata hubung
23 L Jenis Kalimat = Jenis kalimat
24 A Majas
25 E Tanda Baca = Tanda baca
26 I Struktur Teks = Jenis teks
27 C Unsur Cerita = Tokoh, latar, dan alur
28 K Jenis Kata = Jenis kata
29 K Imbuhan
30 L Kalimat Majemuk = Kalimat majemuk`,
tkap8b: `
01 A Kosakata = Istilah khusus
02 I Ide Pokok = Ide pokok
03 I Gagasan Pendukung = Ide pokok
04 A Makna Ungkapan = Makna ungkapan
05 I Informasi Tersurat = Informasi yang tertulis di bacaan
06 I Pemahaman Teks = Kesesuaian dengan isi bacaan
07 I Kesimpulan = Menyimpulkan dari bacaan
08 A Sinonim
09 A Antonim
10 E Ejaan = Huruf kapital
11 E Tanda Baca = Tanda baca
12 L Kalimat Efektif = Kalimat efektif
13 K Kata Baku = Kata baku
14 A Makna Kata = Makna kata
15 L Paragraf
16 A Peribahasa = Makna peribahasa
17 A Majas
18 C Puisi = Isi puisi
19 C Cerita = Jenis cerita (legenda, fabel)
20 C Amanat
21 K Kata Baku = Kata baku
22 K Konjungsi = Kata hubung
23 L Jenis Kalimat = Jenis kalimat
24 A Majas
25 I Struktur Teks = Jenis teks
26 E Tanda Baca = Tanda baca
27 C Unsur Cerita = Tokoh, latar, dan alur
28 K Jenis Kata = Jenis kata
29 K Imbuhan
30 L Kalimat Majemuk = Kalimat majemuk`,
};
const kunci = (t) => String(t ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
const PETA = new Map(), TEKS = new Map();   // TEKS: materi asli yang selalu masuk satu kelompok, untuk soal TKA yang kalimatnya diubah guru di salinannya (nomor soalnya jadi baru)
for (const [awal, isi] of Object.entries(DAFTAR)) for (const b of isi.trim().split('\n')) {
  const [, no, h, asli, nama] = /^(\d\d) (\w) (.+?)(?: = (.+))?$/.exec(b), mapel = 'HFPRUDVT'.includes(h) ? 'mtk' : 'bindo', k = mapel + '|' + kunci(asli);
  PETA.set(awal + no, { h, asli: kunci(asli), nama: nama || asli }); TEKS.set(k, TEKS.has(k) && TEKS.get(k) !== h ? null : h);
}
/** Materi tiap soal: [{ kelompok, topik }], urut seperti soal. Soal di luar daftar: kelompoknya sama dengan materi yang ditulis gurunya. */
export function bagiMateri(soal, mapel = '') {
  const cocok = soal.map((q) => { const x = PETA.get(q.id); return x && x.asli === kunci(q.topik) ? x : null; }), tka = cocok.some(Boolean);
  return soal.map((q, i) => { const x = cocok[i], topik = String(q.topik || '').trim(), h = x ? x.h : tka && topik ? TEKS.get(mapel + '|' + kunci(topik)) : null; return { kelompok: h ? KELOMPOK[h] : topik, topik: x ? x.nama : topik }; });
}
