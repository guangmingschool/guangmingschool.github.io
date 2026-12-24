import { e, angka, jamTeks, jamPanjang, kodeTeks, buatSimpanan, tanya, dialog, namaKelas } from './alat.js?v=analisis3';
import { kepalaSoal, PETUNJUK, pasangJawab, tinjau, capHasil, sudahDijawab, mulaiDijawab, pasangZoom } from './tampil-soal.js?v=analisis3';
import { pinLemah } from './soal.js?v=analisis3';
/** Halaman siswa. panggil(aksi, data, {bertahan}) => {ok, data|error, code}; melempar galat bila jaringan putus. opsi.pratinjau = dicoba guru, langsung ke soal. opsi.latihan = { pin, cara } di halaman latihan. */
export function pasangSiswa(akar, panggil, opsi = {}) {
  const S = opsi.pratinjau ? { baca: () => null, tulis: () => {} } : opsi.simpanan || buatSimpanan(opsi.awalan || 'kuis_siswa_'); let st = {}, jamId = 0, tanyaId = 0, simpanId = 0, kunciId = 0, mati = false, layar = null, luar = null;
  const $ = (q) => akar.querySelector(q), kini = () => performance.now();
  const berhenti = () => { clearInterval(jamId); clearInterval(tanyaId); clearTimeout(simpanId); clearTimeout(kunciId); jamId = 0; akar.querySelectorAll('dialog').forEach((d) => d.close()); };
  const pesan = (t, jenis = 'salah') => { const p = $('#pesan'); if (p) { p.className = 'pesan ' + jenis; p.textContent = t; p.hidden = !t; } };
  /** Layar sentuh tanpa tetikus = HP atau tablet. */
  const diHP = () => !!window.matchMedia?.('(pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches;
  async function minta(aksi, data, x) { try { return await panggil(aksi, data, x); } catch (_) { return { ok: false, error: 'Internet terputus. Periksa Wi-Fi lalu coba lagi.', code: 'JARINGAN' }; } }

  // ---------- masuk ----------
  function layarKode(awal, teks) {
    berhenti(); st = {}; lepasLayar();
    akar.innerHTML = `<div class="masuk"><div class="kepala"><div><h1>Kuis Guang Ming</h1><p>Ketik kode yang ditampilkan gurumu.</p></div></div>
      <form class="isi sempit"><div class="kartu"><label class="f" for="kode">Kode kuis<input id="kode" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC 234" value="${e(awal || '')}"></label>
      <p id="pesan" class="pesan salah" role="alert" ${teks ? '' : 'hidden'}>${e(teks || '')}</p><button class="tb utama lebar">Lanjut</button></div></form></div>`;
    $('form').onsubmit = async (ev) => {
      ev.preventDefault(); const b = $('form button'); b.disabled = true; pesan('');
      const r = await minta('s.kode', { kode: $('#kode').value }); if (mati) return; b.disabled = false;
      if (r.ok) layarNama(r.data); else pesan(r.error);
    };
    if (!awal) $('#kode').focus?.(); else if (!teks) $('form button').click();
  }
  const ringkas = (k) => (k.jenis === 'ketik' ? 'mengetik ' + angka(k.durasi) + ' menit' : k.jumlah + ' soal, ' + angka(k.durasi) + ' menit');
  function layarNama(k, teks) {
    if (opsi.pratinjau) return mulai(k, k.siswa[0]);
    if (k.tutup) { akar.innerHTML = `<div class="masuk"><div class="kepala"><div><h1>${e(k.judul)}</h1><p>${e(namaKelas(k.kelas))}</p></div></div><div class="isi sempit"><div class="kartu"><h2>Kuis ini sudah ditutup</h2><p>Hasil dan pembahasan bisa dilihat di HP atau laptop yang kamu pakai mengerjakan. Kalau hasilnya tidak muncul, tanya gurumu.</p><button type="button" class="tb" data-ganti>Ketik kode lain</button></div></div></div>`; $('[data-ganti]').onclick = () => layarKode(); return; }
    akar.innerHTML = `<div class="masuk"><div class="kepala"><div><h1>${e(k.judul)}</h1><p>${e(namaKelas(k.kelas))} · ${ringkas(k)}</p></div></div>
      <div class="isi sempit"><div class="kartu"><h2>Ketuk namamu</h2><p id="pesan" class="pesan salah" role="alert" ${teks ? '' : 'hidden'}>${e(teks || '')}</p>${k.siswa.length > 12 ? '<label class="f" for="cari">Cari nama<input id="cari" autocomplete="off" spellcheck="false"></label>' : ''}
      <div class="nama">${k.siswa.map((s) => `<button type="button" data-id="${e(s.id)}">${e(s.nama)}</button>`).join('')}</div>${opsi.latihan ? '<p class="kecil redup">Di kuis sebenarnya, yang muncul di sini nama teman sekelasmu. Ketuk namamu sendiri.</p>' : '<button type="button" class="tb halus" data-ganti>Bukan kuis ini? Ketik kode lain</button>'}</div></div></div>`;
    if ($('[data-ganti]')) $('[data-ganti]').onclick = () => layarKode(); const c = $('#cari'); if (c) c.oninput = () => akar.querySelectorAll('.nama button').forEach((b) => { b.hidden = !b.textContent.toLowerCase().includes(c.value.trim().toLowerCase()); });
    $('.nama').onclick = (ev) => { const b = ev.target.closest('button'); if (b) layarSiap(k, k.siswa.find((s) => s.id === b.dataset.id)); };
  }
  function layarSiap(k, siswa) {
    const ketik = k.jenis === 'ketik'; window.scrollTo?.(0, 0);
    akar.innerHTML = `<div class="masuk"><div class="kepala"><div><h1>${e(siswa.nama)}</h1><p>${e(k.judul)} · ${ringkas(k)}</p></div></div>
      <form class="isi sempit"><div class="kartu">${opsi.latihan ? `<p class="pesan">PIN latihan: <b>${e(opsi.latihan.pin)}</b>. Di kuis sebenarnya, PIN hanya diisi kalau gurumu memintanya.</p>` : ''}${k.pin ? `<label class="f" for="pin">PIN 4 angka<input id="pin" inputmode="numeric" maxlength="4" autocomplete="off">${opsi.latihan ? '' : '<span class="kecil redup">Baru pertama kali? Pakai PIN yang diberikan gurumu.</span>'}</label>` : ''}
      ${k.petunjuk ? `<p>${e(k.petunjuk)}</p>` : ''}<ul class="aturan"><li>${ketik ? 'Waktu berjalan setelah hitungan mundur 3, 2, 1.' : 'Waktu mulai berjalan begitu kamu menekan Mulai.'}</li><li>${opsi.latihan ? 'Jawaban latihan tidak disimpan dan tidak dinilai gurumu. Kalau halaman ditutup, latihan mulai dari awal.' : 'Jawabanmu tersimpan sendiri.'}</li>${ketik ? '' : `<li>Tekan <b>Daftar Soal</b> untuk langsung ke nomor mana pun${k.jumlah >= 15 ? ', misalnya dari nomor 15 kembali ke nomor 5' : ''}.</li>`}${k.awas === 'catat' ? '<li>Layar boleh mati selama kamu menghitung di kertas. Kuismu tidak akan terkunci.</li><li>Gurumu bisa melihat kapan kamu keluar dari halaman ini, jadi jangan membuka aplikasi lain.</li>' : k.awas ? '<li><b>Jangan membuka aplikasi atau halaman lain.</b> Kamu diberi peringatan, dan pada peringatan ketiga kuismu terkunci sampai gurumu membukanya.</li>' : ''}</ul>
      ${ketik && diHP() ? `<p class="pesan" data-hp>Tes ini mengukur mengetik 10 jari, jadi kerjakan di laptop. Buka <b>${e(location.host + location.pathname.replace(/\/$/, ''))}</b> di laptop, lalu ketik kode <b>${kodeTeks(k.kode)}</b>.</p>` : ''}
      <p id="pesan" class="pesan salah" role="alert" hidden></p><button class="tb utama lebar besar">Mulai sebagai ${e(siswa.nama)}</button><button type="button" class="tb halus" data-salah>Itu bukan aku</button>${k.sumber ? `<p class="kecil redup">Sumber soal: ${e(k.sumber)}</p>` : ''}</div></form></div>`;
    $('[data-salah]').onclick = () => layarNama(k);
    $('form').onsubmit = async (ev) => {
      ev.preventDefault(); if ($('[data-hp]') && !(await tanya(akar, 'Kerjakan di HP?', 'Hasil mengetik di HP tidak bisa dibandingkan dengan laptop. Kalau gurumu tidak menyuruh memakai HP, pindahlah ke laptop.', 'Tetap di HP'))) return;
      if (k.awas === true) layarPenuh(); const b = $('form button'); b.disabled = true; pesan(''); await mulai(k, siswa, $('#pin')?.value); b.disabled = false;
    };
  }
  /** Masuk pertama kali dengan PIN dari guru: siswa membuat PIN yang diingatnya. Waktu kuis belum berjalan. */
  function layarPinBaru(k, siswa, pin) {
    window.scrollTo?.(0, 0); const isian = (id, l) => `<label class="f" for="${id}">${l}<input id="${id}" inputmode="numeric" maxlength="4" autocomplete="off"></label>`;
    akar.innerHTML = `<div class="masuk"><div class="kepala"><div><h1>${e(siswa.nama)}</h1><p>${e(k.judul)}</p></div></div><form class="isi sempit" novalidate><div class="kartu"><h2>Buat PIN-mu sendiri</h2><p>Pilih 4 angka yang mudah kamu ingat. Mulai sekarang, kamu masuk kuis dengan PIN ini.</p>${isian('pinbaru', 'PIN baru, 4 angka')}${isian('pinulang', 'Tulis sekali lagi')}<p class="kecil redup">Jangan beri tahu temanmu. Kalau lupa, gurumu bisa meresetnya.</p><p id="pesan" class="pesan salah" role="alert" hidden></p><button class="tb utama lebar besar">Simpan dan mulai kuis</button><button type="button" class="tb halus" data-salah>Itu bukan aku</button></div></form></div>`;
    $('[data-salah]').onclick = () => layarNama(k); $('#pinbaru').focus?.(); $('form').onsubmit = async (ev) => {
      ev.preventDefault(); const a = $('#pinbaru').value.trim(), b = $('#pinulang').value.trim();
      if (!/^\d{4}$/.test(a)) return pesan('PIN harus 4 angka.'); if (pinLemah(a)) return pesan('PIN itu mudah ditebak. Pilih 4 angka lain.'); if (a !== b) return pesan('Kedua isian belum sama. Tulis lagi PIN-nya.');
      if (k.awas === true) layarPenuh(); const t = $('form button'); t.disabled = true; pesan(''); await mulai(k, siswa, pin, a); t.disabled = false;
    };
  }
  async function mulai(k, siswa, pin, pinBaru) {
    // perangkat yang sama, nama yang sama, dan kuisnya dibuka lagi oleh guru: langsung dilanjutkan
    const tadi = S.baca('tadi'); if (!k.pin && tadi?.kode === k.kode && tadi.siswa === siswa.id) { const r = await minta('s.muat', { token: tadi.token }); if (mati) return; if (r.ok && !r.data.tes.selesai) { S.tulis('sesi', tadi); return buka(tadi.token, r.data.tes); } }
    const r = await minta('s.mulai', { kode: k.kode, siswa: siswa.id, pin, ...(pinBaru ? { pinBaru } : {}) }); if (mati) return;
    if (!r.ok) { if (r.code === 'DIPAKAI') layarNama(k, r.error); else if (r.code === 'PINBARU' && !pinBaru) layarPinBaru(k, siswa, pin); else if (r.code === 'PERLUPIN' && !k.pin) { layarSiap({ ...k, pin: true }, siswa); pesan(r.error); } else if (r.code === 'PIN' && pinBaru) { layarSiap(k, siswa); pesan(r.error); } else if (r.code === 'JARINGAN' && pinBaru) {   // PIN barunya mungkin sudah tersimpan: jangan sampai diganti lagi sebelum jelas
      pesan('Internet terputus. Begitu tersambung, tekan Simpan lagi dengan PIN yang sama.'); for (const x of akar.querySelectorAll('#pinbaru,#pinulang')) x.readOnly = true; } else pesan(r.error); return; }
    S.tulis('sesi', { token: r.data.token, kode: k.kode, siswa: siswa.id }); S.tulis('aturan', { k: r.data.token, awas: k.awas }); buka(r.data.token, r.data.tes, true);
  }

  // ---------- menjaga layar ----------
  function layarPenuh() { if (opsi.pratinjau) return; try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch?.(() => {}); } catch (_) { /* iPhone tidak punya */ } }
  async function jagaLayar() { if (opsi.pratinjau || !navigator.wakeLock) return; try { layar ||= await navigator.wakeLock.request('screen'); layar.addEventListener?.('release', () => { layar = null; }); } catch (_) { /* hemat baterai */ } }
  function lepasLayar() { try { layar?.release?.(); layar = null; if (document.fullscreenElement) document.exitFullscreen?.()?.catch?.(() => {}); } catch (_) { /* tidak apa */ } }
  const mengerjakan = () => !!(st.tes && !st.tes.selesai && !st.kirim && st.token);
  /** Siswa meninggalkan halaman. Dicatat server; di sini hanya mengabari, sekaligus menyimpan jawaban terakhir. */
  function pergi() { if ((luar && luar.lama === undefined) || !mengerjakan() || !st.tes.awas || st.terkunci) return; luar = { n: Date.now(), t: Date.now() }; S.tulis('luar', { n: luar.n, k: st.token }); minta('s.awas', { token: st.token, jenis: 'pergi', n: luar.n, versi: st.versi, jawaban: st.versi > st.terkirim ? st.jawab : undefined }, { bertahan: true }); }
  /** Halaman dibuka dari awal lagi (situs lain di tab yang sama, tab ditutup): lamanya dihitung sampai halaman ini mulai dibuka, jadi muat ulang biasa bukan pergi. */
  function tadiPergi(token) { const l = S.baca('luar'); return l?.k === token && token ? { n: l.n, lama: l.lama ?? Math.max(0, ((globalThis.performance?.timeOrigin || Date.now()) - l.n) / 1000) } : {}; }
  async function kembali() {
    if (!luar || document.hidden) return; const l = luar, saya = st; luar = null; if (!mengerjakan()) return S.tulis('luar', null);
    const lama = l.lama ?? Math.round((Date.now() - l.t) / 1000); S.tulis('luar', { n: l.n, k: st.token, lama });
    const r = await minta('s.awas', { token: st.token, jenis: 'kembali', n: l.n, lama }); if (mati || st !== saya) return;
    if (!r.ok) { if (r.code === 'MASUK') return layarKode('', r.error); luar = { ...l, lama }; setTimeout(kembali, 4000); return; } S.tulis('luar', null);
    if (r.data.selesai) return sudahDikumpulkan(); if (r.data.terkunci) { st.terkunci = true; return layarKunci(); } if (r.data.baru) peringatan(r.data);
  }
  function peringatan(a) {
    akar.querySelectorAll('dialog.awas').forEach((d) => d.close());
    const d = dialog(akar, `<h2>Peringatan ${a.peringatan} dari ${a.batas}</h2><p>Kamu meninggalkan halaman kuis selama ${a.baru} detik. Gurumu bisa melihatnya.</p><p><b>${a.batas - a.peringatan === 1 ? 'Sekali lagi, kuismu terkunci' : 'Pada peringatan ketiga, kuismu terkunci'}</b> sampai gurumu membukanya.</p><button class="tb utama lebar" data-batal>Lanjut mengerjakan</button>`); d.classList.add('awas');
  }
  function layarKunci() {
    const saya = st; berhenti(); st.terkunci = true;
    akar.innerHTML = `<div class="kepala lekat"><div><b>${e(st.tes.judul)}</b><span class="jam" role="timer" aria-label="Sisa waktu"></span></div></div><div class="isi sempit"><div class="kartu terkunci"><h1>Kuismu terkunci</h1><p>Kamu sudah 3 kali meninggalkan halaman kuis.</p><p><b>Angkat tangan dan beri tahu gurumu.</b> Setelah gurumu membukanya, kamu lanjut dari soal terakhir.</p><p class="pesan baik">Jawabanmu aman dan tidak hilang. Waktu tetap berjalan, dan kalau habis, jawaban yang tersimpan dikumpulkan sendiri.</p><p class="kecil redup" role="status" id="tungguguru">Menunggu gurumu</p></div></div>`;
    jamId = setInterval(() => { const j = $('.jam'); if (j) j.textContent = jamTeks(st.akhir - kini()); }, 500);
    const tengok = async () => { const r = await minta('s.muat', { token: saya.token }); if (mati || st !== saya) return; if (r.ok && !r.data.tes.terkunci) return buka(saya.token, r.data.tes); if (!r.ok && r.code === 'MASUK') return layarKode('', r.error); const t = $('#tungguguru'); if (t) t.textContent = r.ok ? 'Menunggu gurumu' : 'Internet terputus. Halaman ini mencoba lagi sendiri.'; kunciId = setTimeout(tengok, 5000); }; kunciId = setTimeout(tengok, 4000);
  }

  // ---------- menyimpan ----------
  /** Membuka tes dari server; jawaban yang lebih baru di perangkat ini (belum sempat terkirim) dipakai. */
  function buka(token, tes, baru) {
    const lokal = S.baca('jawab');
    if (tes.selesai) { if (tes.cara === 'waktu' && lokal?.token === token && lokal.versi > tes.versi && !lokal.tolak) { st = { token, tes, jawab: lokal.jawab, versi: lokal.versi, terkirim: tes.versi }; return kumpul(true); } return layarHasil(tes, token); }
    const pakai = lokal && lokal.token === token && lokal.versi > tes.versi, no = (st.token === token ? st.no : undefined) ?? (lokal?.token === token ? lokal.no : undefined); luar = null;
    st = { token, tes, jawab: pakai ? lokal.jawab : tes.jawaban || {}, versi: pakai ? lokal.versi : tes.versi, terkirim: tes.versi, ragu: (lokal?.token === token && lokal.ragu) || {}, akhir: kini() + tes.sisaMs, no, gagal: 0, gambar: tes.gambar || {} };
    if (tes.terkunci) return layarKunci(); jagaLayar(); if (!opsi.pratinjau && !history.state?.kuis) history.pushState?.({ kuis: 1 }, '', location.href);
    if (tes.jenis === 'ketik') layarKetik(baru); else layarSoal();
    const tahu = S.baca('aturan'), kiniAwas = modeAwas(tes); S.tulis('aturan', { k: token, awas: kiniAwas }); if (tahu?.k === token && tahu.awas !== undefined) kabarAwas(kiniAwas, tahu.awas);
    if (tes.awas?.baru) peringatan(tes.awas); if (pakai) jadwalkan(0);
  }
  const modeAwas = (tes) => (!tes.awas ? false : tes.awas.catat ? 'catat' : true);
  /** Aturan yang dibaca siswa di awal bisa sudah diganti guru: sebelum menekan Mulai, selama mengerjakan, atau selagi halaman dimuat ulang. */
  function kabarAwas(baru, lama) {
    if (baru === lama) return; if (baru === 'catat') return kabarWaktu('Pengawasan diganti gurumu. Kuismu tidak akan terkunci, tetapi gurumu bisa melihat kapan kamu keluar dari halaman ini.'); if (!baru) return kabarWaktu('Gurumu mematikan pengawasan. Kuismu tidak akan terkunci.');
    dialog(akar, '<h2>Pengawasan sekarang ketat</h2><p>Mulai sekarang jangan membuka aplikasi atau halaman lain. Pada peringatan ketiga, kuismu terkunci sampai gurumu membukanya.</p><button class="tb utama lebar" data-batal>Lanjut mengerjakan</button>');
  }
  const tulisLokal = () => S.tulis('jawab', { token: st.token, versi: st.versi, jawab: st.jawab, ragu: st.ragu, no: st.no });
  function catat() { st.versi++; tulisLokal(); status('Menyimpan'); jadwalkan(500); }
  function status(t) { const x = $('.simpan'); if (x && !opsi.pratinjau && !opsi.latihan) x.textContent = t; }
  function jadwalkan(ms) { clearTimeout(simpanId); simpanId = setTimeout(simpan, ms); }
  async function simpan() {
    if (st.kirim || st.sibuk || st.terkunci || mati) return; if (st.versi <= st.terkirim) return status('Jawaban tersimpan'); const saya = st, v = st.versi; st.sibuk = true;
    const r = await minta('s.simpan', { token: st.token, versi: v, jawaban: st.jawab, hadir: !document.hidden, ...(luar?.lama !== undefined ? { n: luar.n, lama: luar.lama } : {}) }); saya.sibuk = false; if (mati || st !== saya || st.kirim) return;
    if (r.ok && r.data.selesai) return sudahDikumpulkan();
    if (r.ok) { st.terkirim = r.data.versi; st.gagal = 0; aturAkhir(r.data.sisaMs); if (st.versi > st.terkirim) jadwalkan(200); else status('Jawaban tersimpan'); return; }
    if (r.code === 'MASUK') return layarKode('', r.error);
    st.gagal++; status('Belum terkirim. Jawabanmu aman di perangkat ini'); jadwalkan(Math.min(15000, 1500 * 2 ** Math.min(st.gagal, 4)));
  }
  /** Server sudah mengumpulkan (waktu habis atau ditutup guru). Jawaban yang masih tertahan di perangkat ini dikirim menyusul. */
  const sudahDikumpulkan = () => (st.versi > st.terkirim ? kumpul(true) : muat());
  async function muat() { const tk = st.token || S.baca('sesi')?.token, r = await minta('s.muat', { token: tk, ...tadiPergi(tk) }); if (mati) return; if (r.ok) S.tulis('luar', null); if (r.ok) buka(st.token || S.baca('sesi').token, r.data.tes); else if (r.code === 'JARINGAN' || r.code === 'SERVER') { layarTunggu('Internet terputus.', 'Jawabanmu aman di perangkat ini. Halaman ini mencoba lagi sendiri.'); setTimeout(() => { if (!mati) muat(); }, 4000); } else { S.tulis('sesi', null); layarKode('', r.error); } }
  function layarTunggu(j, t) { akar.innerHTML = `<div class="isi sempit"><div class="kartu"><h2>${e(j)}</h2><p>${e(t)}</p></div></div>`; }
  /** Sisa waktu menurut server. Bertambah berarti guru menambah waktu: siswa diberi tahu. */
  function aturAkhir(sisaMs) {
    const baru = kini() + sisaMs, tambah = Math.round((baru - st.akhir) / 60000), jelas = baru - st.akhir > 45000; st.akhir = baru; if (jelas) kabarWaktu(`Gurumu menambah waktu ${tambah} menit.`);
  }
  function kabarWaktu(t) {
    akar.querySelectorAll('.kabarwaktu').forEach((x) => x.remove()); const p = document.createElement('p'); p.className = 'kabarwaktu'; p.setAttribute('role', 'status'); p.textContent = t; akar.append(p); setTimeout(() => p.remove(), 8000);
  }
  /** Ditanya berkala ke server selama mengerjakan: tambahan waktu, dikunci, atau ditutup guru langsung terlihat. */
  async function tanyaJam() {
    if (opsi.pratinjau || !mengerjakan() || st.terkunci || st.ketik || document.hidden) return; const saya = st, r = await minta('s.jam', { token: st.token }); if (mati || st !== saya || st.kirim || st.terkunci || !r.ok) return;
    if (r.data.selesai) return sudahDikumpulkan(); if (r.data.terkunci) return muat(); aturAwas(r.data.awas); aturAkhir(r.data.sisaMs);
  }
  /** Guru mengganti pengawasan saat kuis berjalan: aturan barunya langsung berlaku dan diberitahukan. */
  function aturAwas(baru) {
    const lama = modeAwas(st.tes); if (baru === undefined || baru === lama) return; st.tes.awas = baru === 'catat' ? { catat: true } : baru ? { peringatan: 0 } : null; S.tulis('aturan', { k: st.token, awas: baru }); kabarAwas(baru, lama);
  }
  function detak(sisa) { const j = $('.jam'), s = sisa(); if (j) { j.textContent = st.panjang ? jamPanjang(s) : jamTeks(s); j.classList.toggle('mepet', s < 60000 && !st.ketik); } if (s <= 0) waktuHabis(); }
  /** Sebelum dikumpulkan karena waktu habis, tanyakan sekali lagi: guru mungkin baru saja menambah waktu. */
  async function waktuHabis() {
    if (st.kirim || st.cekHabis) return; if (st.ketik || opsi.pratinjau || st.tes.jenis === 'ketik') return kumpul(); const saya = st; st.cekHabis = true;
    const r = await Promise.race([minta('s.jam', { token: st.token }), new Promise((k) => setTimeout(() => k({ ok: false }), 4000))]); if (mati || st !== saya) return; st.cekHabis = false; if (r.ok && r.data.sisaMs > 1500) return aturAkhir(r.data.sisaMs); kumpul(true);
  }
  /** habis = dikumpulkan halaman karena waktunya habis, bukan karena siswa menekan Selesai Tes. */
  async function kumpul(habis) {
    if (st.kirim) return; st.kirim = true; const ms = st.msKetik?.(); berhenti(); const saya = st; layarTunggu('Mengirim jawabanmu', 'Jangan tutup halaman ini.');
    for (let i = 0; !mati && st === saya; i++) {
      const r = await minta('s.kumpul', { token: st.token, versi: st.versi, jawaban: st.jawab, ms, ...(habis ? { habis: true } : {}), ...(i ? { tertahan: true } : {}) }); if (mati || st !== saya) return;
      if (r.ok) { if (r.data.tes.terkunci) { st.kirim = false; return layarKunci(); } if (!r.data.tes.selesai) { st.kirim = false; buka(st.token, r.data.tes); return kabarWaktu('Gurumu menambah waktu. Silakan lanjut.'); } const l = S.baca('jawab'); S.tulis('jawab', l && (r.data.terima === false || r.data.tes.cara !== 'siswa') ? { ...l, tolak: true } : null); return layarHasil(r.data.tes, st.token); }
      if (r.code === 'MASUK') return layarKode('', r.error);
      layarTunggu('Jawabanmu belum terkirim', 'Internet sedang terputus. Jawabanmu aman di perangkat ini dan dikirim sendiri begitu tersambung. Jangan tutup halaman ini.');
      await new Promise((k) => setTimeout(k, Math.min(10000, 2000 + 1000 * i)));
    }
  }

  // ---------- mengerjakan ----------
  const terjawab = (q) => mulaiDijawab(q, st.jawab[q.id]);
  const kotakNomor = () => `<div class="nomor">${st.tes.soal.map((q, i) => { const a = sudahDijawab(q, st.jawab[q.id]), s = !a && terjawab(q), r = st.ragu[q.id]; return `<button type="button" data-i="${i}" class="${r ? 'ragu' : a ? 'isi1' : s ? 'separuh' : ''} ${i === st.no ? 'kini' : ''}" aria-label="Soal ${i + 1}, ${r ? 'ragu-ragu' : a ? 'sudah dijawab' : s ? 'belum lengkap' : 'belum dijawab'}">${i + 1}</button>`; }).join('')}</div>`;
  const UKURAN = [1, 1.18, 1.4], ukuran = (n) => { st.ukuran = n; S.tulis('ukuran', n); $('.kerja').style.setProperty('--uk', UKURAN[n]); akar.querySelectorAll('[data-ukuran]').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.ukuran) === n)); };
  // susunan, sebutan, dan warna tombol mengikuti layar TKA, supaya siswa sudah terbiasa
  function layarSoal() {
    const t = st.tes; if (!(st.no >= 0 && st.no < t.soal.length)) st.no = Math.max(0, t.soal.findIndex((q) => !terjawab(q))); st.panjang = true;
    akar.innerHTML = `<div class="ujian lekat"><div class="ujisi"><div class="ujno"><b id="nosoal"></b><div class="simpan" role="status">${opsi.pratinjau ? 'Pratinjau, jawaban tidak disimpan' : opsi.latihan ? 'Latihan' : 'Jawaban tersimpan'}</div></div>
        <div class="ujuk" role="group" aria-label="Ukuran font soal"><span>Ukuran font soal:</span>${['kecil', 'sedang', 'besar'].map((n, i) => `<button type="button" data-ukuran="${i}" aria-label="Huruf ${n}">A</button>`).join('')}</div>
        <button type="button" class="pil biru info" data-info>Informasi soal</button><span class="pil waktu"><span class="ket">Sisa Waktu</span> <span class="jam" role="timer" aria-label="Sisa waktu"></span></span>
        <button type="button" class="pil biru daftarsoal" data-semua><span class="kisi" aria-hidden="true">${'<i></i>'.repeat(9)}</span>Daftar Soal</button></div><div class="maju" aria-hidden="true"><i></i></div></div>
      <div class="isi"><div class="kerja"><section class="kartu" id="soal"></section></div></div>
      <div class="kaki"><div><button type="button" class="pil merah" data-geser="-1"><span class="pn" aria-hidden="true">‹</span><span><span class="kt">Soal </span>sebelumnya</span></button><label class="pil kuning"><input type="checkbox" id="ragu">Ragu-ragu</label><button type="button" class="pil biru" data-geser="1"><span><span class="kt">Soal </span>berikutnya</span><span class="pn" aria-hidden="true">›</span></button><button type="button" class="pil biru" data-kumpul>Selesai Tes</button></div></div>`;
    $('.kaki [data-kumpul]').onclick = tanyaKumpul; akar.querySelectorAll('[data-geser]').forEach((b) => { b.onclick = () => pindah(st.no + Number(b.dataset.geser)); }); $('[data-semua]').onclick = daftarSoal; $('[data-info]').onclick = infoSoal;
    $('.ujuk').onclick = (ev) => { const b = ev.target.closest('button'); if (b) ukuran(Number(b.dataset.ukuran)); }; const u = st.ukuran ?? S.baca('ukuran'); ukuran(UKURAN[u] ? u : 0);
    $('#ragu').onchange = (ev) => { const id = st.tes.soal[st.no].id; if (ev.target.checked) st.ragu[id] = 1; else delete st.ragu[id]; tulisLokal(); };
    pindah(st.no); clearInterval(jamId); jamId = setInterval(() => detak(() => st.akhir - kini()), 250); clearInterval(tanyaId); tanyaId = setInterval(tanyaJam, 15000); detak(() => st.akhir - kini());
  }
  function daftarSoal() {
    const d = dialog(akar, `<div class="baris antara"><h2>Daftar Soal</h2><button type="button" class="tb" data-batal>Tutup</button></div><p class="kecil redup">Ketuk nomor untuk langsung ke soal itu.</p>${kotakNomor()}<ul class="tanda"><li><i class="isi1"></i>Sudah dijawab</li><li><i class="ragu"></i>Ragu-ragu</li><li><i></i>Belum dijawab</li><li><i class="separuh"></i>Belum lengkap</li></ul><div class="baris"><button type="button" class="tb" data-kirim>Selesai Tes</button></div>`);
    d.classList.add('daftarnomor'); d.querySelector('.nomor').onclick = (ev) => { const b = ev.target.closest('button'); if (b) { d.close(); pindah(Number(b.dataset.i)); } }; d.querySelector('[data-kirim]').onclick = () => { d.close(); tanyaKumpul(); };
  }
  const CARA = { pg: 'Pilih satu jawaban.', pgk: PETUNJUK.pgk, bsp: PETUNJUK.bsp, jodoh: PETUNJUK.jodoh, urut: PETUNJUK.urut, isian: 'Ketik jawabanmu.' };
  function infoSoal() {
    const t = st.tes, q = t.soal[st.no]; dialog(akar, `<h2>Informasi soal</h2><dl class="infosoal"><dt>Tes</dt><dd>${e(t.judul)}</dd><dt>Nama</dt><dd>${e(t.siswa)}</dd><dt>Kelas</dt><dd>${e(namaKelas(t.kelas))}</dd><dt>Soal nomor</dt><dd>${st.no + 1} dari ${t.soal.length}</dd><dt>Cara menjawab</dt><dd>${CARA[q.tipe]}</dd></dl>${t.petunjuk ? `<p>${e(t.petunjuk)}</p>` : ''}<div class="baris"><button type="button" class="tb" data-batal>Tutup</button></div>`);
  }
  async function tanyaKumpul() {
    const t = st.tes, no = (f) => t.soal.map((q, i) => (f(q) ? i + 1 : 0)).filter(Boolean), kosong = no((q) => !terjawab(q)), belum = no((q) => terjawab(q) && !sudahDijawab(q, st.jawab[q.id])), ragu = no((q) => st.ragu[q.id]), saya = st;
    if (await tanya(akar, 'Konfirmasi Tes', (kosong.length ? `<b>${kosong.length} soal belum dijawab:</b> nomor ${kosong.join(', ')}.<br>` : belum.length ? '' : 'Semua soal sudah dijawab.<br>') + (belum.length ? `Belum lengkap: nomor ${belum.join(', ')}.<br>` : '') + (ragu.length ? `Masih ragu di nomor ${ragu.join(', ')}.<br>` : '') + 'Setelah selesai, jawaban dikumpulkan dan tidak bisa diubah.', 'Selesai Tes', 'Kembali') && st === saya && !st.terkunci) kumpul();
  }
  const gambarMaju = () => { const t = st.tes; $('.maju i').style.width = (100 * t.soal.filter((q) => sudahDijawab(q, st.jawab[q.id])).length) / t.soal.length + '%'; };
  function pindah(n) {
    const t = st.tes; if (!(n >= 0 && n < t.soal.length)) return; st.no = n; if (!opsi.pratinjau) tulisLokal(); const q = t.soal[n], akhir = n === t.soal.length - 1;
    $('#nosoal').textContent = 'Soal nomor ' + (n + 1); $('#soal').innerHTML = (opsi.latihan ? `<p class="pesan caralatihan">${opsi.latihan.cara[q.id] || ''}</p>` : '') + kepalaSoal(q, st.gambar, '<div id="jawab"></div>'); $('#ragu').checked = !!st.ragu[q.id];
    pasangJawab($('#jawab'), q, () => st.jawab[q.id], (j) => { if (Array.isArray(j) ? j.some((x) => x !== null) : String(j).trim()) st.jawab[q.id] = j; else delete st.jawab[q.id]; catat(); gambarMaju(); }, st.gambar);
    const [balik, lanjut] = akar.querySelectorAll('.kaki [data-geser]'); balik.disabled = !n; lanjut.hidden = akhir; $('.kaki [data-kumpul]').hidden = !akhir; gambarMaju(); window.scrollTo?.(0, 0);
    for (const g of [...(t.soal[n + 1]?.gambar || []), ...(t.soal[n + 1]?.opsi || []).map((o) => o.g)]) if (g && st.gambar[g]) new Image().src = st.gambar[g];   // gambar soal berikutnya disiapkan
  }

  function layarKetik(baru) {
    const t = st.tes, penuh = t.ketik.detik * 1000, asli = t.ketik.teks, kata = asli.split(' ');
    akar.innerHTML = `<div class="kepala lekat"><div><div><b>${e(t.judul)}</b><div>${e(t.siswa)}</div></div><span class="jam" role="timer" aria-label="Sisa waktu">${jamTeks(penuh)}</span></div></div>
      <div class="isi" style="max-width:860px"><div class="ketikteks" aria-label="Teks yang diketik"></div><p class="hitung" ${baru ? '' : 'hidden'}>3</p>
      <label class="f" for="ketikan" ${baru ? 'hidden' : ''}>Ketik di sini<textarea id="ketikan" rows="6" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea></label><p id="pesan" class="pesan" hidden></p></div>`;
    const area = $('#ketikan'), kotak = $('.ketikteks'); area.value = st.jawab.ketikan || '';
    // tiap kata ditandai benar/salah supaya siswa tahu posisinya; penilaian tetap dihitung server
    const gambar = () => { const k = area.value.trimStart().split(/\s+/); kotak.innerHTML = kata.map((w, i) => `<span class="${i < k.length - 1 ? (k[i] === w ? 'b' : 's') : i === k.length - 1 ? 'p' : ''}">${e(w)}</span>`).join(' '); const p = kotak.querySelector('.p'); if (p) kotak.scrollTop = Math.max(0, p.offsetTop - kotak.offsetTop - 60); };
    gambar();
    const jalan = (lewat) => {
      const mulai = kini() - lewat; st.ketik = true; st.msKetik = () => Math.min(penuh, kini() - mulai); area.focus?.();
      jamId = setInterval(() => detak(() => penuh - (kini() - mulai)), 200);
      area.oninput = () => { st.jawab = { ketikan: area.value }; st.versi++; S.tulis('jawab', { token: st.token, versi: st.versi, jawab: st.jawab, ragu: {} }); if (!simpanId || kini() - (st.akhirSimpan || 0) > 4000) { st.akhirSimpan = kini(); jadwalkan(300); } gambar(); if (area.value.trim().length >= asli.length && area.value.trim().endsWith(kata[kata.length - 1])) kumpul(); };
    };
    // Teks harus diketik. Selain perintah tempel, teks yang masuk sekaligus (papan klip di papan ketik HP, ganti teks, dikte) juga ditolak.
    // Ketikan biasa, geser huruf, dan saran satu kata dari papan ketik tetap masuk, begitu juga mengurungkan hapusan.
    const tolak = () => pesan('Teks harus diketik, tidak bisa ditempel.', ''); let lalu = area.value; const pernah = new Set([lalu, '']);
    const sekaligus = (dari, ke) => { if (pernah.has(ke)) return false; let a = 0, z = 0; while (a < dari.length && a < ke.length && dari[a] === ke[a]) a++; while (z < dari.length - a && z < ke.length - a && dari[dari.length - 1 - z] === ke[ke.length - 1 - z]) z++; const masuk = ke.slice(a, ke.length - z).trim(); return masuk.length > 30 || /\s/.test(masuk); };
    for (const n of ['paste', 'drop']) area.addEventListener(n, (ev) => { ev.preventDefault(); tolak(); });
    area.addEventListener('beforeinput', (ev) => { const t = String(ev.data ?? ev.dataTransfer?.getData?.('text/plain') ?? '').trim(); if (/^insertFrom(Paste|Drop|Yank)/.test(ev.inputType) || (/^insert(ReplacementText|Text)$/.test(ev.inputType) && (t.length > 30 || /\s/.test(t)))) { if (ev.cancelable) { ev.preventDefault(); tolak(); } } });
    const hapusPesan = () => { const p = $('#pesan'); if (p && !p.hidden) pesan(''); };
    area.addEventListener('input', (ev) => { if (sekaligus(lalu, area.value)) { ev.stopImmediatePropagation(); area.value = lalu; area.setSelectionRange?.(lalu.length, lalu.length); return tolak(); } lalu = area.value; pernah.add(lalu); hapusPesan(); });
    for (const n of ['copy', 'contextmenu', 'dragstart']) kotak.addEventListener(n, (ev) => ev.preventDefault());
    if (!baru) return jalan(Math.max(0, penuh + 6000 - t.sisaMs - 3000));
    let n = 3; jamId = setInterval(() => { if (--n > 0) { $('.hitung').textContent = n; return; } clearInterval(jamId); $('.hitung').hidden = true; akar.querySelector('label[for=ketikan]').hidden = false; jalan(0); }, 1000);
  }

  function layarHasil(t, token) {
    berhenti(); lepasLayar(); const h = t.hasil, saya = (st = { token, tes: t, gambar: t.gambar || {} }); window.scrollTo?.(0, 0);
    const kepala = !h ? '<h1>Jawabanmu sudah terkumpul</h1><p>Hasilnya akan diberitahukan gurumu.</p>'
      : t.jenis === 'ketik' ? `<p class="redup">Kecepatanmu</p><p class="nilaibesar">${h.kpm}</p><p>kata per menit, akurasi ${h.akurasi}%</p>${h.dinilai ? `<p>${h.nilai === null ? 'Nilaimu keluar setelah guru menilai teknik mengetikmu.' : 'Nilai: <b>' + angka(h.nilai) + '</b>'}</p>` : ''}`
        : `<p class="redup">Nilaimu</p><p class="nilaibesar">${angka(h.nilai)}</p><p>${h.benar} dari ${h.jumlah} soal benar${h.sebagian ? `, ${h.sebagian} benar sebagian` : ''}</p>`;
    akar.innerHTML = `<div class="kepala"><div><b>${e(t.judul)}</b><span>${e(t.siswa)}</span></div></div><div class="isi" style="max-width:760px"><div class="kartu">${kepala}
      ${t.cara === 'waktu' ? '<p class="pesan">Waktu habis. Yang dinilai adalah jawaban yang sudah tersimpan.' + (t.jenis === 'ketik' || t.bahas ? '' : ' Kalau gurumu menambah waktu, soalnya terbuka lagi di sini.') + '</p>' : t.cara === 'guru' ? '<p class="pesan">Kuis ditutup guru. Yang dinilai adalah jawaban yang sudah tersimpan.</p>' : ''}
      ${t.bahasNanti ? '<p class="redup">Pembahasan muncul di sini setelah gurumu menutup kuis.</p>' : ''}<div class="baris"><button class="tb" data-segar>${opsi.latihan ? 'Ulangi latihan' : t.bolehUlang ? 'Kerjakan lagi' : 'Perbarui'}</button>${opsi.pratinjau || opsi.latihan ? '' : '<button class="tb halus" data-selesai>Keluar</button>'}</div></div>
      ${t.bahas ? `<div class="kartu"><h2>Pembahasan</h2>${t.bahas.map((b, i) => `<div class="bahas"><div class="baris antara"><h3>Soal ${i + 1}</h3>${capHasil(b)}</div>${tinjau(b, st.gambar)}</div>`).join('')}</div>` : ''}</div>`;
    $('[data-segar]').onclick = async (ev) => { if (opsi.pratinjau) return layarKode(opsi.kode); if (t.bolehUlang) { const k = S.baca('sesi')?.kode; S.tulis('sesi', null); return layarKode(k); } ev.target.disabled = true; const r = await minta('s.muat', { token }); if (mati || st !== saya) return; if (r.ok) buka(token, r.data.tes); else { ev.target.disabled = false; ev.target.textContent = 'Belum tersambung, coba lagi'; } };
    // guru masih bisa menambah waktu untuk siswa ini: halaman melihatnya sendiri, tanpa menekan Perbarui
    if (!opsi.pratinjau && t.jenis !== 'ketik' && (t.cara === 'waktu' || t.cara === 'guru') && !t.bolehUlang) { let kali = 0; tanyaId = setInterval(async () => { if (document.hidden || mati || st !== saya) return; if (++kali > 120) return clearInterval(tanyaId); const r = await minta('s.jam', { token }); if (mati || st !== saya || !r.ok || r.data.selesai) return; clearInterval(tanyaId); const m = await minta('s.muat', { token }); if (mati || st !== saya || !m.ok) return; buka(token, m.data.tes); if (!m.data.tes.selesai) kabarWaktu('Gurumu menambah waktu. Silakan lanjut.'); }, 10000); }
    const k = $('[data-selesai]'); if (k) k.onclick = () => { const x = S.baca('sesi'); if (x) S.tulis('tadi', x); S.tulis('sesi', null); S.tulis('jawab', null); layarKode(); };
  }

  /** Kode QR kuis lain dipindai padahal perangkat ini masih menyimpan kuis sebelumnya. */
  async function gantiKuis(lama) {
    layarTunggu('Membuka kuis', 'Sebentar.'); const r = await minta('s.muat', { token: lama.token, ...tadiPergi(lama.token) }); if (mati) return;
    if (r.code === 'JARINGAN') { layarTunggu('Internet terputus.', 'Halaman ini mencoba lagi sendiri.'); setTimeout(() => { if (!mati) gantiKuis(lama); }, 4000); return; }
    if (!r.ok || r.data.tes.selesai) { S.tulis('sesi', null); return layarKode(opsi.kode); }
    akar.innerHTML = `<div class="isi sempit"><div class="kartu"><h2>Kuis sebelumnya belum dikumpulkan</h2><p>${e(r.data.tes.siswa)} masih mengerjakan <b>${e(r.data.tes.judul)}</b> di perangkat ini.</p><div class="baris"><button class="tb utama" data-lanjut>Lanjutkan kuis itu</button><button class="tb" data-baru>Buka kuis baru</button></div></div></div>`;
    $('[data-lanjut]').onclick = () => { st = { token: lama.token }; muat(); }; $('[data-baru]').onclick = () => { S.tulis('sesi', null); layarKode(opsi.kode); };
  }
  /** HP yang terkunci bisa menghentikan jam halaman; saat dibuka lagi, sisa waktu diambil dari server. */
  const terlihat = async () => {
    if (document.hidden) return void pergi(); if (mengerjakan()) jagaLayar(); if (st.tes?.awas && luar) await kembali();
    if (document.hidden || !st.akhir || st.kirim || st.terkunci || st.tes?.jenis === 'ketik') return; const saya = st, r = await minta('s.muat', { token: st.token }); if (mati || st !== saya || st.kirim || !r.ok) return;
    if (r.data.tes.selesai) sudahDikumpulkan(); else if (r.data.tes.terkunci) buka(st.token, r.data.tes); else aturAkhir(r.data.tes.sisaMs);
  };
  const sesi = S.baca('sesi'), daring = () => { if (st.jawab && !st.kirim) jadwalkan(0); };
  // di laptop, memakai jendela lain di sebelah kuis tidak menyembunyikan halaman, jadi kehilangan fokus ikut dihitung; di HP tidak (papan ketik dan cubit bisa memicunya)
  const kabur = () => { if (!diHP()) setTimeout(() => { if (!document.hasFocus?.() && !(document.activeElement?.tagName === 'IFRAME')) pergi(); }, 300); }, fokus = () => { kembali(); };
  const mundur = () => { if (!mengerjakan() && !st.terkunci) return; history.pushState({ kuis: 1 }, '', location.href); const z = [...akar.querySelectorAll('dialog')].pop(); if (z) return z.close(); if (!st.terkunci) dialog(akar, '<h2>Kuis masih berjalan</h2><p>Tombol kembali tidak dipakai selama kuis. Kalau sudah selesai, tekan Selesai Tes.</p><button class="tb utama lebar" data-batal>Lanjut mengerjakan</button>'); };
  const segarGambar = async () => { if (!st.token) return; const r = await minta('s.muat', { token: st.token }); if (r.ok && r.data.tes.gambar) Object.assign(st.gambar, r.data.tes.gambar); };
  const lepasZoom = pasangZoom(akar, () => st.gambar || {}, segarGambar);
  window.addEventListener('online', daring); document.addEventListener('visibilitychange', terlihat); window.addEventListener('pagehide', pergi); if (!opsi.pratinjau) { window.addEventListener('blur', kabur); window.addEventListener('focus', fokus); window.addEventListener('popstate', mundur); }
  if (sesi?.token && opsi.kode && sesi.kode !== opsi.kode.toUpperCase()) gantiKuis(sesi); else if (sesi?.token) { st = { token: sesi.token }; layarTunggu('Membuka kuis', 'Sebentar.'); muat(); } else layarKode(opsi.kode || '');
  return { hentikan() { mati = true; berhenti(); window.removeEventListener('online', daring); document.removeEventListener('visibilitychange', terlihat); window.removeEventListener('pagehide', pergi); window.removeEventListener('blur', kabur); window.removeEventListener('focus', fokus); window.removeEventListener('popstate', mundur); lepasLayar(); lepasZoom(); } };
}
