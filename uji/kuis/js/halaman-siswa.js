import { KONFIG } from './konfig.js?v=1.49.0c';
import { buatSambungan } from './sambungan.js?v=1.49.0c';
import { pasangSiswa } from './siswa.js?v=1.49.0c';
const akar = document.getElementById('app'), sambung = buatSambungan(KONFIG);
// Pratinjau guru: halaman ini dibuka di dalam halaman guru di alamat yang sama. Soal dan pemeriksaannya hanya ada di browser guru.
const induk = (() => { try { return location.hash === '#pratinjau' && window.parent !== window && window.parent.KUIS_PRATINJAU; } catch (_) { return null; } })();
let h = null; const buka = () => { h?.hentikan(); h = pasangSiswa(akar, sambung.siswa, { awalan: KONFIG.awalan + 'siswa_', kode: location.hash.slice(1).replace(/[^A-Za-z0-9]/g, '').slice(0, 6) }); };
if (induk) pasangSiswa(akar, induk.panggil, { pratinjau: true, kode: induk.kode }); else { window.addEventListener('hashchange', buka); buka(); }
