import { e, angka, jamTeks, kodeTeks, buatSimpanan, tanya } from './alat.js';
/** Halaman siswa. panggil(aksi, data) => {ok, data|error, code}; melempar galat bila jaringan putus. */
export function pasangSiswa(akar, panggil, opsi = {}) {
  const S = buatSimpanan(opsi.awalan || 'kuis_siswa_'); let st = {}, jamId = 0, simpanId = 0, mati = false;
  const $ = (q) => akar.querySelector(q), kini = () => performance.now();
  const berhenti = () => { clearInterval(jamId); clearTimeout(simpanId); jamId = 0; };
  const pesan = (t, jenis = 'salah') => { const p = $('#pesan'); if (p) { p.className = 'pesan ' + jenis; p.textContent = t; p.hidden = !t; } };
  /** Layar sentuh tanpa tetikus = HP atau tablet. */
  const diHP = () => !!window.matchMedia?.('(pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches;
  async function minta(aksi, data) { try { return await panggil(aksi, data); } catch (_) { return { ok: false, error: 'Internet terputus. Periksa Wi-Fi lalu coba lagi.', code: 'JARINGAN' }; } }

  function layarKode(awal, teks) {
    berhenti(); st = {};
    akar.innerHTML = `<div class="masuk"><div class="kepala"><div><h1>Kuis Guang Ming</h1><p>Masukkan kode yang ditulis gurumu di depan kelas.</p></div></div>
      <form class="isi sempit"><div class="kartu"><label class="f" for="kode">Kode kuis<input id="kode" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC 234" value="${e(awal || '')}"></label>
      <p id="pesan" class="pesan salah" role="alert" ${teks ? '' : 'hidden'}>${e(teks || '')}</p><button class="tb utama" style="justify-content:center">Lanjut</button></div></form></div>`;
    $('form').onsubmit = async (ev) => {
      ev.preventDefault(); const b = $('form button'); b.disabled = true; pesan('');
      const r = await minta('s.kode', { kode: $('#kode').value }); if (mati) return; b.disabled = false;
      if (r.ok) layarNama(r.data); else pesan(r.error);
    };
    if (!awal) $('#kode').focus?.(); else if (!teks) $('form button').click();
  }
  function layarNama(k) {
    const ketik = k.jenis === 'ketik';
    akar.innerHTML = `<div class="masuk"><div class="kepala"><div><h1>${e(k.judul)}</h1><p>${e(k.kelas)} · ${ketik ? 'mengetik selama ' + angka(k.durasi) + ' menit' : k.jumlah + ' soal · ' + angka(k.durasi) + ' menit'}</p></div></div>
      <form class="isi sempit"><div class="kartu">${k.tutup ? '<p class="pesan">Kuis ini sudah ditutup. Kamu masih bisa masuk untuk melihat hasilmu.</p>' : ''}
      <label class="f" for="nama">Namamu<select id="nama"><option value="">Pilih nama</option>${k.siswa.map((s) => `<option value="${e(s.id)}">${e(s.nama)}</option>`).join('')}</select></label>
      ${k.pin ? '<label class="f" for="pin">PIN 4 angka<input id="pin" inputmode="numeric" maxlength="4" autocomplete="off"></label>' : ''}
      ${k.petunjuk ? `<p class="kecil">${e(k.petunjuk)}</p>` : ''}
      ${ketik && !k.tutup && diHP() ? `<p class="pesan" data-hp>Tes ini mengukur mengetik 10 jari, jadi kerjakan di laptop. Buka <b>${e(location.host + location.pathname.replace(/\/$/, ''))}</b> di laptop, lalu ketik kode <b>${kodeTeks(k.kode)}</b>.</p>` : ''}
      <p id="pesan" class="pesan salah" role="alert" hidden></p><button class="tb utama" style="justify-content:center">${k.tutup ? 'Lihat hasil' : 'Mulai'}</button>
      <p class="kecil redup">${k.tutup ? '' : 'Waktu berjalan begitu kamu menekan Mulai.'}</p><button type="button" class="tb halus" data-ganti>Ganti kode</button></div></form></div>`;
    $('[data-ganti]').onclick = () => layarKode();
    $('form').onsubmit = async (ev) => {
      ev.preventDefault(); if (!$('#nama').value) return pesan('Pilih namamu dulu.'); if ($('[data-hp]') && !(await tanya(akar, 'Kerjakan di HP?', 'Hasil mengetik di HP tidak bisa dibandingkan dengan laptop. Kalau gurumu tidak menyuruh memakai HP, pindahlah ke laptop.', 'Tetap di HP'))) return; if (mati) return; const b = $('form button'); b.disabled = true; pesan('');
      const r = await minta('s.mulai', { kode: k.kode, siswa: $('#nama').value, pin: $('#pin')?.value }); if (mati) return; b.disabled = false;
      if (!r.ok) return pesan(r.error);
      S.tulis('sesi', { token: r.data.token, kode: k.kode }); buka(r.data.token, r.data.tes, true);
    };
  }
  /** Membuka tes dari server; jawaban yang lebih baru di laptop ini (belum sempat terkirim) dipakai. */
  function buka(token, tes, baru) {
    if (tes.selesai) return layarHasil(tes, token);
    const lokal = S.baca('jawab'), pakai = lokal && lokal.token === token && lokal.versi > tes.versi;
    st = { token, tes, jawab: pakai ? lokal.jawab : tes.jawaban || {}, versi: pakai ? lokal.versi : tes.versi, terkirim: tes.versi, ragu: (lokal?.token === token && lokal.ragu) || {}, akhir: kini() + tes.sisaMs, no: 0, gagal: 0 };
    if (tes.jenis === 'ketik') layarKetik(baru); else layarSoal();
    if (pakai) jadwalkan(0);
  }
  function catat() { st.versi++; S.tulis('jawab', { token: st.token, versi: st.versi, jawab: st.jawab, ragu: st.ragu }); status('Menyimpan'); jadwalkan(500); }
  function status(t) { const x = $('.simpan'); if (x) x.textContent = t; }
  function jadwalkan(ms) { clearTimeout(simpanId); simpanId = setTimeout(simpan, ms); }
  async function simpan() {
    if (st.kirim || st.sibuk || mati) return; if (st.versi <= st.terkirim) return status('Semua jawaban tersimpan'); const saya = st, v = st.versi; st.sibuk = true;
    const r = await minta('s.simpan', { token: st.token, versi: v, jawaban: st.jawab }); saya.sibuk = false; if (mati || st !== saya || st.kirim) return;
    if (r.ok && r.data.selesai) return muat();
    if (r.ok) { st.terkirim = r.data.versi; st.gagal = 0; st.akhir = kini() + r.data.sisaMs; if (st.versi > st.terkirim) jadwalkan(200); else status('Semua jawaban tersimpan'); return; }
    if (r.code === 'MASUK') return layarKode('', r.error);
    st.gagal++; status('Belum terkirim. Jawabanmu aman di perangkat ini'); jadwalkan(Math.min(15000, 1500 * 2 ** Math.min(st.gagal, 4)));
  }
  async function muat() { const r = await minta('s.muat', { token: st.token || S.baca('sesi')?.token }); if (mati) return; if (r.ok) buka(st.token || S.baca('sesi').token, r.data.tes); else if (r.code === 'JARINGAN') { layarTunggu('Internet terputus.', 'Jawabanmu aman di perangkat ini. Halaman ini mencoba lagi sendiri.'); setTimeout(() => { if (!mati) muat(); }, 4000); } else { S.tulis('sesi', null); layarKode('', r.error); } }
  function layarTunggu(j, t) { akar.innerHTML = `<div class="isi sempit"><div class="kartu"><h2>${e(j)}</h2><p>${e(t)}</p></div></div>`; }
  function detak(sisa) { const j = $('.jam'), s = sisa(); if (j) { j.textContent = jamTeks(s); j.classList.toggle('mepet', s < 60000 && !st.ketik); } if (s <= 0) kumpul(); }
  async function kumpul() {
    if (st.kirim) return; st.kirim = true; const ms = st.msKetik?.(); berhenti(); const saya = st; layarTunggu('Mengirim jawabanmu', 'Jangan tutup halaman ini.');
    for (let i = 0; !mati && st === saya; i++) {
      const r = await minta('s.kumpul', { token: st.token, versi: st.versi, jawaban: st.jawab, ms }); if (mati || st !== saya) return;
      if (r.ok) { S.tulis('jawab', null); return layarHasil(r.data.tes, st.token); }
      if (r.code === 'MASUK') return layarKode('', r.error);
      layarTunggu('Jawabanmu belum terkirim', 'Internet sedang terputus. Jawabanmu aman di perangkat ini dan dikirim sendiri begitu tersambung. Jangan tutup halaman ini.');
      await new Promise((k) => setTimeout(k, Math.min(10000, 2000 + 1000 * i)));
    }
  }

  const terjawab = (q) => { const x = st.jawab[q.id]; return Array.isArray(x) ? x.length > 0 : !!x && String(x).trim() !== ''; };
  function layarSoal() {
    const t = st.tes; st.no = Math.max(0, t.soal.findIndex((q) => !terjawab(q)));
    akar.innerHTML = `<div class="kepala lekat"><div><div><b>${e(t.judul)}</b><div class="simpan" role="status">Semua jawaban tersimpan</div></div><span class="jam" role="timer" aria-label="Sisa waktu"></span></div></div>
      <div class="isi"><div class="kerja"><section class="kartu" id="soal"></section><aside class="kartu"><h3>${e(t.siswa)}</h3><div class="nomor"></div><button class="tb utama" data-kumpul style="justify-content:center">Kumpulkan</button></aside></div></div>`;
    $('[data-kumpul]').onclick = async () => {
      const kosong = t.soal.map((q, i) => (terjawab(q) ? 0 : i + 1)).filter(Boolean), ragu = t.soal.map((q, i) => (st.ragu[q.id] ? i + 1 : 0)).filter(Boolean);
      if (await tanya(akar, 'Kumpulkan sekarang?', (kosong.length ? `<b>${kosong.length} soal belum dijawab:</b> nomor ${kosong.join(', ')}.<br>` : 'Semua soal sudah dijawab.<br>') + (ragu.length ? `Masih ragu di nomor ${ragu.join(', ')}.<br>` : '') + 'Setelah dikumpulkan, jawaban tidak bisa diubah.', 'Kumpulkan')) kumpul();
    };
    $('.nomor').onclick = (ev) => { const b = ev.target.closest('button'); if (b) { st.no = Number(b.dataset.i); gambarSoal(); } };
    gambarSoal(); jamId = setInterval(() => detak(() => st.akhir - kini()), 250); detak(() => st.akhir - kini());
  }
  function gambarNomor() { $('.nomor').innerHTML = st.tes.soal.map((q, i) => { const a = terjawab(q), r = st.ragu[q.id]; return `<button data-i="${i}" class="${r ? 'ragu' : a ? 'isi1' : ''} ${i === st.no ? 'kini' : ''}" aria-label="Soal ${i + 1}, ${r ? 'ragu-ragu' : a ? 'sudah dijawab' : 'belum dijawab'}">${i + 1}</button>`; }).join(''); }
  function gambarSoal() {
    const t = st.tes, q = t.soal[st.no], j = st.jawab[q.id], akhir = st.no === t.soal.length - 1;
    $('#soal').innerHTML = `<div class="baris antara"><h2>Soal ${st.no + 1} dari ${t.soal.length}</h2><label class="c"><input type="checkbox" id="ragu" ${st.ragu[q.id] ? 'checked' : ''}>Ragu-ragu</label></div><p class="tanya">${e(q.teks)}</p>
      ${q.tipe === 'isian' ? `<label class="f" for="isian">Jawabanmu<input id="isian" autocomplete="off" spellcheck="false" maxlength="200" value="${e(j || '')}"></label>`
        : (q.tipe === 'pgk' ? '<p class="redup kecil">Boleh lebih dari satu jawaban.</p>' : '') + `<div class="opsi">${q.opsi.map((o, i) => `<label><input type="${q.tipe === 'pgk' ? 'checkbox' : 'radio'}" name="opsi" value="${o.k}" ${(j || []).includes(o.k) ? 'checked' : ''}><b>${'ABCDEF'[i]}</b><span>${e(o.t)}</span></label>`).join('')}</div>`}
      <div class="baris antara"><button class="tb" data-geser="-1" ${st.no ? '' : 'disabled'}>Sebelumnya</button>${akhir ? '' : '<button class="tb utama" data-geser="1">Berikutnya</button>'}</div>`;
    const k = $('#soal');
    k.oninput = (ev) => {
      if (ev.target.id === 'ragu') { if (ev.target.checked) st.ragu[q.id] = 1; else delete st.ragu[q.id]; S.tulis('jawab', { token: st.token, versi: st.versi, jawab: st.jawab, ragu: st.ragu }); return gambarNomor(); }
      if (ev.target.id === 'isian') st.jawab[q.id] = ev.target.value; else st.jawab[q.id] = [...k.querySelectorAll('[name=opsi]:checked')].map((x) => Number(x.value));
      catat(); gambarNomor();
    };
    k.onclick = (ev) => { const g = ev.target.closest('[data-geser]'); if (g) { st.no += Number(g.dataset.geser); gambarSoal(); } };
    gambarNomor();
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
    for (const n of ['paste', 'drop']) area.addEventListener(n, (ev) => { ev.preventDefault(); pesan('Teks harus diketik, tidak bisa ditempel.', ''); });
    if (!baru) return jalan(Math.max(0, penuh + 6000 - t.sisaMs - 3000));
    let n = 3; jamId = setInterval(() => { if (--n > 0) { $('.hitung').textContent = n; return; } clearInterval(jamId); $('.hitung').hidden = true; akar.querySelector('label[for=ketikan]').hidden = false; jalan(0); }, 1000);
  }

  function layarHasil(t, token) {
    berhenti(); const h = t.hasil, saya = (st = { token, tes: t });
    const kepala = !h ? '<h1>Jawabanmu sudah terkumpul</h1><p>Hasilnya akan diberitahukan gurumu.</p>'
      : t.jenis === 'ketik' ? `<p class="redup">Kecepatanmu</p><p class="nilaibesar">${h.kpm}</p><p>kata per menit, akurasi ${h.akurasi}%</p>${h.dinilai ? `<p>${h.nilai === null ? 'Nilaimu keluar setelah guru menilai teknik mengetikmu.' : 'Nilai: <b>' + angka(h.nilai) + '</b>'}</p>` : ''}`
        : `<p class="redup">Nilaimu</p><p class="nilaibesar">${angka(h.nilai)}</p><p>${h.benar} dari ${h.jumlah} soal benar</p>`;
    akar.innerHTML = `<div class="kepala"><div><b>${e(t.judul)}</b><span>${e(t.siswa)}</span></div></div><div class="isi" style="max-width:760px"><div class="kartu">${kepala}
      ${t.cara === 'waktu' ? '<p class="pesan">Waktu habis. Yang dinilai adalah jawaban yang sudah tersimpan.</p>' : t.cara === 'guru' ? '<p class="pesan">Kuis ditutup guru. Yang dinilai adalah jawaban yang sudah tersimpan.</p>' : ''}
      ${t.bahasNanti ? '<p class="redup">Pembahasan muncul di sini setelah gurumu menutup kuis.</p>' : ''}<div class="baris"><button class="tb" data-segar>${t.bolehUlang ? 'Kerjakan lagi' : 'Perbarui'}</button><button class="tb halus" data-selesai>Keluar</button></div></div>
      ${t.bahas ? `<div class="kartu"><h2>Pembahasan</h2>${t.bahas.map((b, i) => `<div class="bahas"><div class="baris antara"><h3>Soal ${i + 1}</h3><span class="cap ${b.benar ? 'ok' : 'err'}">${b.benar ? 'Benar' : 'Belum tepat'}</span></div><p class="tanya" style="font-size:16px">${e(b.teks)}</p>${b.benar ? '' : `<p>Jawabanmu: ${b.jawabanmu ? e(b.jawabanmu) : 'tidak dijawab'}</p>`}<p>Kunci: <b>${e(b.kunci)}</b></p>${b.bahas ? `<p class="redup">${e(b.bahas)}</p>` : ''}</div>`).join('')}</div>` : ''}</div>`;
    $('[data-segar]').onclick = async (ev) => { if (t.bolehUlang) { const k = S.baca('sesi')?.kode; S.tulis('sesi', null); return layarKode(k); } ev.target.disabled = true; const r = await minta('s.muat', { token }); if (mati || st !== saya) return; if (r.ok) buka(token, r.data.tes); else { ev.target.disabled = false; ev.target.textContent = 'Belum tersambung, coba lagi'; } };
    $('[data-selesai]').onclick = () => { S.tulis('sesi', null); S.tulis('jawab', null); layarKode(); };
  }

  /** Kode QR kuis lain dipindai padahal perangkat ini masih menyimpan kuis sebelumnya. */
  async function gantiKuis(lama) {
    layarTunggu('Membuka kuis', 'Sebentar.'); const r = await minta('s.muat', { token: lama.token }); if (mati) return;
    if (r.code === 'JARINGAN') { layarTunggu('Internet terputus.', 'Halaman ini mencoba lagi sendiri.'); setTimeout(() => { if (!mati) gantiKuis(lama); }, 4000); return; }
    if (!r.ok || r.data.tes.selesai) { S.tulis('sesi', null); return layarKode(opsi.kode); }
    akar.innerHTML = `<div class="isi sempit"><div class="kartu"><h2>Kuis sebelumnya belum dikumpulkan</h2><p>${e(r.data.tes.siswa)} masih mengerjakan <b>${e(r.data.tes.judul)}</b> di perangkat ini.</p><div class="baris"><button class="tb utama" data-lanjut>Lanjutkan kuis itu</button><button class="tb" data-baru>Buka kuis baru</button></div></div></div>`;
    $('[data-lanjut]').onclick = () => { st = { token: lama.token }; muat(); }; $('[data-baru]').onclick = () => { S.tulis('sesi', null); layarKode(opsi.kode); };
  }
  /** HP yang terkunci bisa menghentikan jam halaman; saat dibuka lagi, sisa waktu diambil dari server. */
  const terlihat = async () => {
    if (document.hidden || !st.akhir || st.kirim || st.tes?.jenis === 'ketik') return; const saya = st, r = await minta('s.muat', { token: st.token }); if (mati || st !== saya || st.kirim || !r.ok) return;
    if (r.data.tes.selesai) buka(st.token, r.data.tes); else st.akhir = kini() + r.data.tes.sisaMs;
  };
  const sesi = S.baca('sesi'), daring = () => { if (st.jawab && !st.kirim) jadwalkan(0); };
  window.addEventListener('online', daring); document.addEventListener('visibilitychange', terlihat);
  if (sesi?.token && opsi.kode && sesi.kode !== opsi.kode.toUpperCase()) gantiKuis(sesi); else if (sesi?.token) { st = { token: sesi.token }; muat(); } else layarKode(opsi.kode || '');
  return { hentikan() { mati = true; berhenti(); window.removeEventListener('online', daring); document.removeEventListener('visibilitychange', terlihat); } };
}
