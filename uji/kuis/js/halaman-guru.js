import { KONFIG } from './konfig.js';
import { buatSambungan } from './sambungan.js';
import { pasangGuru } from './guru.js';
import { e } from './alat.js';
const akar = document.getElementById('app'), sambung = buatSambungan(KONFIG); let h = null;
async function keluar(teks) { h?.hentikan(); h = null; if (typeof teks !== 'string') await sambung.keluar(); layarMasuk(typeof teks === 'string' ? teks : ''); }
const dalam = () => { h = pasangGuru(akar, sambung.guru, { awalan: KONFIG.awalan + 'guru_', alamatSiswa: new URL('../', location.href).href.split('#')[0], keluar }); };
function layarMasuk(teks, langkah) {
  akar.innerHTML = `<div class="masuk"><div class="kepala"><div><h1>Kuis Guang Ming</h1><p>Halaman guru. Pakai akun website sekolah.</p></div></div><form class="isi sempit"><div class="kartu">
    ${langkah ? '<label class="f" for="kodehp">Kode HP (6 angka dari aplikasi autentikator)<input id="kodehp" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></label>' : '<label class="f" for="u">Username<input id="u" autocomplete="username" autocapitalize="off" spellcheck="false"></label><label class="f" for="p">Password<input id="p" type="password" autocomplete="current-password"></label>'}
    <p class="pesan salah" role="alert" id="pesan" ${teks ? '' : 'hidden'}>${e(teks)}</p><button class="tb utama" style="justify-content:center">${langkah ? 'Masuk' : 'Lanjut'}</button><a href="../">Halaman siswa</a></div></form></div>`;
  const $ = (q) => akar.querySelector(q); $('input').focus();
  $('form').onsubmit = async (ev) => {
    ev.preventDefault(); const b = $('form button'); b.disabled = true; let r;
    try { r = langkah ? await sambung.kode(langkah, $('#kodehp').value.trim()) : await sambung.password($('#u').value.trim(), $('#p').value); } catch (_) { r = { ok: false, error: 'Belum tersambung. Periksa internet lalu coba lagi.' }; }
    b.disabled = false; if (!r.ok) { $('#pesan').textContent = r.error; $('#pesan').hidden = false; return; } if (langkah) dalam(); else layarMasuk('', r.langkah);
  };
}
if (sambung.adaSesi()) dalam(); else layarMasuk('');
