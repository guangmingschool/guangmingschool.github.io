// Inti aplikasi kuis. Tidak tahu soal HTTP atau Supabase: semua lewat ctx, jadi bisa diuji di Node dan dipakai di versi coba.
// ctx = { db: (op, p) => hasil, now: () => ms, ip: string, guru: null | {id, username, nama, peran, guru, buka},
//         gambar: { tautan(daftar) => {nama: url}, simpan(nama, base64, tipe), ada(nama) => bool } }
import { Galat, normTes, periksa, hasilKetik, nilaiKetik, tampilSoal, tinjauSoal, keAsli, keSiswa, gambarSoal, RE_GAMBAR, pinLemah } from './soal.js?v=1.57.0b';

export const ATURAN = '38d794100c65';             // diganti sidik soal.mjs + inti.mjs saat dibangun; halaman dan server harus sama
export const TENGGANG = 60;               // detik setelah waktu habis untuk koneksi lambat
export const JEDA_AWAS = 7;               // detik di luar halaman sebelum dihitung peringatan (muat ulang dan notifikasi singkat tidak dihitung)
export const BATAS_AWAS = 3;              // peringatan ke-3 mengunci kuis sampai guru membukanya
const KODE = 'ABCDEFGHJKMNPQRTUVWXY2346789';  // tanpa huruf/angka yang mirip (I L O S Z 0 1 5)
const iso = (ms) => new Date(ms).toISOString();
const ACAK = globalThis.crypto;
export function angkaAcak(n) { const maks = Math.floor(0x100000000 / n) * n, a = new Uint32Array(1); do ACAK.getRandomValues(a); while (a[0] >= maks); return a[0] % n; }
const pilihAcak = (abjad, n) => Array.from({ length: n }, () => abjad[angkaAcak(abjad.length)]).join('');
export const idBaru = (awal) => awal + pilihAcak('abcdefghijkmnpqrstuvwxyz23456789', 14);
export function kocok(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = angkaAcak(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
const enc = new TextEncoder();
const sidik = async (s) => hex(await ACAK.subtle.digest('SHA-256', enc.encode(s)));
async function sandiPin(pin, garam) {
  const k = await ACAK.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  return hex(await ACAK.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(garam), iterations: 10000 }, k, 256));
}
const kunciTujuan = (t) => (t && POLA_KAT.test(t.kat) ? (t.baru === true ? { kat: t.kat, baru: true } : Number.isInteger(t.kol) && t.kol >= 0 && t.kol < 15 ? { kat: t.kat, kol: t.kol } : null) : null);

// ---------- percobaan ----------
function buatSusunan(isi) {
  if (isi.jenis === 'ketik') return {};
  let d = isi.acakSoal || isi.ambil ? kocok(isi.soal) : isi.soal;
  if (isi.ambil) { d = d.slice(0, isi.ambil); if (!isi.acakSoal) d = isi.soal.filter((s) => d.includes(s)); }
  const opsi = {};
  for (const s of d) if (s.tipe === 'jodoh' || s.tipe === 'urut') {   // selalu dikocok; urutan yang benar tidak pernah tampil lebih dulu
    const urut = (s.tipe === 'jodoh' ? s.pasangan : s.opsi).map((_, i) => i); let k = kocok(urut); for (let i = 0; i < 20 && k.every((x, n) => x === n); i++) k = kocok(urut); opsi[s.id] = k;
  } else if (s.opsi && s.tipe !== 'bsp') {
    const urut = s.opsi.map((_, i) => i);
    // pilihan yang merujuk urutan ("semua benar", "A dan B") dan Benar/Salah tidak dikocok
    const terikat = s.opsi.some((x) => /\b(semua|kedua|keduanya|di atas|bukan salah satu|tidak ada yang)\b|^\s*[A-F]\s*(,|dan|&)\s*[A-F]\b/i.test(x)) || (s.opsi.length === 2 && /^benar$/i.test(s.opsi[0]));
    opsi[s.id] = isi.acakOpsi && !terikat ? kocok(urut) : urut;
  }
  return { soal: d.map((s) => s.id), opsi };
}
const soalSiswa = (isi, su) => su.soal.map((id) => isi.soal.find((s) => s.id === id));
function rapikanJawaban(isi, su, j) {
  const o = {}; if (!j || typeof j !== 'object') return o;
  if (isi.jenis === 'ketik') return { ketikan: String(j.ketikan ?? '').slice(0, isi.ketik.teks.length + 500) };
  for (const s of soalSiswa(isi, su)) { const x = keAsli(s, su.opsi?.[s.id], j[s.id]); if (x !== undefined) o[s.id] = x; }
  return o;
}
async function awalKetik(ctx, sesi, siswa) {
  if (!sesi.pembanding) return undefined;
  const c = (await ctx.db('coba.daftar', { sesi: sesi.pembanding, siswa })).filter((x) => x.kumpul && x.hasil);
  return c.length ? c[c.length - 1].hasil.kpm : undefined;
}
async function hitung(ctx, sesi, c, jawaban, msKlien) {
  const isi = sesi.isi;
  if (isi.jenis !== 'ketik') { const { nilai, ...hasil } = periksa(soalSiswa(isi, c.susunan), jawaban, isi.skor); return { hasil, nilai, penilaian: c.penilaian || {} }; }
  const penuh = isi.ketik.detik * 1000, lewat = ctx.now() - Date.parse(c.mulai);
  // waktu dari browser hanya dipercaya sejauh cocok dengan jam server (selisih hitung mundur + jaringan paling banyak 10 detik)
  const ms = msKlien ? Math.min(penuh, Math.max(5000, lewat - 10000, Math.min(msKlien, lewat))) : penuh;
  const h = hasilKetik(isi.ketik.teks, jawaban.ketikan, ms), penilaian = { ...(c.penilaian || {}) };
  if (penilaian.awal === undefined) { const a = await awalKetik(ctx, sesi, c.siswa_id); if (a !== undefined) penilaian.awal = a; }
  if (!isi.ketik.dinilai) return { hasil: h, nilai: null, penilaian };
  const n = nilaiKetik(h, isi.ketik.rubrik, penilaian);
  return { hasil: { ...h, skor: n.skor }, nilai: n.nilai, penilaian };
}
async function kumpulkan(ctx, sesi, c, jawaban, cara, ms) {
  const h = await hitung(ctx, sesi, c, jawaban, ms);
  const r = await ctx.db('coba.kumpul', { id: c.id, cara, jawaban, ...h, now: iso(ctx.now()) });
  if (r.baru) await kirimOtomatis(ctx, sesi, r);
  return r;
}
/** Nasib nilai satu siswa: 'masuk' (ada di Input Nilai), 'biar' (guru memilih mempertahankan nilai yang sudah ada), 'beda' (belum masuk karena di sana ada nilai lain), 'luar' (siswanya sudah pindah kelas, jadi nilainya diurus guru sendiri), atau 'belum'. Sama dengan kuis.nilai_status di SQL. */
export function nasibNilai(sesi, c, k, sekarang = '', pindah = false) {
  if (!c || c.nilai === null || c.nilai === undefined) return ''; const t = sesi.tujuan, sama = (x) => x !== undefined && x !== null && Number(x) === Number(c.nilai);
  const b = c.keadaan?.biar, n = !t || sekarang === '' ? 'belum' : k && k.kat === t.kat && k.kol === t.kol && sama(k.nilai) ? 'masuk' : b && b.ke === t.kat + '.' + t.kol && sama(b.biar) ? 'biar' : 'beda';
  return !pindah || n === 'masuk' || n === 'biar' ? n : sama(c.keadaan?.luar) ? 'biar' : 'luar';
}
/** Nama tes untuk ditulis di atas kolom nilai: paling panjang 40 huruf (batas website). Kalau terlalu panjang, nama mapel dan kelas dibuang dulu, lalu bagian tengahnya. */
export function labelKolom(judul, mapel = '') {
  const rapi = (x) => x.replace(/\s+/g, ' ').trim(); let t = rapi(String(judul || '').replace(/[\u0000-\u001f\u007f]/g, ' ')); if (t.length <= 40) return t;
  for (const b of [/\bkelas\s+(?:[IVX]+|\d+)\b/gi, mapel ? new RegExp('(^|\\s)' + mapel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s|$)', 'gi') : null]) if (b) { const p = rapi(t.replace(b, ' ')).replace(/^[\s:,-]+|[\s:,-]+$/g, ''); if (p.length >= 8) t = p; if (t.length <= 40) return t; }
  const kata = t.split(' '); let a = '', z = ''; while (kata.length && (kata[kata.length - 1] + (z && ' ') + z).length <= 14) z = kata.pop() + (z && ' ') + z;
  while (kata.length && (a + (a && ' ') + kata[0]).length <= 37 - z.length) a += (a && ' ') + kata.shift(); return a ? rapi(a + ' … ' + z).slice(0, 40).trim() : t.slice(0, 39) + '…';
}
const POLA_KAT = /^(lit|lat|tes|pts|pas|prk|tgs|prs|wrl|buk|c[1-4])$/, MAKS_KOLOM = (id) => (/^c/.test(id) ? 10 : 15), bisaTambah = (g) => g.kolom > 0 && g.kolom < MAKS_KOLOM(g.id) && !['pts', 'pas'].includes(g.id);   // kolom PTS dan PAS hanya ditambah guru di Input Nilai
/** Tempat nilai yang disarankan untuk satu kuis: 'tes.1', '+tes' (kolom baru), atau ''. Kolom yang berisi nilai, dipakai kuis lain, diisi rubrik, atau sudah diberi label lain oleh guru tidak pernah disarankan. */
export function saranKolom(judul, label, kategori, kolom) {
  const bebas = kolom.filter((x) => !x.rubrik && !x.terisi && !x.dipakai), id = (x) => (x ? x.kat + '.' + x.kol : ''), j = String(judul || '');
  const kode = /\b(Kuis \d+|S\d+)\b/i.exec(j)?.[1].toLowerCase(), cocok = bebas.find((x) => x.judul && x.judul === label) || (kode && bebas.find((x) => (x.judul.toLowerCase() + ' ').replace(',', ' ').startsWith(kode + ' '))); if (cocok) return id(cocok);
  const ada = kategori.filter((g) => g.kolom > 0), cari = (f) => ada.find(f), g = (/\bPTS\b/i.test(j) && cari((x) => x.id === 'pts')) || (/\bPS?AS\b/i.test(j) && cari((x) => x.id === 'pas')) || cari((x) => x.id === 'tes') || cari((x) => /^c/.test(x.id) && /tes|kuis|ulangan/i.test(x.nama)) || cari((x) => x.id === 'tgs') || cari((x) => x.id === 'lat');
  if (!g) return ''; const k = bebas.find((x) => x.kat === g.id && !x.judul); return id(k) || (bisaTambah(g) ? '+' + g.id : '');
}
/** Menghubungkan kuis ke kolom di Input Nilai. Judul kuis ditulis di atas kolom yang masih kosong; label dan nilai guru tidak diganti. */
async function siapkanKolom(ctx, L, s, t) {
  const m = L.mapel.find((x) => x.id === s.mapel_id)?.nama || '', dasar = { periode: s.periode_id, kelas: s.kelas, mapel: s.mapel_id, oleh: L.g.id, sesi: s.id, judul: labelKolom(s.isi.judul, m), now: iso(ctx.now()) };
  let h = null;
  if (t) { h = await ctx.db('nilai.siap', { ...dasar, kat: t.kat, kol: t.baru ? null : t.kol }); if (h.tolak) throw new Galat(h.tolak); }
  if (s.tujuan && !(h && h.kat === s.tujuan.kat && h.kol === s.tujuan.kol)) await ctx.db('nilai.lepas', { ...dasar, ...s.tujuan });
  return h && { kat: h.kat, kol: h.kol };
}
async function kirimOtomatis(ctx, sesi, c, oleh = sesi.oleh) {
  if (!sesi.otomatis || !sesi.tujuan || c.nilai === null || c.nilai === undefined) return;
  try { await kirimSatu(ctx, sesi, c, oleh, false); } catch (e) { console.error('kirim otomatis', e?.message); }   // hasil siswa tetap tersimpan; guru bisa kirim ulang
}
const kirimSatu = (ctx, sesi, c, oleh, timpa) => ctx.db('nilai.kirim', { sesi: sesi.id, periode: sesi.periode_id, kelas: sesi.kelas, mapel: sesi.mapel_id, siswa: c.siswa_id,
  kat: sesi.tujuan.kat, kol: sesi.tujuan.kol, nilai: String(Number(c.nilai)), oleh, timpa, jaga: c.ke > 1, now: iso(ctx.now()) });   // jaga: nilai hasil mengulang tidak mengganti nilai yang sudah masuk tanpa dipilih guru
const habis = (ctx, c) => !c.kumpul && ctx.now() > Date.parse(c.batas) + TENGGANG * 1000;

/** Waktu yang tertulis di soal cetaknya tidak ikut ditampilkan: yang berlaku waktu kuis ini, dan bisa ditambah guru. */
export const tanpaWaktu = (t) => String(t ?? '').replace(/^[ \t]*Waktu(?: pengerjaan| mengerjakan)?[ \t]*:[ \t]*\d+[ \t]*menit\.?[ \t]*(\n|$)/gim, '').replace(/,[ \t]*\d+[ \t]*menit(?=\))/gi, '').trim();

// ---------- pengawasan dan perangkat ----------
const kejadian = (ctx, sesi, coba, jenis, isi = {}) => ctx.db('kejadian.tambah', { sesi: sesi.id, coba: coba?.id ?? null, jenis, isi, now: iso(ctx.now()) });
/** Satu kepergian: jam mulai keluar (bukan jam kembali) dan lamanya. */
const keluar = (kembali, detik) => ({ waktu: iso(Date.parse(kembali) - (Number(detik) || 0) * 1000), detik });
/** Keadaan satu percobaan dari catatan kejadiannya (urut waktu). */
export function keadaan(kj) {
  const k = { peringatan: [], hitung: 0, kunci: null, pergi: null, lepas: false, batal: false, ditolak: 0, n: -1, susulan: null };
  for (const e of kj) {
    if (e.jenis === 'pergi') { if ((e.isi.n ?? 0) > k.n) k.pergi = e; } else if (e.jenis === 'kembali') { k.pergi = null; k.n = Math.max(k.n, e.isi.n ?? 0); }
    else if (e.jenis === 'peringatan') { k.peringatan.push(keluar(e.waktu, e.isi.detik)); if (!e.isi.catat) k.hitung++; } else if (e.jenis === 'kunci') k.kunci = e.waktu; else if (e.jenis === 'buka') { k.kunci = null; k.hitung = 0; }
    else if (e.jenis === 'lepas') k.lepas = true; else if (e.jenis === 'pakai') k.lepas = false; else if (e.jenis === 'batal') k.batal = true; else if (e.jenis === 'ditolak') k.ditolak++; else if (e.jenis === 'atur' && e.isi.susulan) k.susulan = e.waktu; else if (e.jenis === 'atur' && 'biar' in e.isi) k.biar = e.isi; else if (e.jenis === 'atur' && 'luar' in e.isi) k.luar = e.isi.luar;
  }
  return k;
}
/** Tingkat pengawasan: true = Ketat (terkunci di peringatan terakhir), 'catat' = Catat saja (dicatat untuk guru, tidak pernah terkunci), false = Tanpa pengawasan. */
const bacaAwas = (x, lain) => (x === true || x === 'ketat' ? true : x === 'catat' ? 'catat' : x === false || x === 'bebas' ? false : lain);
/** Matematika dikerjakan sambil menghitung di kertas, jadi layar HP wajar mati: awalnya Catat saja. */
export const awasBawaan = (m) => (/matematika/i.test(m?.nama || '') || /(^|-)mtk$/.test(m?.id || '') ? 'catat' : true);
/** Pengawasan yang berlaku: bawaan sesi, lalu perubahan terakhir oleh guru (sejak = kapan diubah). Tes mengetik tidak diawasi. */
const pengawasan = (sesi, kj) => { if (sesi.isi.jenis === 'ketik') return { awas: false, sejak: 0 }; const x = [...kj].reverse().find((e) => e.jenis === 'atur' && 'awas' in e.isi); return { awas: bacaAwas(x ? x.isi.awas : sesi.isi.awas, false), sejak: x ? Date.parse(x.waktu) : 0 }; };
const diawasi = (sesi, kj) => pengawasan(sesi, kj).awas;
/** Menit yang ditambahkan guru untuk satu kelas selama kuis ini berjalan. */
const tambahanMenit = (kj) => kj.filter((e) => e.jenis === 'atur' && !e.coba).reduce((n, e) => n + (Number(e.isi?.menit) || 0), 0);
const kejadianCoba = async (ctx, c) => { const semua = await ctx.db('kejadian.daftar', { coba: c.id, sesi: c.sesi_id }); return { atur: semua.filter((e) => e.jenis === 'atur'), kj: semua.filter((e) => e.coba === c.id) }; };
/** Siswa kembali ke halaman: hitung lamanya, catat peringatan, dan kunci pada peringatan terakhir. */
async function tutupPergi(ctx, sesi, c, kj, n, lama, jaga) {
  const k = Object.assign(keadaan(kj), { awas: jaga.awas }); if (k.batal || c.kumpul || (!k.pergi && kj.length >= 500)) return k;
  // lama menurut perangkat hanya bisa memendekkan hitungan server (muat ulang di internet lambat bukan pergi lama); tanpa kabar pergi, dibatasi umur percobaan
  const batas = (ctx.now() - Date.parse(k.pergi ? k.pergi.waktu : c.mulai)) / 1000, detik = Math.round(Number.isFinite(lama) ? Math.min(Math.max(0, lama), batas) : k.pergi ? batas : 0);
  if (!k.pergi && (!(detik >= JEDA_AWAS) || (n && n <= k.n))) return k;
  const pergi = k.pergi; await kejadian(ctx, sesi, c, 'kembali', { n: n ?? k.pergi?.isi.n ?? 0, detik }); k.pergi = null;
  // yang keluar sebelum guru mengganti ke Ketat belum tahu aturannya, jadi hanya dicatat
  const mulaiPergi = Date.parse(pergi ? pergi.waktu : iso(ctx.now() - detik * 1000));
  if (detik >= JEDA_AWAS && (jaga.awas !== true || mulaiPergi < jaga.sejak)) { await kejadian(ctx, sesi, c, 'peringatan', { detik, catat: true }); k.peringatan.push(keluar(iso(ctx.now()), detik)); } else if (detik >= JEDA_AWAS && !k.kunci) {
    await kejadian(ctx, sesi, c, 'peringatan', { detik }); k.peringatan.push(keluar(iso(ctx.now()), detik)); k.hitung++; k.baru = detik;
    if (k.hitung >= BATAS_AWAS) { await kejadian(ctx, sesi, c, 'kunci'); k.kunci = iso(ctx.now()); }
  }
  return k;
}
const jamPergi = (n) => Math.max(0, Math.min(1e14, Math.floor(Number(n)) || 0));
const terkunciKah = (k) => !!k && k.awas === true && !!k.kunci;
const awasSiswa = (k) => (k.awas === 'catat' ? { catat: true } : { peringatan: k.hitung, batas: BATAS_AWAS, ...(k.baru ? { baru: k.baru } : {}) });

/** Yang boleh dilihat siswa. Kunci dan pembahasan hanya ikut setelah guru menutup kuis. Soal tidak ikut selama terkunci. */
async function tampilan(ctx, sesi, c, siswa, awas) {
  const isi = sesi.isi, v = { judul: isi.judul, jenis: isi.jenis, kelas: sesi.kelas, petunjuk: tanpaWaktu(isi.petunjuk), siswa, versi: Number(c.versi), selesai: !!c.kumpul };
  const pasangGambar = async (daftar) => { const g = [...new Set(daftar.flatMap(gambarSoal))]; if (g.length) v.gambar = await ctx.gambar.tautan(g); };
  if (!c.kumpul) {
    v.sisaMs = Math.max(0, Date.parse(c.batas) - ctx.now());
    if (awas) { v.awas = awasSiswa(awas); if (terkunciKah(awas)) { v.terkunci = true; return v; } }
    if (isi.jenis === 'ketik') { v.jawaban = c.jawaban; v.ketik = { teks: isi.ketik.teks, detik: isi.ketik.detik }; return v; }
    const d = soalSiswa(isi, c.susunan), o = c.susunan.opsi || {}; v.jawaban = Object.fromEntries(d.filter((s) => s.id in (c.jawaban || {})).map((s) => [s.id, keSiswa(s, o[s.id], c.jawaban[s.id])]));
    v.soal = d.map((s) => tampilSoal(s, o[s.id])); await pasangGambar(d); return v;
  }
  v.cara = c.cara; v.tampil = isi.tampil; v.bolehUlang = !!c.boleh_ulang;
  if (isi.tampil === 'tidak') return v;
  const h = c.hasil || {};
  if (isi.jenis === 'ketik') v.hasil = { kpm: h.kpm, akurasi: h.akurasi, nilai: c.nilai, dinilai: isi.ketik.dinilai };
  else {
    v.hasil = { nilai: c.nilai, benar: h.benar, jumlah: h.jumlah, ...(h.bagian ? { sebagian: Object.keys(h.bagian).length } : {}) };
    if (isi.tampil === 'bahas') {
      v.bahasNanti = sesi.status !== 'tutup';
      if (sesi.status === 'tutup') { const d = soalSiswa(isi, c.susunan); v.bahas = d.map((s) => ({ ...tinjauSoal(s, c.susunan.opsi?.[s.id], c.jawaban[s.id]), benar: h.rinci[s.id], bagian: h.bagian?.[s.id] })); await pasangGambar(d); }
    }
  }
  return v;
}
/** Semester yang sudah lewat menampilkan semua siswanya, juga yang sekarang sudah lulus atau pindah. */
const namaKelas = (ctx, sesi) => ctx.db(ctx.per && sesi.periode_id !== ctx.per.id ? 'siswa.semua' : 'siswa', { periode: sesi.periode_id, kelas: sesi.kelas });
const rapiKode = (k) => String(k ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
async function batasi(ctx, k, maks, detik) {
  if (!(await ctx.db('laju', { k: (await sidik(k)).slice(0, 32), maks, detik, now: iso(ctx.now()) }))) throw new Galat('Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.', 'LAJU');
}
const BATAL_SISWA = 'Kuis ini dibatalkan gurumu, jadi tidak perlu dikerjakan. Kalau ragu, tanya gurumu.', BATAL_GURU = 'Kuis ini sudah dibatalkan. Kalau masih diperlukan, tekan Kembalikan di bagian "Kuis yang dibatalkan" di Hasil Kuis.', BATAL_LAIN = 'Kuis ini sudah dibatalkan oleh guru yang menyiapkannya atau Admin Website, jadi tidak ada di daftar lagi.';
async function sesiTerbuka(ctx, kode) {
  await batasi(ctx, 'kode|' + ctx.ip, 300, 600);     // satu kelas biasanya memakai satu alamat internet
  const s = rapiKode(kode).length >= 6 ? await ctx.db('sesi.ambil', { kode: rapiKode(kode) }) : null;
  if (s?.dibatalkan && ctx.now() - Date.parse(s.dibatalkan) < 14 * 86400000) throw new Galat(BATAL_SISWA, 'BATAL');
  // kuis yang sudah ditutup lebih dari 14 hari tidak bisa dibuka lagi dengan kodenya (daftar nama kelas tidak terus terbuka)
  if (!s || s.dibatalkan || s.status === 'siap' || (s.status === 'tutup' && ctx.now() - Date.parse(s.ditutup) > 14 * 86400000)) throw new Galat('Kode kuis tidak ditemukan. Cek lagi hurufnya atau tanya gurumu.', 'KODE');
  return s;
}
/** Kuis dari semester yang sudah selesai tidak bisa dimulai lagi. Siswa yang sudah mulai tetap bisa kembali ke jawabannya. Hasilnya: null (semester berjalan) atau siswa yang boleh kembali. */
async function pesertaLama(ctx, s) {
  if (!s.periode_id || (await ctx.db('periode'))?.id === s.periode_id) return null;
  const batal = new Set((await ctx.db('kejadian.daftar', { sesi: s.id })).filter((e) => e.jenis === 'batal').map((e) => e.coba)); return new Set((await ctx.db('coba.daftar', { sesi: s.id })).filter((c) => !batal.has(c.id) && !c.boleh_ulang).map((c) => c.siswa_id));
}
const LEWAT = 'Kuis ini dari semester yang sudah selesai. Beri tahu gurumu.';
const jagaDari = (sesi, atur) => { const jaga = pengawasan(sesi, atur); return { jaga, awas: jaga.awas }; };
async function cobaDariToken(ctx, token) {
  const c = /^[a-z0-9]{40}$/.test(token || '') ? await ctx.db('coba.token', { token: await sidik(token) }) : null;
  if (!c) throw new Galat('Kuis ini sudah dibuka di perangkat lain, atau perlu masuk lagi.', 'MASUK');
  const sesi = await ctx.db('sesi.ambil', { id: c.sesi_id }), { atur, kj } = await kejadianCoba(ctx, c);
  if (keadaan(kj).batal) throw new Galat('Gurumu melepas nama ini. Masuk lagi dan pilih namamu sendiri.', 'MASUK');
  return { c: habis(ctx, c) ? await kumpulkan(ctx, sesi, c, c.jawaban, 'waktu') : c, sesi, kj, ...jagaDari(sesi, atur) };
}
/** Untuk halaman hasil: siswa di kelas itu, ditambah yang mengerjakan tetapi sekarang pindah kelas (pindah) atau tidak aktif (keluar), supaya nilainya tidak hilang dari layar guru. */
const siswaHasil = async (ctx, s) => { const lewat = !!ctx.per && s.periode_id !== ctx.per.id; return (await ctx.db('siswa.semua', { periode: s.periode_id, kelas: s.kelas, sesi: s.id })).filter((x) => lewat || x.ikut || (x.aktif && x.kelas === s.kelas)).map((x) => ({ id: x.id, nama: x.nama, kunci: x.kunci, ...(x.kelas !== s.kelas ? { pindah: x.kelas } : {}), ...(x.aktif || lewat ? {} : { keluar: true }) })); };
const siswaDari = async (ctx, sesi, id) => (await namaKelas(ctx, sesi)).find((x) => x.id === id);
const simpanJawaban = async (ctx, sesi, c, d) => {
  const versi = Math.floor(Number(d.versi)); if (!(versi > 0 && versi < 1e9)) throw new Galat('Data tidak valid.');
  return ctx.db('coba.simpan', { id: c.id, versi, jawaban: rapikanJawaban(sesi.isi, c.susunan, d.jawaban), tenggang: TENGGANG, now: iso(ctx.now()) });
};

const SISWA = {
  /** Nama siswa hanya dikirim selama kuis dibuka. */
  async 's.kode'(ctx, d) {
    const s = await sesiTerbuka(ctx, d.kode), i = s.isi, tutup = s.status === 'tutup', atur = tutup ? [] : (await ctx.db('kejadian.daftar', { sesi: s.id })).filter((e) => e.jenis === 'atur');
    const lama = tutup ? null : await pesertaLama(ctx, s); if (lama && !lama.size) throw new Galat(LEWAT, 'TUTUP');
    return { kode: s.kode, judul: i.judul, jenis: i.jenis, kelas: s.kelas, petunjuk: tanpaWaktu(i.petunjuk), sumber: tanpaWaktu(i.sumber), durasi: i.durasi + tambahanMenit(atur), jumlah: i.ambil || i.soal?.length || 0, pin: s.pakai_pin, tutup,
      awas: !tutup && i.jenis !== 'ketik' && diawasi(s, atur), siswa: tutup ? [] : (await namaKelas(ctx, s)).filter((x) => !lama || lama.has(x.id)).map((x) => ({ id: x.id, nama: x.nama })) };
  },
  async 's.mulai'(ctx, d) {
    const s = await sesiTerbuka(ctx, d.kode); if (s.status !== 'buka') throw new Galat('Kuis ini sudah ditutup.', 'TUTUP');
    const siswa = await siswaDari(ctx, s, String(d.siswa || ''));
    if (!siswa) throw new Galat('Pilih namamu dulu.', 'NAMA'); const lama = await pesertaLama(ctx, s); if (lama && !lama.has(siswa.id)) throw new Galat(LEWAT, 'TUTUP');   // sebelum PIN, supaya siswa tidak membuat PIN untuk kuis yang tidak bisa dibuka
    if (s.pakai_pin) {
      const p = await ctx.db('pin.ambil', { kunci: siswa.kunci });
      if (!p) throw new Galat('PIN untuk namamu belum dibuat. Beri tahu gurumu.', 'PIN');
      if (p.kunci_sampai && Date.parse(p.kunci_sampai) > ctx.now()) throw new Galat('PIN salah 5 kali. Coba lagi beberapa menit lagi, atau minta gurumu mereset PIN-mu.', 'PIN');
      const isian = String(d.pin || '').trim(), baru = String(d.pinBaru || '').trim();
      if (!isian) throw new Galat('Kuis ini memakai PIN. Isi PIN-mu dulu.', 'PERLUPIN');   // halaman dibuka sebelum PIN dinyalakan: bukan percobaan yang salah
      // pengiriman ulang sesudah internet putus: PIN barunya sudah tersimpan, jawabannya yang tidak sampai
      const benar = (await sandiPin(isian, p.garam)) === p.sandi || (p.awal === false && !!baru && (await sandiPin(baru, p.garam)) === p.sandi);
      if (!benar || p.gagal) await ctx.db('pin.hasil', { kunci: siswa.kunci, benar, now: iso(ctx.now()) });
      if (!benar) throw new Galat('PIN salah. Cek lagi PIN-mu. Kalau lupa, minta gurumu mereset PIN-mu.', 'PIN');
      if (p.awal !== false) {   // PIN dari guru hanya untuk masuk pertama kali; kuis dan waktunya belum dimulai sebelum siswa punya PIN sendiri
        if (!baru) throw new Galat('Buat PIN-mu sendiri dulu. Kalau isiannya belum terlihat, muat ulang halaman ini.', 'PINBARU');
        if (!/^\d{4}$/.test(baru)) throw new Galat('PIN harus 4 angka.', 'PINBARU'); if (pinLemah(baru)) throw new Galat('PIN itu mudah ditebak. Pilih 4 angka lain.', 'PINBARU'); if (baru === isian) throw new Galat('Pilih PIN yang berbeda dari PIN di kartumu.', 'PINBARU');
        const garam = idBaru(''); if (!(await ctx.db('pin.ganti', { kunci: siswa.kunci, lama: p.garam, garam, sandi: await sandiPin(baru, garam), now: iso(ctx.now()) }))) throw new Galat('PIN-mu baru saja diganti di perangkat lain. Masuk lagi dengan PIN yang baru.', 'PIN');
      }
    }
    const token = pilihAcak('abcdefghijklmnopqrstuvwxyz0123456789', 40), h = await sidik(token);
    for (let i = 0; i < 2; i++) {
      const semua = await ctx.db('coba.daftar', { sesi: s.id, siswa: siswa.id }); let c = semua[semua.length - 1], k = null, awas = false;
      if (c && habis(ctx, c)) c = await kumpulkan(ctx, s, c, c.jawaban, 'waktu');
      if (c && !(c.kumpul && c.boleh_ulang)) {
        const x = await kejadianCoba(ctx, c); awas = diawasi(s, x.atur); k = Object.assign(keadaan(x.kj), { awas });
        // satu nama terkunci ke perangkat pertama; pindah perangkat hanya dengan PIN atau setelah guru melepas namanya
        if (!s.pakai_pin && !(k.lepas && !c.kumpul)) {
          if (k.ditolak < 20) await kejadian(ctx, s, c, 'ditolak');
          throw new Galat(c.kumpul ? 'Nama ini sudah mengumpulkan jawaban. Kalau itu bukan kamu, beri tahu gurumu.' : 'Nama ini sudah dipakai di perangkat lain. Pastikan kamu memilih namamu sendiri. Kalau HP-mu berganti, minta gurumu melepas nama ini.', 'DIPAKAI');
        }
        await ctx.db('coba.tokenbaru', { id: c.id, token: h }); if (k.lepas) await kejadian(ctx, s, c, 'pakai');     // lanjut di perangkat ini; perangkat lama berhenti
        return { token, tes: await tampilan(ctx, s, c, siswa.nama, awas ? k : null) };
      }
      const ms = s.isi.jenis === 'ketik' ? s.isi.ketik.detik * 1000 + 6000 : (s.isi.durasi + tambahanMenit(await ctx.db('kejadian.daftar', { sesi: s.id }))) * 60000;
      if (lama) throw new Galat(LEWAT, 'TUTUP');
      const id = idBaru('c'), batas = iso(ctx.now() + ms);
      const jadi = await ctx.db('coba.buat', { id, sesi_id: s.id, siswa_id: siswa.id, ke: (c?.ke || 0) + 1, token: h, susunan: buatSusunan(s.isi), batas, now: iso(ctx.now()) }); if (jadi === null) { await sesiTerbuka(ctx, d.kode); throw new Galat('Kuis ini sudah ditutup.', 'TUTUP'); }   // dibatalkan atau ditutup tepat saat siswa menekan Mulai: sebabnya dibaca lagi dari keadaan terbaru
      if (jadi) {
        const baru = await ctx.db('coba.ambil', { id }), x = await kejadianCoba(ctx, baru);
        return { token, tes: await tampilan(ctx, s, baru, siswa.nama, diawasi(s, x.atur) ? Object.assign(keadaan([]), { awas: diawasi(s, x.atur) }) : null) };
      }
    }
    throw new Galat('Belum berhasil mulai. Coba sekali lagi.');
  },
  async 's.muat'(ctx, d) {
    // n dan lama ikut bila halaman ini baru dibuka lagi setelah ditinggalkan (membuka situs lain di tab yang sama, tab ditutup)
    const { c, sesi, kj, awas, jaga } = await cobaDariToken(ctx, d.token), k = awas ? await tutupPergi(ctx, sesi, c, kj, jamPergi(d.n) || undefined, d.lama, jaga) : null;
    return { tes: await tampilan(ctx, sesi, c, (await siswaDari(ctx, sesi, c.siswa_id))?.nama || '', k) };
  },
  /** jenis 'pergi' (halaman ditinggalkan, sekaligus menyimpan jawaban terakhir) atau 'kembali'. n = jam perangkat saat pergi, supaya kabar yang terlambat datang tidak salah urut. */
  async 's.awas'(ctx, d) {
    const { c, sesi, kj, awas, jaga } = await cobaDariToken(ctx, d.token); if (d.jawaban && !c.kumpul) await simpanJawaban(ctx, sesi, c, d);
    if (c.kumpul) return { selesai: true }; if (!awas) return { peringatan: 0, batas: BATAS_AWAS, mati: true };
    const n = jamPergi(d.n), k = Object.assign(keadaan(kj), { awas });
    if (d.jenis === 'pergi') { if (!k.pergi && n > k.n && !terkunciKah(k) && kj.length < 400) await kejadian(ctx, sesi, c, 'pergi', { n }); return awasSiswa(k); }
    const b = await tutupPergi(ctx, sesi, c, kj, n, d.lama, jaga); return { ...awasSiswa(b), ...(terkunciKah(b) ? { terkunci: true } : {}) };
  },
  async 's.simpan'(ctx, d) {
    const { c, sesi, kj, awas, jaga } = await cobaDariToken(ctx, d.token); if (c.kumpul) return { selesai: true };
    const r = await simpanJawaban(ctx, sesi, c, d); if (awas && d.hadir && keadaan(kj).pergi) await tutupPergi(ctx, sesi, c, kj, jamPergi(d.n) || undefined, d.lama, jaga);   // siswa jelas sudah di halaman
    return { selesai: !!r.kumpul, versi: Number(r.versi), sisaMs: Math.max(0, Date.parse(c.batas) - ctx.now()) };
  },
  /** Sisa waktu saja, ditanya berkala supaya tambahan waktu dari guru langsung terlihat tanpa memuat soal lagi. */
  async 's.jam'(ctx, d) {
    const { c, kj, awas } = await cobaDariToken(ctx, d.token); if (c.kumpul) return { selesai: true };
    return { sisaMs: Math.max(0, Date.parse(c.batas) - ctx.now()), awas, ...(awas === true && keadaan(kj).kunci ? { terkunci: true } : {}) };
  },
  async 's.kumpul'(ctx, d) {
    const { c, sesi, kj, awas } = await cobaDariToken(ctx, d.token), nama = (await siswaDari(ctx, sesi, c.siswa_id))?.nama || '';
    const k = awas ? Object.assign(keadaan(kj), { awas }) : null, baru = Math.floor(Number(d.versi)) >= Number(c.versi) && d.jawaban;
    if (c.kumpul) {
      // Internet siswa putus saat waktunya habis: jawaban terakhir yang masih tertahan di perangkatnya diterima satu kali, selama kuis belum ditutup (kunci belum tampil)
      const susul = (d.habis || d.tertahan) && c.cara === 'waktu' && sesi.status === 'buka' && sesi.isi.jenis !== 'ketik' && !terkunciKah(k) && baru && Number(d.versi) > Number(c.versi) && await ctx.db('laju', { k: 'susulan|' + c.id, maks: 1, detik: 30 * 86400, now: iso(ctx.now()) });
      if (!susul || !(await ctx.db('coba.waktu', { id: c.id, menit: 0, now: iso(ctx.now()) }))) return { tes: await tampilan(ctx, sesi, c, nama), terima: false };
      await kejadian(ctx, sesi, c, 'atur', { susulan: true }); const r = await kumpulkan(ctx, sesi, { ...c, kumpul: null }, rapikanJawaban(sesi.isi, c.susunan, d.jawaban), 'waktu');
      return { tes: await tampilan(ctx, sesi, r, nama), terima: true };
    }
    // halaman mengira waktunya habis, padahal guru sudah menambahnya selagi internet siswa putus: jawaban disimpan dan kuis dilanjutkan
    if (d.habis && sesi.isi.jenis !== 'ketik' && !terkunciKah(k) && ctx.now() < Date.parse(c.batas) - 3000) { if (baru && Number(d.versi) > 0) await simpanJawaban(ctx, sesi, c, d); return { tes: await tampilan(ctx, sesi, await ctx.db('coba.ambil', { id: c.id }), nama, k), terima: true }; }
    // dikumpulkan halaman karena jamnya habis, bukan karena siswa menekan Selesai: guru masih bisa menambah waktu untuk siswa itu
    const waktuHabis = sesi.isi.jenis !== 'ketik' && ctx.now() >= Date.parse(c.batas) - 3000;
    // selama terkunci jawaban tetap disimpan, tetapi baru dikumpulkan setelah dibuka guru atau waktunya habis
    if (terkunciKah(k) && ctx.now() < Date.parse(c.batas)) { if (baru && Number(d.versi) > 0) await simpanJawaban(ctx, sesi, c, d); return { tes: await tampilan(ctx, sesi, c, nama, k), terima: true }; }
    const r = await kumpulkan(ctx, sesi, c, baru ? rapikanJawaban(sesi.isi, c.susunan, d.jawaban) : c.jawaban, terkunciKah(k) || waktuHabis ? 'waktu' : 'siswa', Number(d.ms) || 0);
    return { tes: await tampilan(ctx, sesi, r, nama), terima: !!baru };
  },
};

// ---------- guru ----------
/** Yang boleh dibuka: Admin semua mapel; guru hanya mapel dan kelas yang ditugaskan kepadanya di semester aktif. */
const LIHAT_LAMA = new Set(['g.awal', 'g.semester', 'g.ingat', 'g.hasil', 'g.hasil.siswa', 'g.hasil.analisis', 'g.rekap', 'g.soal.cetak', 'g.sesi.ubah']);
async function lingkup(ctx, aksi) {
  const g = ctx.guru; if (!g) throw new Galat('Sesi berakhir. Silakan masuk kembali.', 'AUTH');
  const per = await ctx.db('periode'), semua = per ? await ctx.db('mapel', { periode: per.id }) : [], admin = g.peran === 'Admin'; ctx.per = per; ctx.admin = admin; ctx.saya = g.id;
  if (admin) return { g, per, admin, mapel: semua };
  if (g.buka === false) throw new Galat('Akses guru sedang ditutup Admin Website.', 'TUTUP');
  if (!(g.guru ?? g.peran === 'Guru')) throw new Galat('Kuis & Tes hanya untuk guru mapel dan Admin Website.', 'IZIN');
  const tugas = per ? await ctx.db('tugas', { periode: per.id, oleh: g.id }) : [];
  const mapel = semua.map((m) => ({ ...m, kelas: m.kelas.filter((k) => tugas.some((t) => t.mapel_id === m.id && t.kelas === k)) })).filter((m) => m.kelas.length);
  // belum punya tugas di semester ini, tetapi dulu menjalankan kuis: hasil lamanya tetap bisa dilihat
  if (!mapel.length && per && LIHAT_LAMA.has(aksi)) { const L = { g, per, admin, mapel, tanpa: true }; if ((await saringBoleh(ctx, L, (await ctx.db('sesi.daftar', {})).filter((s) => lampau(L, s)))).length) return L; }
  if (!mapel.length) throw new Galat('Kamu belum punya tugas mengajar mapel di semester ini. Minta Admin Website menambahkannya di Pengaturan Rapor, bagian tugas guru.', 'TANPATUGAS');
  return { g, per, admin, mapel };
}
const cekMapel = (L, id, kelas) => { const m = L.mapel.find((x) => x.id === id); if (!m || (kelas !== undefined && !m.kelas.includes(kelas))) throw new Galat('Mapel atau kelas ini bukan tugasmu.', 'IZIN'); return m; };
const kelasTes = (t) => t.isi?.kelas || t.kelas || [];
/** Tes terlihat bila mapelnya diajar dan (bila tes dibatasi untuk kelas tertentu) kelasnya juga. */
const terlihat = (L, t) => { const m = L.mapel.find((x) => x.id === t.mapel_id), k = Array.isArray(kelasTes(t)) ? kelasTes(t) : []; return L.admin || (!!m && (!k.length || k.some((x) => m.kelas.includes(x)))); };
const punyaTes = (L, t) => L.admin || t.oleh === L.g.id;
const sesiBoleh = (L, s) => L.admin || !!L.mapel.find((m) => m.id === s.mapel_id && m.kelas.includes(s.kelas));
// Semester yang sudah lewat: kuisnya hanya dilihat, oleh yang menjalankannya atau yang waktu itu mengajar mapel dan kelasnya. Nilainya masih bisa dimasukkan Admin Website, sama dengan aturan Input Nilai.
const lampau = (L, s) => !!L.per && s.periode_id !== L.per.id;
const tugasDi = (ctx, L, per) => ((L.tugasLama ||= {})[per] ||= ctx.db('tugas', { periode: per, oleh: L.g.id }));
const bolehSesi = async (ctx, L, s) => (lampau(L, s) && !L.admin ? s.oleh === L.g.id || (await tugasDi(ctx, L, s.periode_id)).some((t) => t.mapel_id === s.mapel_id && t.kelas === s.kelas) : sesiBoleh(L, s));
const saringBoleh = async (ctx, L, d) => { const h = []; for (const s of d) if (await bolehSesi(ctx, L, s)) h.push(s); return h; };
/** ubah: kosong = hanya melihat; 'nilai' = memasukkan nilai (di semester lama hanya Admin); true = mengubah kuisnya (hanya semester yang sedang berjalan). */
const LAMPAU = 'Semester kuis ini sudah selesai, jadi kuisnya hanya bisa dilihat.', LAMPAU_NILAI = 'Semester kuis ini sudah selesai. Minta Admin Website memasukkan nilainya.';
const jagaSemester = (L, s, ubah) => { if (ubah && lampau(L, s) && !(ubah === 'nilai' && L.admin)) throw new Galat(ubah === 'nilai' ? LAMPAU_NILAI : LAMPAU, 'LAMPAU'); return s; };
/** Dulu soal tanpa materi disimpan dengan judul tesnya sebagai topik. Isian itu dikosongkan, supaya judul tidak pernah tampil sebagai materi. */
const judul80 = (x) => String(x || '').trim().slice(0, 80);
const materiAsli = (isi, ...judul) => { if (!isi?.soal || isi.materi) return isi; const j = new Set(judul.map(judul80)); return { ...isi, materi: 1, soal: isi.soal.map((s) => (j.has(judul80(s.topik)) ? { ...s, topik: '' } : s)) }; };
async function milik(ctx, L, op, id, ubah) {
  const x = await ctx.db(op, { id: String(id || '') });
  if (!x || !(op === 'tes.ambil' ? terlihat(L, x) : await bolehSesi(ctx, L, x))) throw new Galat('Data tidak ditemukan. Mungkin sudah dihapus.', 'TIDAKADA'); if (x.dibatalkan && ubah !== 'batal') throw new Galat(penyiap(L, x) ? BATAL_GURU : BATAL_LAIN, 'BATAL'); return op === 'tes.ambil' ? x : jagaSemester(L, x, ubah === 'batal' ? '' : ubah);
}
const tesSendiri = async (ctx, L, id) => { const t = await milik(ctx, L, 'tes.ambil', id); if (!punyaTes(L, t)) throw new Galat('Tes ini milik sekolah atau guru lain. Buat salinannya dulu, lalu ubah salinanmu.', 'IZIN'); return t; };
async function cobaMilik(ctx, L, id, ubah) { const c = await ctx.db('coba.ambil', { id: String(id || '') }); if (!c) throw new Galat('Data tidak ditemukan.', 'TIDAKADA'); return { c, sesi: await milik(ctx, L, 'sesi.ambil', c.sesi_id, ubah) }; }
const terakhir = (coba) => { const m = {}; for (const c of coba) m[c.siswa_id] = c; return m; };
/** Nilai percobaan sebelum yang dihitung, dari yang pertama. */
const nilaiLalu = (coba, n) => (n ? sah(coba).filter((c) => c.siswa_id === n.siswa_id && c.kumpul && c.id !== n.id).map((c) => c.nilai) : []);
/** Yang dihitung: percobaan terakhir yang sudah dikumpulkan. */
const dinilai = (coba) => terakhir(sah(coba).filter((c) => c.kumpul));
const menitTambah = (x) => { const m = Math.round(Number(x)); if (!(m >= 1 && m <= 60)) throw new Galat('Tambahan waktu 1 sampai 60 menit.'); return m; };
/** Satu tombol yang ditekan dua kali (atau terkirim ulang) hanya dihitung sekali. ref dibuat halaman guru tiap kali jendelanya dibuka. */
const sekali = async (ctx, id, ref) => !/^[a-z0-9]{6,40}$/.test(ref || '') || !!(await ctx.db('laju', { k: 'tambah|' + id + '|' + ref, maks: 1, detik: 86400, now: iso(ctx.now()) }));
async function rapikanWaktu(ctx, s) {
  let semua = await ctx.db('coba.daftar', { sesi: s.id }), ubah = false;
  for (const c of semua) if (habis(ctx, c)) { await kumpulkan(ctx, s, c, c.jawaban, 'waktu'); ubah = true; }
  if (ubah) semua = await ctx.db('coba.daftar', { sesi: s.id });
  const kj = await ctx.db('kejadian.daftar', { sesi: s.id }), per = {}; for (const e of kj) if (e.coba) (per[e.coba] ||= []).push(e);
  for (const c of semua) c.keadaan = keadaan(per[c.id] || []);
  semua.awas = diawasi(s, kj); if (semua.awas !== true) for (const c of semua) c.keadaan.kunci = null; semua.tambahan = tambahanMenit(kj); semua.takmasuk = !!kj.findLast((e) => e.jenis === 'atur' && !e.coba && 'takmasuk' in e.isi)?.isi.takmasuk; return semua;
}
/** Percobaan yang dibatalkan guru (salah pilih nama) tidak dihitung. */
const sah = (coba) => coba.filter((c) => !c.keadaan?.batal);
/** Yang sedang keluar ketika waktunya habis atau kuisnya ditutup guru tidak pernah kembali: lamanya dihitung sampai saat itu. */
const sampaiSelesai = (k, c) => { const d = c.kumpul && c.cara !== 'siswa' && k.pergi ? Math.round((Date.parse(c.kumpul) - Date.parse(k.pergi.waktu)) / 1000) : 0; return d >= JEDA_AWAS ? [{ waktu: k.pergi.waktu, detik: d }] : []; };
const ringkasAwas = (ctx, c, k = c.keadaan, kumpul = c.kumpul) => ({ peringatan: [...k.peringatan, ...sampaiSelesai(k, c)], terkunci: !kumpul && !!k.kunci, diluar: !kumpul && k.pergi && ctx.now() - Date.parse(k.pergi.waktu) > JEDA_AWAS * 1000 ? k.pergi.waktu : null, dilepas: !kumpul && k.lepas, ditolak: k.ditolak, susulan: kumpul ? k.susulan : null });
/** Kuis bisa dibatalkan selama belum ada siswa yang mulai, oleh yang menyiapkannya atau Admin Website. */
const penyiap = (L, s) => L.admin || s.oleh === L.g.id;
async function hasilSesi(ctx, s) {
  const coba = await rapikanWaktu(ctx, s), akhir = terakhir(sah(coba)), siswa = await siswaHasil(ctx, s), kirim = {}, nasib = {};
  for (const k of await ctx.db('kirim.daftar', { sesi: s.id })) kirim[k.siswa_id] = k;
  const sel = s.tujuan ? await ctx.db('nilai.sel', { periode: s.periode_id, kelas: s.kelas, mapel: s.mapel_id, ...s.tujuan }) : {};
  if (s.tujuan) for (const kelas of new Set(siswa.map((x) => x.pindah).filter(Boolean))) for (const [id, v] of Object.entries(await ctx.db('nilai.sel', { periode: s.periode_id, kelas, mapel: s.mapel_id, ...s.tujuan }))) sel[id] ??= v;   // yang pindah: nilainya ikut siswanya
  const pakai = dinilai(coba), daftar = new Set(siswa.map((x) => x.id)), hitung = { nilai: 0, masuk: 0, biar: 0, belum: 0, beda: 0, tunggu: 0, luar: 0 }, butir = (s.isi.soal || []).map((q) => {   // hanya siswa yang ada di tabel, supaya jumlahnya cocok
    const c = Object.values(pakai).filter((x) => daftar.has(x.siswa_id) && q.id in (x.hasil?.rinci || {}));
    return { id: q.id, teks: q.teks, dijawab: c.length, benar: c.filter((x) => x.hasil.rinci[q.id]).length };
  });
  for (const x of siswa) { const n = (nasib[x.id] = nasibNilai(s, pakai[x.id], kirim[x.id], sel[x.id], !!x.pindah)); if (n) { hitung.nilai++; hitung[n]++; if (n === 'beda') hitung.belum++; } else if (pakai[x.id] && (s.isi.jenis !== 'ketik' || s.isi.ketik.dinilai)) hitung.tunggu++; }
  const { isi, ...sesi } = s;
  return { sesi: { ...sesi, judul: isi.judul, jenis: isi.jenis, durasi: isi.durasi, jumlah: isi.ambil || isi.soal?.length || 0, dinilai: isi.jenis !== 'ketik' || isi.ketik.dinilai, rubrik: isi.ketik?.rubrik, awas: coba.awas, tambahan: coba.tambahan, takmasuk: coba.takmasuk, status_nilai: hitung, mulai: coba.length, bolehBatal: !!ctx.admin || s.oleh === ctx.saya, ...(ctx.per && s.periode_id !== ctx.per.id ? { lampau: true, bolehNilai: !!ctx.admin } : {}) }, butir,
    siswa: siswa.map((x) => { const c = akhir[x.id], n = pakai[x.id], k = kirim[x.id]; return { id: x.id, nama: x.nama, pindah: x.pindah, keluar: x.keluar, lalu: nilaiLalu(coba, n),
      coba: c ? { id: c.id, ke: c.ke, mulai: c.mulai, sisaMs: c.kumpul ? 0 : Math.max(0, Date.parse(c.batas) - ctx.now()), kumpul: c.kumpul, cara: c.cara, bolehUlang: c.boleh_ulang,
        terjawab: Object.keys(c.jawaban || {}).length, ...ringkasAwas(ctx, c) } : null,
      hasil: n ? { id: n.id, nilai: n.nilai, benar: n.hasil?.benar, kpm: n.hasil?.kpm, akurasi: n.hasil?.akurasi, skor: n.hasil?.skor, penilaian: n.penilaian, ke: n.ke } : null,
      nasib: nasib[x.id], kirim: k ? { nilai: k.nilai, waktu: k.waktu, sama: nasib[x.id] === 'masuk' } : null, sekarang: sel[x.id] || '' }; }) };
}
async function kolomNilai(ctx, periode, kelas, mapel, { oleh, sesi, judul, namaMapel } = {}) {
  const k = await ctx.db('nilai.kolom', { periode, kelas, mapel });
  if (!k) return { ada: false, kolom: [], baru: [], saran: '', tolak: null };
  const x = await ctx.db('nilai.isi', { periode, kelas, mapel, oleh, sesi: sesi || null }), dipakai = Object.fromEntries(x.pakai.map((y) => [y.kat + '.' + y.kol, y.judul])), label = labelKolom(judul, namaMapel);
  const kolom = [];
  for (const g of k.kategori) for (let i = 0; i < g.kolom; i++) kolom.push({ kat: g.id, kol: i, nama: g.nama + ' ' + (i + 1) + (g.judul?.[i] ? ' (' + g.judul[i] + ')' : ''), tag: g.tag?.[i] || '', rubrik: k.rubrik.some((r) => r.kat === g.id && Number(r.kol) === i), nomor: g.nama + ' ' + (i + 1), judul: g.judul?.[i] || '', terisi: x.isi.includes(g.id + '.' + i), dipakai: dipakai[g.id + '.' + i] || '', cetak: g.sisipan?.[i] === true });
  const baru = k.kategori.filter(bisaTambah).map((g) => ({ kat: g.id, nomor: g.nama + ' ' + (g.kolom + 1), tag: g.tag?.[g.kolom - 1] || '' }));
  return { ada: kolom.length > 0, kolom, baru, saran: judul && !x.tolak ? saranKolom(judul, label, k.kategori, kolom) : '', label, tolak: x.tolak };
}
/** Nama mapel, juga yang di semester ini tidak punya kelas: dicari di semester kuisnya dulu. */
async function namaMapel(ctx, L, sesi, ids = sesi.map((s) => s.mapel_id)) {
  const n = Object.fromEntries(L.mapel.map((m) => [m.id, m.nama])); for (const per of new Set(sesi.filter((s) => !n[s.mapel_id]).map((s) => s.periode_id))) for (const m of await ctx.db('mapel', { periode: per })) n[m.id] ||= m.nama;
  return Object.fromEntries([...new Set(ids)].map((id) => [id, n[id] || id.charAt(0).toUpperCase() + id.slice(1)]));
}
/** Kuis di semester aktif yang nilainya belum masuk ke Input Nilai. Yang sudah dinyatakan "Tidak masuk ke data nilai" tidak ikut. */
async function ingatNilai(ctx, L, sesi, nama) {
  if (!L.per) return { daftar: [], st: {} }; const baca = (per = L.per.id) => ctx.db('nilai.status', { periode: per, tenggang: TENGGANG, now: iso(ctx.now()) }); let st = await baca(); sesi ||= (await ctx.db('sesi.daftar', {})).filter((s) => sesiBoleh(L, s) && s.periode_id === L.per.id);
  const rapi = async (d, x, per) => { const lewat = d.filter((s) => x[s.id]?.habis); if (!lewat.length) return x; for (const s of lewat) await rapikanWaktu(ctx, await ctx.db('sesi.ambil', { id: s.id })); return baca(per); }; st = await rapi(sesi, st);   // waktunya habis tanpa menekan Kumpulkan: jawabannya dikumpulkan sekarang, bukan menunggu guru membuka kuisnya
  const d = sesi.filter((s) => { const x = st[s.id]; return x && !x.takmasuk && (x.belum > 0 || x.tunggu > 0 || x.luar > 0 || (!s.tujuan && s.status !== 'tutup')); });
  if (L.admin) { const s2 = (await ctx.db('sesi.daftar', {})).filter((s) => lampau(L, s) && s.mulai > 0); for (const per of new Set(s2.map((s) => s.periode_id))) { const x = await rapi(s2.filter((s) => s.periode_id === per), await baca(per), per); Object.assign(st, x); d.push(...s2.filter((s) => s.periode_id === per && x[s.id] && !x[s.id].takmasuk && (x[s.id].belum > 0 || x[s.id].tunggu > 0 || x[s.id].luar > 0))); } }   // semester lama yang tertinggal: hanya Admin yang masih bisa memasukkannya
  nama ||= d.length ? await ctx.db('nama', { ids: [...new Set(d.map((s) => s.oleh))] }) : {};
  const nm = await namaMapel(ctx, L, d);
  return { st, daftar: d.map((s) => ({ id: s.id, judul: s.judul, kelas: s.kelas, mapel: nm[s.mapel_id], status: s.status, tujuan: !!s.tujuan, luar: st[s.id].luar, belum: st[s.id].belum, beda: st[s.id].beda, tunggu: st[s.id].tunggu, nilai: st[s.id].nilai, saya: s.oleh === L.g.id, guru: nama[s.oleh] || null, ...(lampau(L, s) ? { semester: s.periode_id } : {}) })) };
}
const GURU = {
  async 'g.awal'(ctx, d, L) {
    const semua = (await ctx.db('tes.daftar')).filter((t) => terlihat(L, t)), sesi0 = await ctx.db('sesi.daftar', {}), sesi = sesi0.filter((s) => sesiBoleh(L, s) && !lampau(L, s)), lama = await saringBoleh(ctx, L, sesi0.filter((s) => lampau(L, s)));
    const batal = (await ctx.db('sesi.daftar', { batal: true })).filter((s) => sesiBoleh(L, s) && !lampau(L, s) && penyiap(L, s)), nama = await ctx.db('nama', { ids: [...new Set([...[...semua, ...sesi, ...lama].map((x) => x.oleh), ...batal.map((x) => x.dibatalkan_oleh)])] }), urut = Object.fromEntries(L.mapel.map((m, i) => [m.id, i])), saya = (t) => t.oleh === L.g.id && !t.sekolah, ingat = await ingatNilai(ctx, L, sesi, nama);
    // buatan sendiri paling atas (terbaru dulu), lalu per mapel dan nomor paket: Paket 2 sebelum Paket 10
    semua.sort((a, b) => saya(b) - saya(a) || (saya(a) ? 0 : (urut[a.mapel_id] ?? 99) - (urut[b.mapel_id] ?? 99) || a.judul.localeCompare(b.judul, 'id', { numeric: true })));
    return { aturan: ATURAN, saya: { nama: L.g.nama, peran: L.g.peran }, periode: L.per, mapel: L.mapel.map((m) => ({ ...m, awas: awasBawaan(m) })), tes: semua.map(({ oleh, ...t }) => ({ ...t, sumber: tanpaWaktu(t.sumber), milik: L.admin || oleh === L.g.id, saya: saya({ ...t, oleh }), pembuat: t.sekolah ? null : nama[oleh] || null })),
      sesi: sesi.map((s) => ({ ...s, penjalan: nama[s.oleh] || null, takmasuk: !!ingat.st[s.id]?.takmasuk, bolehBatal: penyiap(L, s) })),
      batal: batal.map((s) => ({ id: s.id, judul: s.judul, mapel_id: s.mapel_id, kelas: s.kelas, dibatalkan: s.dibatalkan, pembatal: s.dibatalkan_oleh === L.g.id ? null : nama[s.dibatalkan_oleh] || null })), namaMapel: await namaMapel(ctx, L, sesi0.filter((s) => lampau(L, s)), semua.map((t) => t.mapel_id)), ...(L.tanpa ? { tanpaTugas: true } : {}), semesterLama: [...new Set(lama.map((s) => s.periode_id))], ingat: ingat.daftar };
  },
  /** Kuis di semester yang sudah lewat, hanya untuk dilihat di Hasil Kuis. */
  async 'g.semester'(ctx, d, L) {
    // Yang dibatalkan ikut untuk Admin: "Hapus semester" di website menghitung kuis dari sini
    const per = String(d.periode || ''), sesi = await saringBoleh(ctx, L, [...(await ctx.db('sesi.daftar', {})), ...(L.admin ? await ctx.db('sesi.daftar', { batal: true }) : [])].filter((s) => lampau(L, s) && s.periode_id === per)); if (!sesi.length) return { sesi: [], mapel: [] };
    const st = await ctx.db('nilai.status', { periode: per, tenggang: TENGGANG, now: iso(ctx.now()) }), nama = await ctx.db('nama', { ids: [...new Set(sesi.map((s) => s.oleh))] }), mapel = await ctx.db('mapel', { periode: per });
    return { sesi: sesi.map((s) => ({ ...s, penjalan: nama[s.oleh] || null, takmasuk: !!st[s.id]?.takmasuk, belum: st[s.id]?.takmasuk ? 0 : (st[s.id]?.belum || 0) + (st[s.id]?.luar || 0) })), mapel: [...new Set(sesi.map((s) => s.mapel_id))].map((id) => ({ id, nama: mapel.find((m) => m.id === id)?.nama || id })) };
  },
  /** Sebelum Admin mengganti semester: nilai yang belum masuk dan kuis yang masih berjalan. Sesudah diganti, guru tidak bisa memasukkannya lagi. */
  async 'g.semester.cek'(ctx, d, L) {
    if (!L.admin) throw new Galat('Hanya untuk Admin Website.', 'IZIN'); const kini = (await ctx.db('sesi.daftar', {})).filter((s) => !lampau(L, s) && s.status !== 'tutup'), nama = kini.length ? await ctx.db('nama', { ids: [...new Set(kini.map((s) => s.oleh))] }) : {}, nm = await namaMapel(ctx, L, kini), ringkas = (st) => kini.filter((s) => s.status === st).map((s) => ({ id: s.id, judul: s.judul, kelas: s.kelas, mapel: nm[s.mapel_id], guru: nama[s.oleh] || null }));
    return { belum: (await ingatNilai(ctx, L)).daftar.filter((x) => !x.semester && (x.belum || x.tunggu || x.luar)), jalan: ringkas('buka'), siap: ringkas('siap') };
  },
  async 'g.tes.ambil'(ctx, d, L) { const { oleh, ...t } = await milik(ctx, L, 'tes.ambil', d.id); return { ...t, isi: materiAsli(t.isi, t.judul), milik: L.admin || oleh === L.g.id }; },
  /** Naskah untuk lembar cetak: dari tes (Buat Soal) atau dari kuis yang pernah dijalankan (Hasil Kuis, soal persis seperti waktu itu).
   *  jalan = kelas yang memakai tes ini dan kuisnya sedang berjalan atau sudah disiapkan, supaya guru diingatkan sebelum mencetak kuncinya. */
  async 'g.soal.cetak'(ctx, d, L) {
    const s = d.sesi ? await milik(ctx, L, 'sesi.ambil', d.sesi) : null, t = s || (await milik(ctx, L, 'tes.ambil', d.tes)), i = s ? s.isi : t.isi, id = s ? s.tes_id : t.id;
    if (!i.soal?.length) throw new Galat('Tes ini tidak punya soal untuk dicetak.');
    const jalan = (await ctx.db('sesi.daftar', {})).filter((x) => x.tes_id === id && x.status !== 'tutup' && (!L.per || x.periode_id === L.per.id)).map((x) => ({ kelas: x.kelas, status: x.status })), g = [...new Set(i.soal.flatMap(gambarSoal))];
    return { judul: s ? i.judul : t.judul, mapel_id: t.mapel_id, kelas: s ? [s.kelas] : i.kelas || [], durasi: i.durasi, ambil: i.ambil || 0, petunjuk: i.petunjuk || '', sumber: i.sumber || '', soal: i.soal, jalan, gambar: g.length ? await ctx.gambar.tautan(g) : {} };
  },
  async 'g.tes.simpan'(ctx, d, L) {
    cekMapel(L, d.mapel_id); const t = normTes(d);
    const lama = d.id ? await tesSendiri(ctx, L, d.id) : null; t.isi = materiAsli(t.isi, t.judul, lama?.judul); if (lama?.isi.kelas) t.isi.kelas = lama.isi.kelas; else if (Array.isArray(d.isi?.kelas) && d.isi.kelas.length) t.isi.kelas = L.mapel.find((m) => m.id === d.mapel_id).kelas.filter((k) => d.isi.kelas.includes(k));
    if (lama) { for (const k of ['sekolah', 'salinan']) if (lama.isi[k]) t.isi[k] = lama.isi[k]; }
    else if (d.salinan) { const a = await milik(ctx, L, 'tes.ambil', d.salinan), sekolah = !!(await ctx.db('tes.daftar')).find((x) => x.id === a.id)?.sekolah; t.isi.salinan = { id: a.id, sekolah, ...(!sekolah && a.oleh === L.g.id ? { sendiri: true } : {}) }; }   // asal salinan dicatat supaya tidak tertukar dengan aslinya
    if (t.isi.soal?.length) {   // soal dari bank atau salinan yang isinya sudah berubah menjadi soal baru; soal aslinya tidak ikut berubah
      const inti = (s) => { const { kelas, topik, poin, materi, ...x } = s; return JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v)); };
      const bank = Object.fromEntries((await ctx.db('bank.ambil', { ids: t.isi.soal.map((s) => s.id) })).map((b) => [b.id, b])), punya = new Set((lama?.isi.soal || []).map((s) => s.id));
      for (const s of t.isi.soal) { const b = bank[s.id]; if (b && (!(L.admin || b.oleh === L.g.id) || !punya.has(s.id)) && inti(b.soal) !== inti(s)) s.id = idBaru('q'); }
      t.bankLain = new Set(Object.values(bank).filter((b) => !L.admin && b.oleh !== L.g.id).map((b) => b.id));
    }
    const lewati = t.bankLain || new Set(); delete t.bankLain;
    const id = d.id || idBaru('t'), r = await ctx.db('tes.simpan', { id, ...t, mapel_id: d.mapel_id, oleh: L.g.id, versi: d.id ? Number(d.versi) : null, now: iso(ctx.now()) });
    if (!r) throw new Galat('Tes ini baru saja diubah dari tempat lain. Buka lagi supaya perubahan itu tidak hilang.', 'BENTROK');
    if (t.isi.soal?.length) await ctx.db('bank.simpan', { oleh: L.g.id, now: iso(ctx.now()), rows: t.isi.soal.filter((s) => !lewati.has(s.id)).map((s) => ({ id: s.id, mapel_id: d.mapel_id, topik: s.topik || judul80(t.judul), soal: { ...s, materi: 1, ...(t.isi.kelas ? { kelas: t.isi.kelas } : {}) } })) });
    return { id, versi: r.versi, isi: t.isi };
  },
  async 'g.tes.hapus'(ctx, d, L) { await tesSendiri(ctx, L, d.id); return ctx.db('tes.arsip', { id: d.id, now: iso(ctx.now()) }); },
  async 'g.bank'(ctx, d, L) { const b = await ctx.db('bank.daftar', d.mapel ? { mapel: String(d.mapel) } : {}), j = new Set((await ctx.db('tes.daftar')).map((t) => judul80(t.judul)));
    return b.filter((x) => terlihat(L, { mapel_id: x.mapel_id, kelas: x.soal.kelas })).map((x) => { const { materi, ...s } = x.soal; return { id: x.id, mapel_id: x.mapel_id, topik: x.topik, soal: { ...s, topik: !materi && j.has(judul80(s.topik)) ? '' : s.topik || '' } }; }); },
  async 'g.sesi.buat'(ctx, d, L) {
    if (!L.per) throw new Galat('Belum ada semester aktif di website.');
    const t = await milik(ctx, L, 'tes.ambil', d.tes); cekMapel(L, t.mapel_id, d.kelas);
    if (t.jenis === 'soal' && !t.isi.soal.length) throw new Galat('Tes ini belum punya soal.');
    if (t.isi.kelas?.length && !t.isi.kelas.includes(d.kelas)) throw new Galat('Tes ini khusus untuk kelas lain.');
    if (d.pembanding) await milik(ctx, L, 'sesi.ambil', d.pembanding); const tuju = kunciTujuan(d.tujuan);
    // waktu khusus kuis ini; tesnya sendiri tidak berubah
    const durasi = t.jenis === 'soal' && d.durasi !== undefined && d.durasi !== null ? Number(d.durasi) : t.isi.durasi; if (t.jenis === 'soal' && !(durasi >= 1 && durasi <= 240)) throw new Galat('Waktu pengerjaan harus 1 sampai 240 menit.');
    const id = idBaru('k');
    for (let i = 0; i < 6; i++) {
      const kode = pilihAcak(KODE, 6);
      if (await ctx.db('sesi.buat', { id, tes_id: t.id, kode, periode_id: L.per.id, kelas: d.kelas, mapel_id: t.mapel_id, isi: { ...t.isi, durasi: t.jenis === 'soal' ? Math.round(durasi) : durasi, awas: t.jenis !== 'ketik' && bacaAwas(d.awas, awasBawaan(L.mapel.find((m) => m.id === t.mapel_id) || { id: t.mapel_id })) }, pakai_pin: d.pin === true, tujuan: null, otomatis: false,
        pembanding: d.pembanding || null, oleh: L.g.id, now: iso(ctx.now()) })) {
        // kuisnya tetap jadi walaupun kolom nilainya gagal disiapkan: guru diberi tahu, dan pengingatnya tampil sampai diselesaikan
        let pesan = null; if (tuju) try { const s = await ctx.db('sesi.ambil', { id }); await ctx.db('sesi.ubah', { id, tujuan: await siapkanKolom(ctx, L, s, tuju), otomatis: !!d.otomatis, now: iso(ctx.now()) }); } catch (e) { pesan = e instanceof Galat ? e.message : 'Tempat nilainya belum berhasil disiapkan.'; if (!(e instanceof Galat)) console.error('siapkan kolom', e?.message); }
        else if (d.takmasuk === true) await kejadian(ctx, { id }, null, 'atur', { takmasuk: true });
        if (d.buka) await ctx.db('sesi.ubah', { id, status: 'buka', now: iso(ctx.now()) }); return { id, kode, ...(pesan ? { pesan } : {}) };
      }
    }
    throw new Galat('Belum berhasil membuat kode. Coba lagi.');
  },
  async 'g.sesi.ubah'(ctx, d, L) {
    const isian = Object.keys(d).filter((k) => k !== 'id'), hanya = (...k) => isian.every((x) => k.includes(x));   // di semester lama: menutup kuis yang tertinggal boleh, mengatur nilainya hanya Admin
    const s = await milik(ctx, L, 'sesi.ambil', d.id, d.status === 'tutup' && hanya('status') ? '' : hanya('tujuan', 'takmasuk', 'otomatis') ? 'nilai' : true), oleh = lampau(L, s) ? L.g.id : s.oleh, u = { id: s.id, now: iso(ctx.now()) };
    if (d.status === 'tutup' && s.status === 'tutup' && hanya('status')) return hasilSesi(ctx, s);   // sudah ditutup: waktu tutupnya tidak berubah
    if (['buka', 'tutup'].includes(d.status)) u.status = d.status;
    if ('pin' in d) u.pakai_pin = !!d.pin;
    if ('tujuan' in d) { u.tujuan = await siapkanKolom(ctx, L, s, kunciTujuan(d.tujuan)); if (!u.tujuan) u.otomatis = false; }
    if ('tujuan' in d) { const tak = !u.tujuan && d.takmasuk === true; if (tak || (await rapikanWaktu(ctx, s)).takmasuk) await kejadian(ctx, s, null, 'atur', { takmasuk: tak }); }
    if ('otomatis' in d) u.otomatis = !!d.otomatis && !!(u.tujuan ?? s.tujuan);
    if ('awas' in d) {   // diganti saat kuis berjalan: yang sedang terkunci langsung terbuka, dan hitungan peringatan mulai dari nol
      const awas = bacaAwas(d.awas); if (awas === undefined) throw new Galat('Pengawasan tidak dikenal.');
      const semua = await rapikanWaktu(ctx, s); if (awas !== semua.awas) { await kejadian(ctx, s, null, 'atur', { awas }); for (const c of semua) if (!c.kumpul) { if (c.keadaan.hitung || c.keadaan.kunci) await kejadian(ctx, s, c, 'buka'); if (awas === false && c.keadaan.pergi) await kejadian(ctx, s, c, 'kembali', { n: c.keadaan.pergi.isi.n ?? 0 }); } }   // tanpa pengawasan: yang sedang keluar tidak ditunggu lagi
    }
    const baru = await ctx.db('sesi.ubah', u);
    if (!baru) { if (u.tujuan) await siapkanKolom(ctx, L, { ...s, tujuan: u.tujuan }, null); throw new Galat(BATAL_GURU, 'BATAL'); }   // dibatalkan dari perangkat lain pada saat yang sama
    if (u.status === 'tutup') for (const c of await ctx.db('coba.daftar', { sesi: s.id })) if (!c.kumpul) await kumpulkan(ctx, baru, c, c.jawaban, habis(ctx, c) ? 'waktu' : 'guru');
    if (u.status === 'tutup' && baru.tujuan) try { await siapkanKolom(ctx, L, baru, baru.tujuan); } catch (e) { if (!(e instanceof Galat)) console.error('judul kolom', e?.message); }   // judul di atas kolom ditulis lagi kalau hilang
    if (u.status === 'tutup' && baru.otomatis) { const ada = new Set((await ctx.db('kirim.daftar', { sesi: s.id })).map((k) => k.siswa_id)); for (const c of Object.values(dinilai(await rapikanWaktu(ctx, baru)))) if (!ada.has(c.siswa_id)) await kirimOtomatis(ctx, baru, c, oleh); }   // yang dulu gagal karena internet putus dicoba lagi
    return hasilSesi(ctx, baru);
  },
  /** Membatalkan kuis yang belum diikuti siswa. Kuisnya hanya disembunyikan dan bisa dikembalikan; soalnya tetap di Buat Soal. Judul di atas kolom Input Nilai dihapus hanya kalau kolomnya masih kosong. */
  async 'g.sesi.batal'(ctx, d, L) {
    const s = await milik(ctx, L, 'sesi.ambil', d.id, 'batal'); jagaSemester(L, s, true); if (!penyiap(L, s)) throw new Galat('Hanya guru yang menyiapkan kuis ini atau Admin Website yang bisa membatalkannya.', 'IZIN');
    const h = await ctx.db('sesi.batal', { id: s.id, oleh: L.g.id, now: iso(ctx.now()) }); if (h?.hasil === 'mulai') throw new Galat('Sudah ada siswa yang mulai mengerjakan, jadi kuis ini tidak bisa dibatalkan. Kalau tidak dilanjutkan, tekan Tutup kuis.', 'MULAI');
    if (h?.tujuan) try { await siapkanKolom(ctx, L, { ...s, tujuan: h.tujuan }, null); } catch (e) { console.error('lepas kolom', e?.message); }
    return { id: s.id };
  },
  async 'g.sesi.kembali'(ctx, d, L) {
    const s = await milik(ctx, L, 'sesi.ambil', d.id, 'batal'); jagaSemester(L, s, true); if (!penyiap(L, s)) throw new Galat('Hanya guru yang menyiapkan kuis ini atau Admin Website yang bisa mengembalikannya.', 'IZIN');
    return { id: s.id, sudah: !(await ctx.db('sesi.kembali', { id: s.id })) };
  },
  async 'g.hasil'(ctx, d, L) { return hasilSesi(ctx, await milik(ctx, L, 'sesi.ambil', d.id)); },
  async 'g.hasil.siswa'(ctx, d, L) {
    const { c, sesi } = await cobaMilik(ctx, L, d.id);
    if (sesi.isi.jenis === 'ketik') return { ketikan: c.jawaban.ketikan || '', teks: sesi.isi.ketik.teks, hasil: c.hasil };
    const d2 = soalSiswa(sesi.isi, c.susunan), g = [...new Set(d2.flatMap(gambarSoal))];
    return { soal: d2.map((s) => ({ ...tinjauSoal(s, undefined, c.jawaban[s.id]), benar: c.hasil?.rinci?.[s.id] ?? null, bagian: c.hasil?.bagian?.[s.id] })), gambar: g.length ? await ctx.gambar.tautan(g) : {} };
  },
  /** Bahan halaman Analisis: semua soal (dengan kunci) dan jawaban tiap siswa yang nilainya dihitung. Hak lihatnya sama dengan g.hasil. hasil: b benar, p benar sebagian, s belum benar, k tidak dijawab. */
  async 'g.hasil.analisis'(ctx, d, L) {
    const s = await milik(ctx, L, 'sesi.ambil', d.id), i = materiAsli(s.isi, s.isi.judul); if (i.jenis === 'ketik') throw new Galat('Tes mengetik tidak punya analisis per soal. Kecepatan dan akurasinya ada di hasil kuis.');
    const coba = await rapikanWaktu(ctx, s), akhir = terakhir(sah(coba)), pakai = dinilai(coba), g = [...new Set(i.soal.flatMap(gambarSoal))];
    return { judul: i.judul, kelas: s.kelas, mapel_id: s.mapel_id, status: s.status, ...(lampau(L, s) ? { lampau: true } : {}), tanggal: s.dibuka || s.dibuat, kode: s.kode, tampil: i.tampil, tujuan: !!s.tujuan, acak: !!(i.acakSoal || i.ambil), acakOpsi: !!i.acakOpsi, soal: i.soal.map((q) => ({ ...tinjauSoal(q), topik: q.topik || '' })), gambar: g.length ? await ctx.gambar.tautan(g) : {},
      siswa: (await siswaHasil(ctx, s)).map((x) => { const c = pakai[x.id]; if (!c) return { id: x.id, nama: x.nama, mengerjakan: !!akhir[x.id] && !akhir[x.id].kumpul };
        const rinci = c.hasil?.rinci || {}, hasil = {}, jawab = {}; for (const q of i.soal) if (q.id in rinci) { const j = c.jawaban?.[q.id]; hasil[q.id] = rinci[q.id] ? 'b' : j === undefined ? 'k' : c.hasil.bagian?.[q.id] ? 'p' : 's'; if (j !== undefined) jawab[q.id] = j; }
        const b = akhir[x.id]; return { id: x.id, nama: x.nama, ...(x.pindah || x.keluar ? { takada: true } : {}), lalu: nilaiLalu(coba, c), mengulang: !b.kumpul, bolehUlang: !!b.kumpul && !!b.boleh_ulang, nilai: c.nilai === null || c.nilai === undefined ? null : Number(c.nilai), hasil, jawab, bagian: c.hasil.bagian, urutan: c.susunan.soal }; }) };
  },
  /** Tambah waktu untuk semua siswa yang masih mengerjakan dan yang baru masuk sesudahnya. Yang sudah terkumpul tidak dibuka lagi. */
  async 'g.sesi.waktu'(ctx, d, L) {
    const s = await milik(ctx, L, 'sesi.ambil', d.id, true), menit = menitTambah(d.menit);
    if (s.status !== 'buka') throw new Galat('Buka kuisnya dulu, baru tambah waktu.'); if (s.isi.jenis === 'ketik') throw new Galat('Waktu tes mengetik tidak bisa ditambah saat berjalan.');
    const semua = await rapikanWaktu(ctx, s); if (tambahanMenit(await ctx.db('kejadian.daftar', { sesi: s.id })) + menit > 240) throw new Galat('Tambahan waktu untuk satu kuis paling banyak 240 menit.');
    if (await sekali(ctx, s.id, d.ref)) { await kejadian(ctx, s, null, 'atur', { menit }); for (const c of semua) if (!c.kumpul) await ctx.db('coba.waktu', { id: c.id, menit, now: iso(ctx.now()) }); }
    return hasilSesi(ctx, s);
  },
  async 'g.coba.waktu'(ctx, d, L) {
    const { c, sesi } = await cobaMilik(ctx, L, d.id, true), menit = menitTambah(d.menit);
    if (sesi.status !== 'buka') throw new Galat('Buka kuisnya dulu, baru tambah waktu.');
    if (sesi.isi.jenis === 'ketik') throw new Galat('Untuk tes mengetik, pakai "Izinkan ulang".');
    if (c.kumpul && c.cara === 'siswa') throw new Galat('Siswa ini sudah mengumpulkan sendiri. Pakai "Izinkan ulang".');
    if (!(await sekali(ctx, c.id, d.ref))) return hasilSesi(ctx, sesi);
    // ditinggalkan persis saat waktunya habis: selama kuisnya belum dibuka lagi, di luar halaman bukan pelanggaran
    if (c.kumpul) { const k = keadaan((await kejadianCoba(ctx, c)).kj); if (k.pergi) await kejadian(ctx, sesi, c, 'kembali', { n: k.pergi.isi.n ?? 0, detik: 0 }); }
    if (!(await ctx.db('coba.waktu', { id: c.id, menit, now: iso(ctx.now()) }))) throw new Galat('Siswa ini sudah mengumpulkan sendiri. Pakai "Izinkan ulang".');
    return hasilSesi(ctx, sesi);
  },
  async 'g.coba.ulang'(ctx, d, L) { const { c, sesi } = await cobaMilik(ctx, L, d.id, true); if (!(await ctx.db('coba.ulang', { id: c.id }))) throw new Galat('Siswa ini masih mengerjakan.'); return hasilSesi(ctx, sesi); },
  /** Mengizinkan beberapa siswa mengulang. Hanya siswa yang dipilih guru; tidak ada yang dibuka sendiri. buka = kuis yang sudah ditutup dibuka lagi. */
  async 'g.sesi.ulang'(ctx, d, L) {
    const s = await milik(ctx, L, 'sesi.ambil', d.id, true); if (s.isi.jenis === 'ketik') throw new Galat('Untuk tes mengetik, izinkan mengulang lewat nama siswanya.');
    const pilih = new Set((Array.isArray(d.siswa) ? d.siswa : []).map(String)); if (!pilih.size) throw new Galat('Pilih dulu siswanya.');
    const akhir = terakhir(sah(await rapikanWaktu(ctx, s))), boleh = []; for (const x of await namaKelas(ctx, s)) { const c = akhir[x.id]; if (pilih.has(x.id) && c?.kumpul && !c.boleh_ulang && (await ctx.db('coba.ulang', { id: c.id }))) boleh.push(x.nama); }
    if (d.buka && s.status === 'tutup' && boleh.length) await ctx.db('sesi.ubah', { id: s.id, now: iso(ctx.now()), status: 'buka' });
    return { boleh, dibuka: !!d.buka && s.status === 'tutup' && !!boleh.length };
  },
  /** Membuka kuis yang terkunci setelah peringatan terakhir. Hitungan mulai lagi dari nol. */
  async 'g.coba.buka'(ctx, d, L) { const { c, sesi } = await cobaMilik(ctx, L, d.id, true); await kejadian(ctx, sesi, c, 'buka'); return hasilSesi(ctx, sesi); },
  /** Melepas nama dari perangkatnya. cara 'lanjut' = ganti HP, jawaban diteruskan; 'ulang' = salah pilih nama, mulai dari awal. */
  async 'g.coba.lepas'(ctx, d, L) {
    const { c, sesi } = await cobaMilik(ctx, L, d.id, true); if (c.kumpul) throw new Galat('Siswa ini sudah mengumpulkan. Pakai "Izinkan ulang".');
    if (d.cara === 'ulang') { await ctx.db('coba.kumpul', { id: c.id, cara: 'guru', jawaban: c.jawaban, ...(await hitung(ctx, sesi, c, c.jawaban)), now: iso(ctx.now()) }); await ctx.db('coba.ulang', { id: c.id }); await kejadian(ctx, sesi, c, 'batal'); }
    else await kejadian(ctx, sesi, c, 'lepas');
    return hasilSesi(ctx, sesi);
  },
  // ---------- gambar soal ----------
  async 'g.gambar.simpan'(ctx, d) {
    const m = /^data:image\/(webp|png|jpeg);base64,([A-Za-z0-9+/=]+)$/.exec(String(d.data || '')); if (!m) throw new Galat('Gambar harus berupa JPG, PNG, atau WebP.');
    const awal = m[2].slice(0, 24), sah = { png: /^iVBORw0KGgo/, jpeg: /^\/9j\//, webp: /^UklGR.{6}XRUJQ/ }[m[1]].test(awal); if (!sah) throw new Galat('Isi file ini bukan gambar yang dikenal.');
    if (m[2].length > 1_100_000) throw new Galat('Gambarnya masih terlalu besar. Potong atau kecilkan dulu.');
    const nama = 'g' + pilihAcak('abcdefghijkmnpqrstuvwxyz23456789', 18) + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]); await ctx.gambar.simpan(nama, m[2], 'image/' + m[1]);
    return { nama, url: (await ctx.gambar.tautan([nama]))[nama] };
  },
  async 'g.gambar.tautan'(ctx, d) { const n = (Array.isArray(d.nama) ? d.nama : []).filter((x) => RE_GAMBAR.test(x)).slice(0, 400); return n.length ? ctx.gambar.tautan(n) : {}; },
  async 'g.ketik.nilai'(ctx, d, L) {
    const { c, sesi } = await cobaMilik(ctx, L, d.id, 'nilai'); if (sesi.isi.jenis !== 'ketik' || !sesi.isi.ketik.dinilai || !c.kumpul) throw new Galat('Tes ini tidak dinilai dengan rubrik mengetik.');
    const p = { ...c.penilaian };
    if ('teknik' in d) { const t = Number(d.teknik); if (d.teknik && ![1, 2, 3, 4].includes(t)) throw new Galat('Skor teknik 1 sampai 4.'); if (d.teknik) p.teknik = t; else delete p.teknik; }
    if ('awal' in d) { const a = Number(d.awal); if (d.awal === '' || d.awal === null) delete p.awal; else if (!(a >= 0 && a <= 200)) throw new Galat('Kecepatan pre-test 0 sampai 200.'); else p.awal = Math.round(a); }
    const n = nilaiKetik(c.hasil, sesi.isi.ketik.rubrik, p);
    const baru = await ctx.db('coba.nilai', { id: c.id, penilaian: p, hasil: { ...c.hasil, skor: n.skor }, nilai: n.nilai });
    await kirimOtomatis(ctx, sesi, baru, lampau(L, sesi) ? L.g.id : sesi.oleh); return hasilSesi(ctx, sesi);
  },
  async 'g.pin'(ctx, d, L) {
    if (!L.per || !L.mapel.some((m) => m.kelas.includes(d.kelas))) throw new Galat('Kelas ini belum dibuka untuk kuis.', 'IZIN');
    const siswa = await ctx.db('siswa', { periode: L.per.id, kelas: d.kelas }), ada = {};
    for (const p of await ctx.db('pin.daftar', { kunci: siswa.map((s) => s.kunci) })) ada[p.kunci] = p;
    const baru = {};
    if (d.buat) {
      const siapa = siswa.filter((s) => (d.buat === 'kosong' ? !ada[s.kunci] : d.buat === 'awal' ? ada[s.kunci]?.awal === true : Array.isArray(d.buat) && d.buat.includes(s.id))), rows = [], pakai = new Set();
      for (const s of siapa) { let pin; do pin = pilihAcak('0123456789', 4); while (pakai.has(pin) || pinLemah(pin)); pakai.add(pin); const garam = idBaru(''); rows.push({ kunci: s.kunci, garam, sandi: await sandiPin(pin, garam) }); baru[s.id] = pin; }
      // 'awal': hanya PIN yang saat disimpan masih belum diganti siswa
      const kini = iso(ctx.now()), jadi = rows.length ? await ctx.db('pin.simpan', { rows, now: kini, ...(d.buat === 'awal' ? { hanya_awal: true } : {}) }) : [];
      for (const s of siapa) if (jadi.includes(s.kunci)) ada[s.kunci] = { awal: true, diubah: kini }; else { delete baru[s.id]; ada[s.kunci] = { awal: false }; }
    }
    return siswa.map((s) => ({ id: s.id, nama: s.nama, punya: !!ada[s.kunci], awal: !!ada[s.kunci] && ada[s.kunci].awal !== false, diubah: ada[s.kunci] ? Date.parse(ada[s.kunci].diubah) || 0 : 0, ditahan: !!ada[s.kunci]?.kunci_sampai && Date.parse(ada[s.kunci].kunci_sampai) > ctx.now(), ...(baru[s.id] ? { pin: baru[s.id] } : {}) }));
  },
  async 'g.kolom'(ctx, d, L) {
    const s = d.sesi ? await milik(ctx, L, 'sesi.ambil', d.sesi) : null, t = !s && d.tes ? await milik(ctx, L, 'tes.ambil', d.tes) : null, i = (s || t)?.isi, m = s ? { id: s.mapel_id, nama: L.mapel.find((x) => x.id === s.mapel_id)?.nama } : cekMapel(L, d.mapel, d.kelas), per = s ? s.periode_id : L.per?.id;
    return per ? kolomNilai(ctx, per, s ? s.kelas : d.kelas, m.id, { oleh: L.g.id, sesi: s?.id, judul: s ? s.isi.judul : t?.judul || d.judul, namaMapel: m.nama }).then((h) => ({ ...h, ...(s && lampau(L, s) && !L.admin ? { tolak: LAMPAU_NILAI, saran: '' } : {}), dinilai: i ? i.jenis !== 'ketik' && !i.ketik || !!i.ketik?.dinilai : true })) : { ada: false, kolom: [], baru: [], saran: '', tolak: null };
  },
  /** Kuis yang nilainya belum masuk ke Input Nilai, untuk Beranda dan angka di menu. Admin melihat semua, dengan nama gurunya. */
  async 'g.ingat'(ctx, d, L) { return (await ingatNilai(ctx, L)).daftar; },
  /** Siswa yang pindah kelas sesudah mengerjakan: nilainya tidak bisa masuk sendiri. Guru menyatakan sudah mengurusnya, dan pengingatnya berhenti untuk nilai itu saja. */
  async 'g.nilai.luar'(ctx, d, L) {
    const s = await milik(ctx, L, 'sesi.ambil', d.id, 'nilai'), pilih = new Set((Array.isArray(d.siswa) ? d.siswa : []).map(String)), pakai = dinilai(await rapikanWaktu(ctx, s));
    for (const x of (await hasilSesi(ctx, s)).siswa) if (x.nasib === 'luar' && pilih.has(x.id)) await kejadian(ctx, s, pakai[x.id], 'atur', { luar: Number(pakai[x.id].nilai) });
    return hasilSesi(ctx, s);
  },
  async 'g.kirim'(ctx, d, L) {
    const s = await milik(ctx, L, 'sesi.ambil', d.id, 'nilai'); if (!s.tujuan) throw new Galat('Pilih dulu kolom nilai tujuannya.');
    const nama = {}, pakai = dinilai(await rapikanWaktu(ctx, s)), timpa = Array.isArray(d.timpa) ? d.timpa : [], biar = Array.isArray(d.biar) ? d.biar : [], h = [];
    for (const x of await siswaHasil(ctx, s)) if (!x.pindah) nama[x.id] = x.nama;
    for (const c of Object.values(pakai)) {
      if (!nama[c.siswa_id]) continue;
      if (c.nilai === null) { h.push({ siswa: c.siswa_id, nama: nama[c.siswa_id], hasil: 'belum' }); continue; }
      if (biar.includes(c.siswa_id)) { await kejadian(ctx, s, c, 'atur', { biar: Number(c.nilai), ke: s.tujuan.kat + '.' + s.tujuan.kol }); continue; }   // guru memilih mempertahankan nilai yang sudah ada
      let r; try { r = await kirimSatu(ctx, s, c, L.g.id, timpa.includes(c.siswa_id)); } catch (e) { console.error('kirim nilai', e?.message); r = { hasil: 'gagal' }; }   // satu yang gagal tidak menghentikan yang lain, dan tetap dihitung belum masuk
      h.push({ siswa: c.siswa_id, nama: nama[c.siswa_id], nilai: String(Number(c.nilai)), ...r });
    }
    const n = h.filter((x) => x.hasil === 'terkirim').length;
    if (n) await ctx.db('log', { pengguna: L.g.username, aksi: 'KUIS_KIRIM_NILAI', detail: s.isi.judul + ' ' + s.kelas + ': ' + n + ' nilai', now: iso(ctx.now()) });
    return { kirim: h, ...(await hasilSesi(ctx, s)) };
  },
  async 'g.rekap'(ctx, d, L) {
    if (!L.per) return { sesi: [], siswa: [] }; const per = d.periode ? String(d.periode) : L.per.id; if (per === L.per.id) cekMapel(L, d.mapel, d.kelas);
    const sesi = (await saringBoleh(ctx, L, (await ctx.db('sesi.daftar', {})).filter((s) => s.mapel_id === d.mapel && s.kelas === d.kelas && s.periode_id === per && s.dibuka))).reverse(), nilai = {}; if (per !== L.per.id && !sesi.length) return { sesi: [], siswa: [] };
    for (const s of sesi) { nilai[s.id] = {}; for (const [id, c] of Object.entries(dinilai(await rapikanWaktu(ctx, await ctx.db('sesi.ambil', { id: s.id }))))) nilai[s.id][id] = c.nilai ?? (s.jenis === 'ketik' ? c.hasil.kpm + ' kpm' : null); }
    const siswa = await namaKelas(ctx, { periode_id: per, kelas: d.kelas }), ada = new Set(siswa.map((x) => x.id)); for (const s of sesi) if (Object.keys(nilai[s.id]).some((id) => !ada.has(id))) for (const x of await siswaHasil(ctx, { id: s.id, periode_id: per, kelas: d.kelas })) if (!ada.has(x.id)) { ada.add(x.id); siswa.push(x); }   // yang pindah atau keluar sesudah mengerjakan
    siswa.sort((a, b) => a.nama.localeCompare(b.nama, 'id') || (a.id < b.id ? -1 : 1));
    return { sesi: sesi.map((s) => ({ id: s.id, judul: s.judul, jenis: s.jenis })), siswa: siswa.map((x) => ({ id: x.id, nama: x.nama, pindah: x.pindah, keluar: x.keluar, nilai: sesi.map((s) => nilai[s.id][x.id] ?? null) })) };
  },
};

/** Memasukkan tes siap pakai (soal TKA) dari alur GitHub sekolah. Yang sudah ada tidak diubah, kecuali diminta memperbarui versi yang belum pernah disunting. */
export async function imporTes(ctx, d) {
  const oleh = await ctx.db('pemilik'), h = { baru: 0, ada: 0, diperbarui: 0, soal: 0, gambarHilang: [] };
  for (const x of d.tes || []) {
    if (!/^[a-z0-9]{6,40}$/.test(x.id)) throw new Galat('Kode tes tidak valid.');
    const t = normTes(x); if (Array.isArray(x.isi.kelas) && x.isi.kelas.length) t.isi.kelas = x.isi.kelas.map(String);
    t.isi.sekolah = true;
    for (const s of t.isi.soal || []) s.topik ||= t.judul.slice(0, 80);
    for (const n of new Set((t.isi.soal || []).flatMap(gambarSoal))) if (!(await ctx.gambar.ada(n))) h.gambarHilang.push(n);
    if (h.gambarHilang.length) throw new Galat('Gambar belum terunggah: ' + h.gambarHilang.slice(0, 5).join(', '));
    const lama = await ctx.db('tes.ambil', { id: x.id }); h.soal += t.isi.soal?.length || 0;
    if (lama && !(x.perbaruiVersi === lama.versi)) { h.ada++; continue; }
    await ctx.db('tes.simpan', { id: x.id, ...t, mapel_id: x.mapel_id, oleh: lama?.oleh || oleh, versi: lama ? lama.versi : null, now: iso(ctx.now()) }); h[lama ? 'diperbarui' : 'baru']++;
    if (t.isi.soal?.length) await ctx.db('bank.simpan', { oleh: lama?.oleh || oleh, now: iso(ctx.now()), rows: t.isi.soal.map((s) => ({ id: s.id, mapel_id: x.mapel_id, topik: s.topik, soal: t.isi.kelas ? { ...s, kelas: t.isi.kelas } : s })) });
  }
  return h;
}

/** Mencoba tes sebagai siswa di halaman guru: aturan yang sama, tetapi semuanya hanya di memori browser guru. tautan = {nama gambar: url}. */
export function buatPratinjau(tes, { kelas = '', tautan = {}, awas = false, nama = 'Siswa Contoh' } = {}) {
  const isi = { ...normTes(tes).isi, awas }, sesi = { id: 'pratinjau', kode: 'CONTOH', status: 'buka', isi, kelas, pakai_pin: false, periode_id: '', mapel_id: '', tujuan: null, otomatis: false }, coba = [], kj = [], siswa = [{ id: 's1', nama, kunci: 's1' }], cari = (id) => coba.find((c) => c.id === id);
  const op = { laju: () => true, siswa: () => siswa, 'sesi.ambil': () => sesi, 'coba.daftar': () => coba, 'coba.ambil': (p) => cari(p.id), 'coba.token': (p) => coba.find((c) => c.token === p.token), 'coba.tokenbaru': (p) => { cari(p.id).token = p.token; return true; },
    'coba.buat': (p) => { coba.push({ ...p, jawaban: {}, versi: 0, mulai: p.now, kumpul: null, cara: null, hasil: null, nilai: null, penilaian: {}, boleh_ulang: false }); return true; },
    'coba.simpan': (p) => { const c = cari(p.id); if (!c.kumpul && c.versi < p.versi) Object.assign(c, { jawaban: p.jawaban, versi: p.versi }); return { versi: c.versi, kumpul: c.kumpul }; },
    'coba.kumpul': (p) => { const c = cari(p.id), baru = !c.kumpul; if (baru) { Object.assign(c, { kumpul: p.now, cara: p.cara, jawaban: p.jawaban, hasil: p.hasil, nilai: p.nilai, boleh_ulang: true }); sesi.status = 'tutup'; sesi.ditutup = p.now; } return { ...c, baru }; },
    'kejadian.tambah': (p) => { kj.push({ id: kj.length, coba: p.coba, jenis: p.jenis, isi: p.isi, waktu: p.now }); return true; }, 'kejadian.daftar': () => kj };
  const ctx = { now: () => Date.now(), ip: '', guru: null, gambar: { tautan: async (n) => Object.fromEntries(n.map((x) => [x, tautan[x] || ''])) }, db: async (n, p) => { const h = op[n](p); return h === undefined ? null : JSON.parse(JSON.stringify(h)); } };
  return { kode: sesi.kode, panggil: async (aksi, data) => { if (aksi === 's.kode' || aksi === 's.mulai') sesi.status = 'buka'; const r = await layani(aksi, data, ctx); return aksi === 's.kumpul' && r.ok ? layani('s.muat', data, ctx) : r; } };
}

export async function layani(aksi, data, ctx) {
  try {
    const d = data && typeof data === 'object' ? data : {};
    if (Object.hasOwn(SISWA, aksi)) return { ok: true, data: await SISWA[aksi](ctx, d) };
    if (Object.hasOwn(GURU, aksi)) return { ok: true, data: await GURU[aksi](ctx, d, await lingkup(ctx, aksi)) };
    throw new Galat('Perintah tidak dikenal.');
  } catch (e) {
    if (e instanceof Galat) return { ok: false, error: e.message, code: e.kode };
    console.error('kuis', aksi, e?.stack || e);
    return { ok: false, error: 'Terjadi kesalahan di server. Coba lagi sebentar lagi.', code: 'SERVER' };
  }
}
