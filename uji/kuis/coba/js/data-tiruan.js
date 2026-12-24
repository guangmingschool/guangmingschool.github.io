// Data REKAAN untuk uji dan versi coba. Tidak ada nama siswa asli.
export const NAMA = ['Aurel Contoh', 'Bima Contoh', 'Celine Contoh', 'Darren Contoh', 'Evelyn Contoh', 'Felix Contoh', 'Grace Contoh', 'Hansen Contoh', 'Irene Contoh', 'Jason Contoh', 'Keisha Contoh', 'Leon Contoh'];
const kat = (id, nama, kolom, judul = []) => ({ id, nama, kolom, tag: Array(kolom).fill('PNG'), judul: Array.from({ length: kolom }, (_, i) => judul[i] || ''), sisipan: Array(kolom).fill(false), bobotP: 20, bobotK: 0 });
export const dataTiruan = () => ({
  setelan: { mapel: [{ id: 'komputer', nama: 'Komputer', kelas: ['SMP 1'] }, { id: 'mtk', nama: 'Matematika', kelas: ['SD 5', 'SD 6'] }] },
  periode: [{ id: 'per-k', tahun_ajaran: '2026/2027', semester: '2', aktif: true }],
  profil: [{ id: 'u-ka', username: 'admin.kuis', nama: 'Panji', peran: 'Admin', status: 'aktif' }, { id: 'u-kg', username: 'guru.kuis', nama: 'Guru Contoh', peran: 'Guru', status: 'aktif' }, { id: 'u-kh', username: 'guru.lain', nama: 'Guru Lain', peran: 'Guru', status: 'aktif' },
    { id: 'u-k6', username: 'guru.mtk6', nama: 'Guru Mat Enam', peran: 'Guru', status: 'aktif' }, { id: 'u-k5', username: 'guru.mtk5', nama: 'Guru Mat Lima', peran: 'Guru', status: 'aktif' }],
  siswa: [...NAMA.map((nama, i) => ({ id: 'sk-' + (i + 1), periode_id: 'per-k', nis: i === 11 ? '' : '70' + (i + 10), nama, kelas: 'SMP 1' })), { id: 'sk-x', periode_id: 'per-k', nis: '7099', nama: 'Zaki Pindah', kelas: 'SMP 1' }, { id: 'sk-y', periode_id: 'per-k', nis: '7100', nama: 'Yuni Kelas Lain', kelas: 'SMP 2' },
    ...['Lia Contoh', 'Made Contoh', 'Nadia Contoh'].map((nama, i) => ({ id: 's6-' + (i + 1), periode_id: 'per-k', nis: '60' + (i + 10), nama, kelas: 'SD 6' })), { id: 's5-1', periode_id: 'per-k', nis: '5010', nama: 'Oki Contoh', kelas: 'SD 5' }],
  status: { 'nis:7099': 'Pindah sekolah' },
  tugas: [{ periode_id: 'per-k', profil_id: 'u-kg', peran: 'mapel', kelas: 'SMP 1', mapel_id: 'komputer' }, { periode_id: 'per-k', profil_id: 'u-k6', peran: 'mapel', kelas: 'SD 6', mapel_id: 'mtk' }, { periode_id: 'per-k', profil_id: 'u-k5', peran: 'mapel', kelas: 'SD 5', mapel_id: 'mtk' }],
  komponen: [{ periode_id: 'per-k', kelas: 'SMP 1', mapel_id: 'komputer', data: { kategori: [kat('lit', 'Literasi', 0), kat('lat', 'Latihan', 2, ['Kuis 1', 'Kuis 2']), kat('tes', 'Tes', 3, ['S2 Mengetik', 'S6 Mengetik', '']), kat('pts', 'PTS Berbasis Proyek', 0), kat('pas', 'PAS', 0)], desimal: 0 } }],
  rubrik: [{ id: 'rb-k', periode_id: 'per-k', kelas: 'SMP 1', mapel_id: 'komputer', tujuan: '{"kat":"tes","kol":2}' }],
  nilaiKomponen: [{ periode_id: 'per-k', siswa_id: 'sk-2', mapel_id: 'komputer', data: { lat: ['', '91'] } }],
  kunciRapor: [],
});
