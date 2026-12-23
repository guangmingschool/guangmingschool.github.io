import { KONFIG } from './konfig.js';
import { buatSambungan } from './sambungan.js';
import { pasangGuru } from './guru.js';
import { e } from './alat.js';
// Dibuka di dalam website (menu Kuis & Tes): memakai sesi website, tanpa masuk lagi. Hanya berlaku di alamat yang sama.
const induk = (() => { try { return (window.parent !== window && window.parent.GM_KUIS) || null; } catch (_) { return null; } })();
const akar = document.getElementById('app'), sambung = buatSambungan(KONFIG); let h = null;
async function keluar(teks) { h?.hentikan(); h = null; if (typeof teks !== 'string') await sambung.keluar(); layarMasuk(typeof teks === 'string' ? teks : ''); }
const dalam = () => { h = pasangGuru(akar, sambung.guru, { awalan: KONFIG.awalan + 'guru_', alamatSiswa: new URL('../', location.href).href.split('#')[0], keluar }); };
const bingkai = (ket, isi, tombol, teks) => `<div class="masuk"><div class="kepala"><div><h1>Kuis Guang Ming</h1><p>${ket}</p></div></div><form class="isi sempit"><div class="kartu">${isi}
    <p class="pesan salah" role="alert" id="pesan" ${teks ? '' : 'hidden'}>${e(teks || '')}</p><button class="tb utama" style="justify-content:center">${tombol}</button><a href="../">Halaman siswa</a></div></form></div>`;
const $ = (q) => akar.querySelector(q), PUTUS = { ok: false, error: 'Belum tersambung. Periksa internet lalu coba lagi.' };
function saatKirim(kerja, lanjut) {
  $('input').focus();
  $('form').onsubmit = async (ev) => {
    ev.preventDefault(); const b = $('form button'); b.disabled = true; let r; try { r = await kerja(); } catch (_) { r = PUTUS; }
    b.disabled = false; if (!r.ok) { $('#pesan').textContent = r.error; $('#pesan').hidden = false; return; } lanjut(r);
  };
}
function layarMasuk(teks, langkah) {
  const p = langkah?.pasang;
  akar.innerHTML = bingkai(p ? 'Satu langkah lagi: pasang Kode HP.' : 'Halaman guru. Pakai akun website sekolah.', langkah ? `${p ? `<p>Pindai gambar ini dengan Google Authenticator, atau tekan tombol di bawahnya kalau kamu membuka halaman ini di HP.</p><img class="qr" alt="Kode QR untuk aplikasi autentikator" src="${e(p.qr)}"><a class="tb" style="justify-content:center" href="${e(p.uri)}">Buka di aplikasi autentikator</a><details><summary>Tidak bisa memindai?</summary><p>Ketik kunci ini di aplikasi autentikator:</p><p class="kuncihp">${e(p.rahasia.replace(/(.{4})/g, '$1 '))}</p></details>` : ''}<label class="f" for="kodehp">Kode HP (6 angka dari aplikasi autentikator)<input id="kodehp" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></label>`
    : '<label class="f" for="u">Username<input id="u" autocomplete="username" autocapitalize="off" spellcheck="false"></label><label class="f" for="p">Password<input id="p" type="password" autocomplete="current-password"></label>', langkah ? 'Masuk' : 'Lanjut', teks);
  saatKirim(() => (langkah ? sambung.kode(langkah, $('#kodehp').value.trim()) : sambung.password($('#u').value.trim(), $('#p').value)), (r) => (langkah ? dalam() : layarMasuk('', r.langkah)));
}
/** Hanya situs uji: tautan sekali pakai untuk membuat password sendiri. */
async function layarAktif(kunci) {
  akar.innerHTML = '<main class="isi"><p>Membuka tautanmu</p></main>'; let r; try { r = await sambung.aktif(kunci); } catch (_) { r = PUTUS; }
  if (!r.ok) return layarMasuk(r.error);
  const { username, nama } = r.data;
  akar.innerHTML = bingkai('Buat password untuk akun situs uji.', `<p>Akun untuk <b>${e(nama)}</b>. Username-mu <b>${e(username)}</b>.</p><input type="text" name="username" autocomplete="username" value="${e(username)}" readonly hidden>
    <label class="f" for="p1">Password baru (minimal 10 huruf atau angka)<input id="p1" type="password" autocomplete="new-password"></label><label class="f" for="p2">Ulangi password<input id="p2" type="password" autocomplete="new-password"></label>`, 'Simpan password');
  let jadi = false;
  saatKirim(async () => {
    const a = $('#p1').value; if (a !== $('#p2').value) return { ok: false, error: 'Kedua password belum sama.' };
    if (!jadi) { const x = await sambung.aktif(kunci, a); if (!x.ok) return x; jadi = true; history.replaceState(null, '', location.pathname); }
    return sambung.password(username, a);
  }, (x) => layarMasuk('', x.langkah)); $('#p1').focus();
}
const undangan = KONFIG.aktivasi && /^#aktif=([0-9a-f]{64})$/.exec(location.hash);
if (induk) pasangGuru(akar, induk.guru, { awalan: KONFIG.awalan + 'guru_', alamatSiswa: new URL('../', location.href).href.split('#')[0] });
else if (undangan) layarAktif(undangan[1]); else if (sambung.adaSesi()) dalam(); else layarMasuk('');
if (KONFIG.aktivasi) addEventListener('hashchange', () => { if (/^#aktif=/.test(location.hash)) location.reload(); });
