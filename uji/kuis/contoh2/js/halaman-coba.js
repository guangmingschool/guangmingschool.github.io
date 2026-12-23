// Versi coba: server dan database ditiru di browser ini. Data siswa rekaan.
import { layani } from './inti.js';
import { buatDbMemori } from './db-memori.js';
import { dataTiruan } from './data-tiruan.js';
import { TES_AWAL } from './tes-awal.js';
import { pasangGuru } from './guru.js';
import { pasangSiswa } from './siswa.js';
import { e, angka, buatSimpanan, kodeTeks } from './alat.js';
const S = buatSimpanan('kuis_coba_'), PIN = '2468';
let D, db, jam = null, putus = false;
const now = () => jam ?? Date.now(), ctx = (guru) => ({ db, now, ip: 'coba', guru }), PANJI = () => D.profil[0];
const simpan = () => S.tulis('data', D);
const g = async (a, d) => { const r = await layani(a, d, ctx(PANJI())); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; }, s = async (a, d) => { const r = await layani(a, d, ctx(null)); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
/** Mengisi contoh: Kuis 1 sudah ditutup, pre-test dan S2 sudah jalan, Kuis 2 sedang dibuka. */
export async function isiContoh() {
  D = dataTiruan(); db = buatDbMemori(D); const awal = Date.now(), menit = (m) => { jam = awal + m * 60000; }; menit(-9 * 1440);
  const id = []; for (const t of TES_AWAL) { id.push((await g('g.tes.simpan', { ...t, mapel_id: 'komputer' })).id); jam += 1000; }
  await g('g.pin', { kelas: 'SMP 1', buat: 'kosong' });
  // semua siswa contoh memakai PIN yang sama supaya gampang dicoba
  const satu = await layaniPin(PIN); for (const k of Object.keys(D.kuis.pin)) Object.assign(D.kuis.pin[k], satu);
  const siswa = D.siswa.slice(0, 12).map((x) => x.id);
  const kerja = async (kode, i, betul, kumpul = true) => { const m = await s('s.mulai', { kode, siswa: siswa[i], pin: PIN }), q = m.tes.soal, isi = {}, asli = {}; for (const t of D.kuis.tes) for (const x of t.isi.soal || []) asli[x.id] = x;
    q.forEach((x, n) => { if (kumpul || n < betul) isi[x.id] = [((n * 7 + i * 3) % q.length) < betul ? asli[x.id].kunci[0] : (asli[x.id].kunci[0] + 1 + ((n + i) % 3)) % 4]; });
    await s(kumpul ? 's.kumpul' : 's.simpan', { token: m.token, versi: 1, jawaban: isi }); };
  menit(-7 * 1440); const k1 = await g('g.sesi.buat', { tes: id[0], kelas: 'SMP 1', buka: true, tujuan: { kat: 'lat', kol: 0 }, otomatis: true });
  for (const [i, b] of [8, 9, 6, 10, 7, 8, 5, 9, 8, 7, 10].entries()) { jam += 20000; await kerja(k1.kode, i, b); } menit(-7 * 1440 + 12); await g('g.sesi.ubah', { id: k1.id, status: 'tutup' });
  const ngetik = async (kode, i, kata, salah) => { const m = await s('s.mulai', { kode, siswa: siswa[i], pin: PIN }); let t = m.tes.ketik.teks.split(' ').slice(0, kata); t = t.map((w, n) => (n % salah === salah - 1 ? w.slice(0, -1) + 'x' : w)); const a = jam; jam += 123000; await s('s.kumpul', { token: m.token, versi: 1, jawaban: { ketikan: t.join(' ') }, ms: 120000 }); jam = a + 2000; };
  menit(-6 * 1440); const pre = await g('g.sesi.buat', { tes: id[2], kelas: 'SMP 1', buka: true }); for (let i = 0; i < 12; i++) await ngetik(pre.kode, i, 14 + ((i * 5) % 11), 9 + (i % 4)); jam += 200000; await g('g.sesi.ubah', { id: pre.id, status: 'tutup' });
  menit(-1440); const s2 = await g('g.sesi.buat', { tes: id[3], kelas: 'SMP 1', buka: true, pembanding: pre.id, tujuan: { kat: 'tes', kol: 0 }, otomatis: true }); for (let i = 0; i < 12; i++) await ngetik(s2.kode, i, 21 + ((i * 7) % 15), 12 + (i % 5)); jam += 200000; await g('g.sesi.ubah', { id: s2.id, status: 'tutup' });
  const h = await g('g.hasil', { id: s2.id }); for (const [i, x] of h.siswa.slice(0, 7).entries()) await g('g.ketik.nilai', { id: x.hasil.id, teknik: [4, 3, 3, 4, 2, 3, 4][i] });
  menit(-4); const k2 = await g('g.sesi.buat', { tes: id[1], kelas: 'SMP 1', buka: true, tujuan: { kat: 'lat', kol: 1 }, otomatis: true });
  for (const [i, b] of [[0, 9], [2, 7], [3, 10], [5, 8]]) { jam += 9000; await kerja(k2.kode, i, b); } for (const [i, b] of [[4, 6], [6, 3], [8, 7]]) { jam += 9000; await kerja(k2.kode, i, b, false); }
  jam = null; simpan(); return { k1, pre, s2, k2, D };
}
async function layaniPin(pin) { // sidik PIN dibuat lewat jalur yang sama dengan aplikasi: ulangi sampai cocok tidak perlu, cukup hitung PBKDF2 di sini
  const enc = new TextEncoder(), garam = 'contohgaram', k = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(garam), iterations: 10000 }, k, 256);
  return { garam, sandi: Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('') };
}
const jeda = () => new Promise((r) => setTimeout(r, 120));
const panggil = (guru) => async (a, d) => { await jeda(); if (putus && !guru) throw new Error('putus'); const r = await layani(a, JSON.parse(JSON.stringify(d || {})), ctx(guru ? PANJI() : null)); simpan(); return JSON.parse(JSON.stringify(r)); };

export async function mulaiCoba(akar) {
  const lama = S.baca('data'); if (lama?.kuis?.tes?.length) { D = lama; db = buatDbMemori(D); } else await isiContoh();
  akar.innerHTML = `<div class="pilihan"><div><b>Versi coba</b><div class="tabcoba" role="tablist"><button role="tab" data-p="guru">Halaman guru</button><button role="tab" data-p="siswa">Halaman siswa</button><button role="tab" data-p="nilai">Data nilai</button></div><button data-ulang>Mulai dari awal</button></div><p>Nama siswa di sini rekaan. Yang kamu ubah hanya tersimpan di browser ini.</p></div>
    <section id="pguru"></section><section id="psiswa" hidden><div class="petunjukcoba"><p id="bantu"></p><label class="c"><input type="checkbox" id="putus"><span>Tiru internet putus</span></label></div><div id="asiswa"></div></section><section id="pnilai" hidden></section>`;
  const $ = (q) => akar.querySelector(q), G = pasangGuru($('#pguru'), panggil(true), { awalan: 'kuis_coba_guru_', alamatSiswa: 'https://guangmingschool.github.io/uji/kuis/' }); let H = pasangSiswa($('#asiswa'), panggil(false), { awalan: 'kuis_coba_siswa_' });
  function nilai() {
    const kom = D.komponen[0], kolom = kom.data.kategori.flatMap((k) => Array.from({ length: k.kolom }, (_, i) => ({ k: k.id, i, n: k.judul[i] || k.nama + ' ' + (i + 1) }))).filter((x) => !(x.k === 'tes' && x.i === 2)), log = D.kuis.log.length;
    $('#pnilai').innerHTML = `<div class="kepala"><div><b>Data nilai Komputer SMP 1</b></div></div><main class="isi"><p>Tiruan tempat nilai di website. Kolomnya terisi sendiri dari kuis. Nilai 91 milik Bima diketik guru, jadi kuis tidak menimpanya.</p><div class="gulir"><table><thead><tr><th>Nama</th>${kolom.map((x) => `<th class="angka">${e(x.n)}</th>`).join('')}</tr></thead><tbody>${D.siswa.slice(0, 12).map((x) => { const n = D.nilaiKomponen.find((y) => y.siswa_id === x.id)?.data || {}; return `<tr><td>${e(x.nama)}</td>${kolom.map((c) => `<td class="angka">${n[c.k]?.[c.i] ? e(angka(n[c.k][c.i])) : '<span class="redup">kosong</span>'}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div>${log ? '' : ''}</main>`;
  }
  function pilih(p) {
    akar.querySelectorAll('[data-p]').forEach((b) => b.setAttribute('aria-selected', b.dataset.p === p)); for (const x of ['guru', 'siswa', 'nilai']) $('#p' + x).hidden = x !== p;
    if (p === 'nilai') nilai(); if (p === 'siswa') { const b = D.kuis.sesi.filter((x) => x.status === 'buka').at(-1); $('#bantu').innerHTML = b ? `Kode yang sedang dibuka: <b>${kodeTeks(b.kode)}</b> (${e(b.isi.judul)}). PIN semua siswa contoh: <b>${PIN}</b>.` : 'Belum ada kuis yang dibuka. Buka dulu dari halaman guru.'; }
  }
  akar.querySelector('.pilihan').onclick = async (ev) => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.p) return pilih(b.dataset.p); if ('ulang' in b.dataset) { b.disabled = true; H.hentikan(); G.hentikan(); for (const k of ['kuis_coba_siswa_sesi', 'kuis_coba_siswa_jawab', 'kuis_coba_guru_draf']) { try { localStorage.removeItem(k); } catch (_) { /* kosong */ } } putus = false; await isiContoh(); mulaiCoba(akar); } };
  $('#putus').onchange = (ev) => { putus = ev.target.checked; if (!putus) window.dispatchEvent(new Event('online')); };
  pilih('guru'); await G.siap; const buka = D.kuis.sesi.filter((x) => x.status === 'buka').at(-1); if (buka) await G.buka(buka.id); return { G, H, pilih };
}
