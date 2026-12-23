import { KONFIG } from './konfig.js';
import { buatSambungan } from './sambungan.js';
import { pasangSiswa } from './siswa.js';
const akar = document.getElementById('app'), sambung = buatSambungan(KONFIG);
let h = null; const buka = () => { h?.hentikan(); h = pasangSiswa(akar, sambung.siswa, { awalan: KONFIG.awalan + 'siswa_', kode: location.hash.slice(1).replace(/[^A-Za-z0-9]/g, '').slice(0, 6) }); };
window.addEventListener('hashchange', buka); buka();
