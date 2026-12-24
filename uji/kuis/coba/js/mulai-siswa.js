import { mulaiCoba } from './halaman-coba.js?v=1.46.0a';
import { pasangSiswa } from './siswa.js?v=1.46.0a';
const a = document.getElementById('app'), P = location.hash === '#pratinjau' && window.parent !== window && window.parent.KUIS_PRATINJAU;
if (P) pasangSiswa(a, P.panggil, { pratinjau: true, kode: P.kode }); else mulaiCoba(a, { cara: 'siswa', kode: location.hash.slice(1, 7) });
