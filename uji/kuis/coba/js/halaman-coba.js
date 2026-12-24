// Versi coba: server dan database ditiru di browser ini. Soal dan nama siswa rekaan. Dipakai uji otomatis dan untuk mencoba di browser sungguhan.
import { layani } from './inti.js?v=sem4';
import { buatDbMemori } from './db-memori.js?v=sem4';
import { dataTiruan } from './data-tiruan.js?v=sem4';
import { TES_CONTOH, GAMBAR_CONTOH } from './tes-contoh.js?v=sem4';
import { pasangGuru } from './guru.js?v=sem4';
import { pasangSiswa } from './siswa.js?v=sem4';
import { tanam } from './tanam.js?v=sem4';
import { e, buatSimpanan, kodeTeks } from './alat.js?v=sem4';
const S = buatSimpanan('kuis_coba_'); let D, db, putus = false;
const gambar = { tautan: async (n) => Object.fromEntries(n.map((x) => [x, D.gambar?.[x] || GAMBAR_CONTOH[x] || ''])), simpan: async (n, isi, tipe) => { (D.gambar ||= {})[n] = 'data:' + tipe + ';base64,' + isi; }, ada: async (n) => !!(D.gambar?.[n] || GAMBAR_CONTOH[n]) };
const ctx = (guru) => ({ db, now: () => Date.now(), ip: 'coba', guru, gambar });
export async function isiContoh() {
  D = dataTiruan(); db = buatDbMemori(D);
  for (const t of TES_CONTOH) { const r = await layani('g.tes.simpan', { ...t, mapel_id: t.mapel_id }, ctx(D.profil[0])); if (!r.ok) throw new Error(t.judul + ': ' + r.error); }
  S.tulis('data', D); return D;
}
const jeda = () => new Promise((r) => setTimeout(r, 60));
const panggil = (guru) => async (a, d) => { if (a !== 's.awas') await jeda(); if (putus && !guru) throw new Error('putus'); const lama = S.baca('data'); if (lama) { D = lama; db = buatDbMemori(D); } const r = await layani(a, JSON.parse(JSON.stringify(d || {})), ctx(guru ? D.profil.find((x) => x.id === D.akun) || D.profil[0] : null)); S.tulis('data', D); return JSON.parse(JSON.stringify(r)); };
export const panggilGuru = (a, d) => panggil(true)(a, d), siapkan = async () => { if (!S.baca('data')?.kuis?.tes?.length) await isiContoh(); else D = S.baca('data'); };
/** cara: 'siswa' = hanya halaman siswa (untuk HP), 'website' = halaman guru ditanam seperti di website. */
export async function mulaiCoba(akar, { cara = '', kode = '' } = {}) {
  await siapkan();
  if (cara === 'siswa') return pasangSiswa(akar, panggil(false), { awalan: 'kuis_coba_siswa_', kode });
  if (cara === 'website') { let H = null; const pindah = (halaman, arg) => { H?.hentikan(); akar.innerHTML = ''; H = tanam(akar, panggil(true), { awalan: 'kuis_coba_guru_', alamatSiswa: opsiAlamat(), alamatLatihan: opsiAlamat()?.replace(/siswa\/$/, 'latihan/'), semester: (S.baca('data')?.periode || []).map((x) => ({ id: x.id, label: `${x.tahun_ajaran} - Semester ${x.semester}` })), halaman, arg, pindah }); }; pindah('mulai'); return { pindah }; }
  akar.innerHTML = `<div class="pilihan"><div><b>Versi coba</b><div class="tabcoba" role="tablist"><button role="tab" data-p="guru">Halaman guru</button><button role="tab" data-p="siswa">Halaman siswa</button></div><button data-ulang>Mulai dari awal</button></div><p>Soal dan nama siswa di sini rekaan. Yang kamu ubah hanya tersimpan di browser ini.</p></div>
    <section id="pguru"></section><section id="psiswa" hidden><div class="petunjukcoba"><p id="bantu"></p><label class="c"><input type="checkbox" id="putus"><span>Tiru internet putus</span></label></div><div id="asiswa"></div></section>`;
  const $ = (q) => akar.querySelector(q), G = pasangGuru($('#pguru'), panggil(true), { awalan: 'kuis_coba_guru_', alamatSiswa: opsiAlamat(), alamatLatihan: opsiAlamat()?.replace(/siswa\/$/, 'latihan/'), semester: (S.baca('data')?.periode || []).map((x) => ({ id: x.id, label: `${x.tahun_ajaran} - Semester ${x.semester}` })) }); let H = null;
  function pilih(p) {
    akar.querySelectorAll('[data-p]').forEach((b) => b.setAttribute('aria-selected', b.dataset.p === p)); for (const x of ['guru', 'siswa']) $('#p' + x).hidden = x !== p;
    if (p === 'siswa') { H ||= pasangSiswa($('#asiswa'), panggil(false), { awalan: 'kuis_coba_siswa_' }); const b = S.baca('data').kuis.sesi.filter((x) => x.status === 'buka').at(-1); $('#bantu').innerHTML = b ? `Kode yang sedang dibuka: <b>${kodeTeks(b.kode)}</b> (${e(b.isi.judul)}).` : 'Belum ada kuis yang dibuka. Mulai dulu dari halaman guru.'; }
  }
  $('.pilihan').onclick = async (ev) => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.p) return pilih(b.dataset.p); if ('ulang' in b.dataset) { H?.hentikan(); G.hentikan(); for (const k of ['kuis_coba_siswa_sesi', 'kuis_coba_siswa_jawab', 'kuis_coba_guru_draf', 'kuis_coba_data']) { try { localStorage.removeItem(k); } catch (_) { /* kosong */ } } putus = false; mulaiCoba(akar); } };
  $('#putus').onchange = (ev) => { putus = ev.target.checked; if (!putus) window.dispatchEvent(new Event('online')); };
  pilih('guru'); await G.siap; return { G, siswa: () => H, pilih, data: () => S.baca('data') };
}
const opsiAlamat = () => (typeof location === 'undefined' || /contoh\.test/.test(location.host) ? undefined : new URL('siswa/', location.href.split(/[?#]/)[0]).href);
