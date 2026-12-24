import { mulaiCoba } from './halaman-coba.js?v=1.45.0k2';
import { pasangSiswa } from './siswa.js?v=1.45.0k2';
const a = document.getElementById('app'), P = location.hash === '#pratinjau' && window.parent !== window && window.parent.KUIS_PRATINJAU;
if (P) pasangSiswa(a, P.panggil, { pratinjau: true, kode: P.kode }); else mulaiCoba(a, { cara: 'siswa', kode: location.hash.slice(1, 7) });
