// Inti aplikasi kuis. Tidak tahu soal HTTP atau Supabase: semua lewat ctx, jadi bisa diuji di Node dan dipakai di versi coba.
// ctx = { db: (op, p) => hasil, now: () => ms, ip: string, guru: null | {id, username, nama, peran} }
import { Galat, normTes, normSoal, periksa, hasilKetik, nilaiKetik, HURUF } from './soal.js';

export const TENGGANG = 60;               // detik setelah waktu habis untuk koneksi lambat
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
const kunciTujuan = (t) => (t && /^(lit|lat|tes|pts|pas|prk|tgs|prs|wrl|buk|c[1-4])$/.test(t.kat) && Number.isInteger(t.kol) && t.kol >= 0 && t.kol < 15 ? { kat: t.kat, kol: t.kol } : null);

// ---------- percobaan ----------
function buatSusunan(isi) {
  if (isi.jenis === 'ketik') return {};
  let d = isi.acakSoal || isi.ambil ? kocok(isi.soal) : isi.soal;
  if (isi.ambil) { d = d.slice(0, isi.ambil); if (!isi.acakSoal) d = isi.soal.filter((s) => d.includes(s)); }
  const opsi = {};
  for (const s of d) if (s.opsi) {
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
  for (const s of soalSiswa(isi, su)) {
    const x = j[s.id]; if (x === undefined || x === null) continue;
    if (s.tipe === 'isian') { const t = String(x).slice(0, 200); if (t.trim()) o[s.id] = t; }
    else { const a = [...new Set((Array.isArray(x) ? x : [x]).map(Number))].filter((i) => Number.isInteger(i) && i >= 0 && i < s.opsi.length); if (a.length) o[s.id] = s.tipe === 'pg' ? a.slice(0, 1) : a; }
  }
  return o;
}
async function awalKetik(ctx, sesi, siswa) {
  if (!sesi.pembanding) return undefined;
  const c = (await ctx.db('coba.daftar', { sesi: sesi.pembanding, siswa })).filter((x) => x.kumpul && x.hasil);
  return c.length ? c[c.length - 1].hasil.kpm : undefined;
}
async function hitung(ctx, sesi, c, jawaban, msKlien) {
  const isi = sesi.isi;
  if (isi.jenis !== 'ketik') { const { nilai, ...hasil } = periksa(soalSiswa(isi, c.susunan), jawaban); return { hasil, nilai, penilaian: c.penilaian || {} }; }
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
async function kirimOtomatis(ctx, sesi, c) {
  if (!sesi.otomatis || !sesi.tujuan || c.nilai === null || c.nilai === undefined) return;
  try { await kirimSatu(ctx, sesi, c, sesi.oleh, false); } catch (e) { console.error('kirim otomatis', e?.message); }   // hasil siswa tetap tersimpan; guru bisa kirim ulang
}
const kirimSatu = (ctx, sesi, c, oleh, timpa) => ctx.db('nilai.kirim', { sesi: sesi.id, periode: sesi.periode_id, kelas: sesi.kelas, mapel: sesi.mapel_id, siswa: c.siswa_id,
  kat: sesi.tujuan.kat, kol: sesi.tujuan.kol, nilai: String(Number(c.nilai)), oleh, timpa, now: iso(ctx.now()) });
const habis = (ctx, c) => !c.kumpul && ctx.now() > Date.parse(c.batas) + TENGGANG * 1000;

/** Yang boleh dilihat siswa. Kunci dan pembahasan hanya ikut setelah guru menutup kuis. */
function tampilan(ctx, sesi, c, siswa) {
  const isi = sesi.isi, v = { judul: isi.judul, jenis: isi.jenis, kelas: sesi.kelas, petunjuk: isi.petunjuk, siswa, versi: Number(c.versi), selesai: !!c.kumpul };
  if (!c.kumpul) {
    v.sisaMs = Math.max(0, Date.parse(c.batas) - ctx.now()); v.jawaban = c.jawaban;
    if (isi.jenis === 'ketik') v.ketik = { teks: isi.ketik.teks, detik: isi.ketik.detik };
    else v.soal = soalSiswa(isi, c.susunan).map((s) => ({ id: s.id, tipe: s.tipe, teks: s.teks, ...(s.opsi ? { opsi: c.susunan.opsi[s.id].map((i) => ({ k: i, t: s.opsi[i] })) } : {}) }));
    return v;
  }
  v.cara = c.cara; v.tampil = isi.tampil; v.bolehUlang = !!c.boleh_ulang;
  if (isi.tampil === 'tidak') return v;
  const h = c.hasil || {};
  if (isi.jenis === 'ketik') v.hasil = { kpm: h.kpm, akurasi: h.akurasi, nilai: c.nilai, dinilai: isi.ketik.dinilai };
  else {
    v.hasil = { nilai: c.nilai, benar: h.benar, jumlah: h.jumlah };
    if (isi.tampil === 'bahas') {
      v.bahasNanti = sesi.status !== 'tutup';
      if (sesi.status === 'tutup') v.bahas = soalSiswa(isi, c.susunan).map((s) => ({ teks: s.teks, benar: h.rinci[s.id], bahas: s.bahas,
        jawabanmu: s.opsi ? (c.jawaban[s.id] || []).map((i) => s.opsi[i]).join('; ') : c.jawaban[s.id] || '', kunci: s.opsi ? s.kunci.map((i) => s.opsi[i]).join('; ') : s.kunci.join(' / ') }));
    }
  }
  return v;
}
const namaKelas = (ctx, sesi) => ctx.db('siswa', { periode: sesi.periode_id, kelas: sesi.kelas });
const rapiKode = (k) => String(k ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
async function batasi(ctx, k, maks, detik) {
  if (!(await ctx.db('laju', { k: (await sidik(k)).slice(0, 32), maks, detik, now: iso(ctx.now()) }))) throw new Galat('Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.', 'LAJU');
}
async function sesiTerbuka(ctx, kode) {
  await batasi(ctx, 'kode|' + ctx.ip, 300, 600);     // satu kelas biasanya memakai satu alamat internet
  const s = rapiKode(kode).length >= 6 ? await ctx.db('sesi.ambil', { kode: rapiKode(kode) }) : null;
  // kuis yang sudah ditutup lebih dari 14 hari tidak bisa dibuka lagi dengan kodenya (daftar nama kelas tidak terus terbuka)
  if (!s || s.status === 'siap' || (s.status === 'tutup' && ctx.now() - Date.parse(s.ditutup) > 14 * 86400000)) throw new Galat('Kode kuis tidak ditemukan. Cek lagi hurufnya atau tanya gurumu.', 'KODE');
  return s;
}
async function cobaDariToken(ctx, token) {
  const c = /^[a-z0-9]{40}$/.test(token || '') ? await ctx.db('coba.token', { token: await sidik(token) }) : null;
  if (!c) throw new Galat('Kuis ini sudah dibuka di perangkat lain, atau perlu masuk lagi.', 'MASUK');
  const sesi = await ctx.db('sesi.ambil', { id: c.sesi_id });
  return { c: habis(ctx, c) ? await kumpulkan(ctx, sesi, c, c.jawaban, 'waktu') : c, sesi };
}
const siswaDari = async (ctx, sesi, id) => (await namaKelas(ctx, sesi)).find((x) => x.id === id);

const SISWA = {
  async 's.kode'(ctx, d) {
    const s = await sesiTerbuka(ctx, d.kode), i = s.isi;
    return { kode: s.kode, judul: i.judul, jenis: i.jenis, kelas: s.kelas, petunjuk: i.petunjuk, durasi: i.durasi, jumlah: i.ambil || i.soal?.length || 0, pin: s.pakai_pin, tutup: s.status === 'tutup',
      siswa: (await namaKelas(ctx, s)).map((x) => ({ id: x.id, nama: x.nama })) };
  },
  async 's.mulai'(ctx, d) {
    const s = await sesiTerbuka(ctx, d.kode), siswa = await siswaDari(ctx, s, String(d.siswa || ''));
    if (!siswa) throw new Galat('Pilih namamu dulu.', 'NAMA');
    if (s.pakai_pin) {
      const p = await ctx.db('pin.ambil', { kunci: siswa.kunci });
      if (!p) throw new Galat('PIN untuk namamu belum dibuat. Beri tahu gurumu.', 'PIN');
      if (p.kunci_sampai && Date.parse(p.kunci_sampai) > ctx.now()) throw new Galat('PIN salah 5 kali. Coba lagi beberapa menit lagi, atau minta PIN baru ke gurumu.', 'PIN');
      const benar = (await sandiPin(String(d.pin || '').trim(), p.garam)) === p.sandi;
      if (!benar || p.gagal) await ctx.db('pin.hasil', { kunci: siswa.kunci, benar, now: iso(ctx.now()) });
      if (!benar) throw new Galat('PIN salah. Cek lagi PIN-mu.', 'PIN');
    }
    const token = pilihAcak('abcdefghijklmnopqrstuvwxyz0123456789', 40), h = await sidik(token);
    for (let i = 0; i < 2; i++) {
      const semua = await ctx.db('coba.daftar', { sesi: s.id, siswa: siswa.id }); let c = semua[semua.length - 1];
      if (c && habis(ctx, c)) c = await kumpulkan(ctx, s, c, c.jawaban, 'waktu');
      if (c && !(c.kumpul && c.boleh_ulang && s.status === 'buka')) {
        if (!s.pakai_pin) throw new Galat(c.kumpul ? 'Nama ini sudah mengumpulkan jawaban. Kalau itu bukan kamu, beri tahu gurumu.' : 'Nama ini sudah mulai mengerjakan di perangkat lain. Kalau itu bukan kamu, beri tahu gurumu.', 'DIPAKAI');
        await ctx.db('coba.tokenbaru', { id: c.id, token: h });     // lanjut di perangkat ini; perangkat lama berhenti
        return { token, tes: tampilan(ctx, s, c, siswa.nama) };
      }
      if (s.status !== 'buka') throw new Galat('Kuis ini sudah ditutup.', 'TUTUP');
      const ms = s.isi.jenis === 'ketik' ? s.isi.ketik.detik * 1000 + 6000 : s.isi.durasi * 60000;
      const id = idBaru('c'), batas = iso(ctx.now() + ms);
      if (await ctx.db('coba.buat', { id, sesi_id: s.id, siswa_id: siswa.id, ke: (c?.ke || 0) + 1, token: h, susunan: buatSusunan(s.isi), batas, now: iso(ctx.now()) }))
        return { token, tes: tampilan(ctx, s, await ctx.db('coba.ambil', { id }), siswa.nama) };
    }
    throw new Galat('Belum berhasil mulai. Coba sekali lagi.');
  },
  async 's.muat'(ctx, d) { const { c, sesi } = await cobaDariToken(ctx, d.token); return { tes: tampilan(ctx, sesi, c, (await siswaDari(ctx, sesi, c.siswa_id))?.nama || '') }; },
  async 's.simpan'(ctx, d) {
    const { c, sesi } = await cobaDariToken(ctx, d.token); if (c.kumpul) return { selesai: true };
    const versi = Math.floor(Number(d.versi)); if (!(versi > 0 && versi < 1e9)) throw new Galat('Data tidak valid.');
    const r = await ctx.db('coba.simpan', { id: c.id, versi, jawaban: rapikanJawaban(sesi.isi, c.susunan, d.jawaban), tenggang: TENGGANG, now: iso(ctx.now()) });
    return { selesai: !!r.kumpul, versi: Number(r.versi), sisaMs: Math.max(0, Date.parse(c.batas) - ctx.now()) };
  },
  async 's.kumpul'(ctx, d) {
    const { c, sesi } = await cobaDariToken(ctx, d.token), nama = (await siswaDari(ctx, sesi, c.siswa_id))?.nama || '';
    if (c.kumpul) return { tes: tampilan(ctx, sesi, c, nama) };
    const baru = Math.floor(Number(d.versi)) >= Number(c.versi) && d.jawaban;
    const r = await kumpulkan(ctx, sesi, c, baru ? rapikanJawaban(sesi.isi, c.susunan, d.jawaban) : c.jawaban, 'siswa', Number(d.ms) || 0);
    return { tes: tampilan(ctx, sesi, r, nama) };
  },
};

// ---------- guru ----------
async function lingkup(ctx) {
  const g = ctx.guru; if (!g) throw new Galat('Sesi berakhir. Silakan masuk kembali.', 'AUTH');
  const st = await ctx.db('setelan'), per = await ctx.db('periode');
  if (g.peran === 'Admin') return { g, per, mapel: st.mapel || [], oleh: null };
  if (g.peran !== 'Guru' || st.guru_lain !== true) throw new Galat('Halaman kuis baru dibuka untuk mapel Komputer. Hubungi Admin Website.', 'IZIN');
  const tugas = per ? await ctx.db('tugas', { periode: per.id, oleh: g.id }) : [];
  const mapel = (st.mapel || []).map((m) => ({ ...m, kelas: m.kelas.filter((k) => tugas.some((t) => t.mapel_id === m.id && t.kelas === k)) })).filter((m) => m.kelas.length);
  if (!mapel.length) throw new Galat('Belum ada mapel yang ditugaskan untuk akun ini.', 'IZIN');
  return { g, per, mapel, oleh: g.id };
}
const cekMapel = (L, id, kelas) => { const m = L.mapel.find((x) => x.id === id); if (!m || (kelas !== undefined && !m.kelas.includes(kelas))) throw new Galat('Mapel atau kelas ini belum dibuka untuk kuis.', 'IZIN'); return m; };
async function milik(ctx, L, op, id) {
  const x = await ctx.db(op, { id: String(id || '') });
  if (!x || (L.oleh && x.oleh !== L.oleh)) throw new Galat('Data tidak ditemukan. Mungkin sudah dihapus.', 'TIDAKADA'); return x;
}
async function cobaMilik(ctx, L, id) { const c = await ctx.db('coba.ambil', { id: String(id || '') }); if (!c) throw new Galat('Data tidak ditemukan.', 'TIDAKADA'); return { c, sesi: await milik(ctx, L, 'sesi.ambil', c.sesi_id) }; }
const terakhir = (coba) => { const m = {}; for (const c of coba) m[c.siswa_id] = c; return m; };
/** Yang dihitung: percobaan terakhir yang sudah dikumpulkan. */
const dinilai = (coba) => terakhir(coba.filter((c) => c.kumpul));
async function rapikanWaktu(ctx, s) {
  const semua = await ctx.db('coba.daftar', { sesi: s.id }); let ubah = false;
  for (const c of semua) if (habis(ctx, c)) { await kumpulkan(ctx, s, c, c.jawaban, 'waktu'); ubah = true; }
  return ubah ? ctx.db('coba.daftar', { sesi: s.id }) : semua;
}
async function hasilSesi(ctx, s) {
  const coba = await rapikanWaktu(ctx, s), akhir = terakhir(coba), siswa = await namaKelas(ctx, s), kirim = {};
  for (const k of await ctx.db('kirim.daftar', { sesi: s.id })) kirim[k.siswa_id] = k;
  const pakai = dinilai(coba), butir = (s.isi.soal || []).map((q) => {
    const c = Object.values(pakai).filter((x) => q.id in (x.hasil?.rinci || {}));
    return { id: q.id, teks: q.teks, dijawab: c.length, benar: c.filter((x) => x.hasil.rinci[q.id]).length };
  });
  const { isi, ...sesi } = s;
  return { sesi: { ...sesi, judul: isi.judul, jenis: isi.jenis, durasi: isi.durasi, jumlah: isi.ambil || isi.soal?.length || 0, dinilai: isi.jenis !== 'ketik' || isi.ketik.dinilai, rubrik: isi.ketik?.rubrik }, butir,
    siswa: siswa.map((x) => { const c = akhir[x.id], n = pakai[x.id], k = kirim[x.id]; return { id: x.id, nama: x.nama,
      coba: c ? { id: c.id, ke: c.ke, mulai: c.mulai, sisaMs: c.kumpul ? 0 : Math.max(0, Date.parse(c.batas) - ctx.now()), kumpul: c.kumpul, cara: c.cara, bolehUlang: c.boleh_ulang,
        terjawab: Object.keys(c.jawaban || {}).length } : null,
      hasil: n ? { id: n.id, nilai: n.nilai, benar: n.hasil?.benar, kpm: n.hasil?.kpm, akurasi: n.hasil?.akurasi, skor: n.hasil?.skor, penilaian: n.penilaian } : null,
      kirim: k ? { nilai: k.nilai, waktu: k.waktu, sama: !!n && k.nilai === String(Number(n.nilai)) } : null }; }) };
}
async function kolomNilai(ctx, periode, kelas, mapel) {
  const k = await ctx.db('nilai.kolom', { periode, kelas, mapel });
  if (!k) return { ada: false, kolom: [] };
  const kolom = [];
  for (const g of k.kategori) for (let i = 0; i < g.kolom; i++) kolom.push({ kat: g.id, kol: i, nama: g.nama + ' ' + (i + 1) + (g.judul?.[i] ? ' (' + g.judul[i] + ')' : ''), tag: g.tag?.[i] || '', rubrik: k.rubrik.some((r) => r.kat === g.id && Number(r.kol) === i) });
  return { ada: true, kolom };
}
const GURU = {
  async 'g.awal'(ctx, d, L) {
    return { saya: { nama: L.g.nama, peran: L.g.peran }, periode: L.per, mapel: L.mapel, tes: await ctx.db('tes.daftar', { oleh: L.oleh }), sesi: await ctx.db('sesi.daftar', { oleh: L.oleh }) };
  },
  async 'g.tes.ambil'(ctx, d, L) { return milik(ctx, L, 'tes.ambil', d.id); },
  async 'g.tes.simpan'(ctx, d, L) {
    cekMapel(L, d.mapel_id); const t = normTes(d);
    for (const s of t.isi.soal || []) if (!s.topik) s.topik = t.judul.slice(0, 80);
    if (d.id) await milik(ctx, L, 'tes.ambil', d.id);
    const id = d.id || idBaru('t'), r = await ctx.db('tes.simpan', { id, ...t, mapel_id: d.mapel_id, oleh: L.g.id, versi: d.id ? Number(d.versi) : null, now: iso(ctx.now()) });
    if (!r) throw new Galat('Tes ini baru saja diubah dari tempat lain. Buka lagi supaya perubahan itu tidak hilang.', 'BENTROK');
    if (t.isi.soal?.length) await ctx.db('bank.simpan', { oleh: L.g.id, now: iso(ctx.now()), rows: t.isi.soal.map((s) => ({ id: s.id, mapel_id: d.mapel_id, topik: s.topik, soal: s })) });
    return { id, versi: r.versi, isi: t.isi };
  },
  async 'g.tes.hapus'(ctx, d, L) { await milik(ctx, L, 'tes.ambil', d.id); return ctx.db('tes.arsip', { id: d.id, now: iso(ctx.now()) }); },
  async 'g.bank'(ctx, d, L) { const b = await ctx.db('bank.daftar', { oleh: L.oleh }); return b.filter((x) => L.mapel.some((m) => m.id === x.mapel_id)).map((x) => ({ id: x.id, mapel_id: x.mapel_id, topik: x.topik, soal: x.soal })); },
  async 'g.bank.hapus'(ctx, d, L) { return ctx.db('bank.hapus', { ids: (Array.isArray(d.ids) ? d.ids : []).map(String).slice(0, 500), oleh: L.oleh }); },
  async 'g.sesi.buat'(ctx, d, L) {
    if (!L.per) throw new Galat('Belum ada semester aktif di website.');
    const t = await milik(ctx, L, 'tes.ambil', d.tes); cekMapel(L, t.mapel_id, d.kelas);
    if (t.jenis === 'soal' && !t.isi.soal.length) throw new Galat('Tes ini belum punya soal.');
    if (d.pembanding) await milik(ctx, L, 'sesi.ambil', d.pembanding);
    const id = idBaru('k');
    for (let i = 0; i < 6; i++) {
      const kode = pilihAcak(KODE, 6);
      if (await ctx.db('sesi.buat', { id, tes_id: t.id, kode, periode_id: L.per.id, kelas: d.kelas, mapel_id: t.mapel_id, isi: t.isi, pakai_pin: d.pin !== false, tujuan: kunciTujuan(d.tujuan), otomatis: !!d.otomatis && !!kunciTujuan(d.tujuan),
        pembanding: d.pembanding || null, oleh: L.g.id, now: iso(ctx.now()) })) { if (d.buka) await ctx.db('sesi.ubah', { id, status: 'buka', now: iso(ctx.now()) }); return { id, kode }; }
    }
    throw new Galat('Belum berhasil membuat kode. Coba lagi.');
  },
  async 'g.sesi.ubah'(ctx, d, L) {
    const s = await milik(ctx, L, 'sesi.ambil', d.id), u = { id: s.id, now: iso(ctx.now()) };
    if (['buka', 'tutup'].includes(d.status)) u.status = d.status;
    if ('pin' in d) u.pakai_pin = !!d.pin;
    if ('tujuan' in d) { u.tujuan = kunciTujuan(d.tujuan); if (!u.tujuan) u.otomatis = false; }
    if ('otomatis' in d) u.otomatis = !!d.otomatis && !!(u.tujuan ?? s.tujuan);
    const baru = await ctx.db('sesi.ubah', u);
    if (u.status === 'tutup') for (const c of await ctx.db('coba.daftar', { sesi: s.id })) if (!c.kumpul) await kumpulkan(ctx, baru, c, c.jawaban, habis(ctx, c) ? 'waktu' : 'guru');
    return hasilSesi(ctx, baru);
  },
  async 'g.hasil'(ctx, d, L) { return hasilSesi(ctx, await milik(ctx, L, 'sesi.ambil', d.id)); },
  async 'g.hasil.siswa'(ctx, d, L) {
    const { c, sesi } = await cobaMilik(ctx, L, d.id);
    if (sesi.isi.jenis === 'ketik') return { ketikan: c.jawaban.ketikan || '', teks: sesi.isi.ketik.teks, hasil: c.hasil };
    return { soal: soalSiswa(sesi.isi, c.susunan).map((s) => ({ teks: s.teks, benar: c.hasil?.rinci?.[s.id] ?? null, jawaban: s.opsi ? (c.jawaban[s.id] || []).map((i) => HURUF[i] + '. ' + s.opsi[i]).join('; ') : c.jawaban[s.id] || '',
      kunci: s.opsi ? s.kunci.map((i) => HURUF[i] + '. ' + s.opsi[i]).join('; ') : s.kunci.join(' / ') })) };
  },
  async 'g.coba.waktu'(ctx, d, L) {
    const { c, sesi } = await cobaMilik(ctx, L, d.id), menit = Math.round(Number(d.menit));
    if (!(menit >= 1 && menit <= 60)) throw new Galat('Tambahan waktu 1 sampai 60 menit.');
    if (sesi.status !== 'buka') throw new Galat('Buka kuisnya dulu, baru tambah waktu.');
    if (sesi.isi.jenis === 'ketik') throw new Galat('Untuk tes mengetik, pakai "Izinkan ulang".');
    if (!(await ctx.db('coba.waktu', { id: c.id, menit, now: iso(ctx.now()) }))) throw new Galat('Siswa ini sudah mengumpulkan sendiri. Pakai "Izinkan ulang".');
    return hasilSesi(ctx, sesi);
  },
  async 'g.coba.ulang'(ctx, d, L) { const { c, sesi } = await cobaMilik(ctx, L, d.id); if (!(await ctx.db('coba.ulang', { id: c.id }))) throw new Galat('Siswa ini masih mengerjakan.'); return hasilSesi(ctx, sesi); },
  async 'g.ketik.nilai'(ctx, d, L) {
    const { c, sesi } = await cobaMilik(ctx, L, d.id); if (sesi.isi.jenis !== 'ketik' || !sesi.isi.ketik.dinilai || !c.kumpul) throw new Galat('Tes ini tidak dinilai dengan rubrik mengetik.');
    const p = { ...c.penilaian };
    if ('teknik' in d) { const t = Number(d.teknik); if (d.teknik && ![1, 2, 3, 4].includes(t)) throw new Galat('Skor teknik 1 sampai 4.'); if (d.teknik) p.teknik = t; else delete p.teknik; }
    if ('awal' in d) { const a = Number(d.awal); if (d.awal === '' || d.awal === null) delete p.awal; else if (!(a >= 0 && a <= 200)) throw new Galat('Kecepatan pre-test 0 sampai 200.'); else p.awal = Math.round(a); }
    const n = nilaiKetik(c.hasil, sesi.isi.ketik.rubrik, p);
    const baru = await ctx.db('coba.nilai', { id: c.id, penilaian: p, hasil: { ...c.hasil, skor: n.skor }, nilai: n.nilai });
    await kirimOtomatis(ctx, sesi, baru); return hasilSesi(ctx, sesi);
  },
  async 'g.pin'(ctx, d, L) {
    if (!L.per || !L.mapel.some((m) => m.kelas.includes(d.kelas))) throw new Galat('Kelas ini belum dibuka untuk kuis.', 'IZIN');
    const siswa = await ctx.db('siswa', { periode: L.per.id, kelas: d.kelas }), ada = {};
    for (const p of await ctx.db('pin.daftar', { kunci: siswa.map((s) => s.kunci) })) ada[p.kunci] = p;
    const baru = {};
    if (d.buat) {
      const siapa = siswa.filter((s) => (d.buat === 'kosong' ? !ada[s.kunci] : Array.isArray(d.buat) && d.buat.includes(s.id))), rows = [], pakai = new Set();
      for (const s of siapa) { let pin; do pin = pilihAcak('0123456789', 4); while (pakai.has(pin) || /^(\d)\1{3}$|^(0123|1234|2345|3456|4567|5678|6789|4321)$/.test(pin)); pakai.add(pin); const garam = idBaru(''); rows.push({ kunci: s.kunci, garam, sandi: await sandiPin(pin, garam) }); baru[s.id] = pin; }
      if (rows.length) await ctx.db('pin.simpan', { rows, now: iso(ctx.now()) });
      for (const r of rows) ada[r.kunci] = {};
    }
    return siswa.map((s) => ({ id: s.id, nama: s.nama, punya: !!ada[s.kunci], ditahan: !!ada[s.kunci]?.kunci_sampai && Date.parse(ada[s.kunci].kunci_sampai) > ctx.now(), ...(baru[s.id] ? { pin: baru[s.id] } : {}) }));
  },
  async 'g.kolom'(ctx, d, L) { cekMapel(L, d.mapel, d.kelas); return L.per ? kolomNilai(ctx, L.per.id, d.kelas, d.mapel) : { ada: false, kolom: [] }; },
  async 'g.kirim'(ctx, d, L) {
    const s = await milik(ctx, L, 'sesi.ambil', d.id); if (!s.tujuan) throw new Galat('Pilih dulu kolom nilai tujuannya.');
    const nama = {}, pakai = dinilai(await rapikanWaktu(ctx, s)), timpa = Array.isArray(d.timpa) ? d.timpa : [], h = [];
    for (const x of await namaKelas(ctx, s)) nama[x.id] = x.nama;
    for (const c of Object.values(pakai)) {
      if (!nama[c.siswa_id]) continue;
      if (c.nilai === null) { h.push({ siswa: c.siswa_id, nama: nama[c.siswa_id], hasil: 'belum' }); continue; }
      h.push({ siswa: c.siswa_id, nama: nama[c.siswa_id], nilai: String(Number(c.nilai)), ...(await kirimSatu(ctx, s, c, L.g.id, timpa.includes(c.siswa_id))) });
    }
    const n = h.filter((x) => x.hasil === 'terkirim').length;
    if (n) await ctx.db('log', { pengguna: L.g.username, aksi: 'KUIS_KIRIM_NILAI', detail: s.isi.judul + ' ' + s.kelas + ': ' + n + ' nilai', now: iso(ctx.now()) });
    return { kirim: h, ...(await hasilSesi(ctx, s)) };
  },
  async 'g.rekap'(ctx, d, L) {
    cekMapel(L, d.mapel, d.kelas); if (!L.per) return { sesi: [], siswa: [] };
    const sesi = (await ctx.db('sesi.daftar', { oleh: L.oleh })).filter((s) => s.mapel_id === d.mapel && s.kelas === d.kelas && s.periode_id === L.per.id && s.dibuka).reverse(), nilai = {};
    for (const s of sesi) { nilai[s.id] = {}; for (const [id, c] of Object.entries(dinilai(await rapikanWaktu(ctx, await ctx.db('sesi.ambil', { id: s.id }))))) nilai[s.id][id] = c.nilai ?? (s.jenis === 'ketik' ? c.hasil.kpm + ' kpm' : null); }
    return { sesi: sesi.map((s) => ({ id: s.id, judul: s.judul, jenis: s.jenis })), siswa: (await ctx.db('siswa', { periode: L.per.id, kelas: d.kelas })).map((x) => ({ id: x.id, nama: x.nama, nilai: sesi.map((s) => nilai[s.id][x.id] ?? null) })) };
  },
};

export async function layani(aksi, data, ctx) {
  try {
    const d = data && typeof data === 'object' ? data : {};
    if (Object.hasOwn(SISWA, aksi)) return { ok: true, data: await SISWA[aksi](ctx, d) };
    if (Object.hasOwn(GURU, aksi)) return { ok: true, data: await GURU[aksi](ctx, d, await lingkup(ctx)) };
    throw new Galat('Perintah tidak dikenal.');
  } catch (e) {
    if (e instanceof Galat) return { ok: false, error: e.message, code: e.kode };
    console.error('kuis', aksi, e?.stack || e);
    return { ok: false, error: 'Terjadi kesalahan di server. Coba lagi sebentar lagi.', code: 'SERVER' };
  }
}
