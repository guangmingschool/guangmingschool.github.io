// Menampilkan satu soal: dipakai halaman siswa, pratinjau, daftar soal guru, dan pembahasan, supaya yang dilihat guru sama dengan yang dilihat siswa.
import { e, angka } from './alat.js?v=analisis5';
import { LABEL_BS } from './soal.js?v=analisis5';
const H = 'ABCDEFGHIJKLMN';

// ---------- teks: pecahan {3/4}, pangkat m^{2}, tabel "a | b" ----------
const baris = (t) => e(t).replace(/\{\s*([^{}/|]{1,24}?)\s*\/\s*([^{}/|]{1,24}?)\s*\}/g, '<span class="pecahan"><span>$1</span><span class="per">/</span><span>$2</span></span>').replace(/\^\{([^{}]{1,12})\}/g, '<sup>$1</sup>');
const sel = (t) => t.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map((x) => x.trim());
/** Naskah soal menjadi bagian: { p: [baris, ...] } atau { tabel: [[sel, ...], ...] }. Dua baris atau lebih yang memakai garis tegak menjadi tabel. Dipakai layar dan lembar cetak. */
export function urai(teks) {
  const b = String(teks ?? '').split('\n'), out = []; let p = [];
  const tutup = () => { if (p.length) out.push({ p }); p = []; };
  for (let i = 0; i < b.length; i++) {
    let n = i; while (n < b.length && / \| |^\s*\|.*\|\s*$/.test(b[n]) && (n === i || sel(b[n]).length === sel(b[i]).length)) n++;
    if (n - i >= 2) { tutup(); out.push({ tabel: b.slice(i, n).filter((x) => !/^[\s|:-]+$/.test(x)).map(sel) }); i = n - 1; } else if (!b[i].trim()) tutup(); else p.push(b[i]);
  }
  tutup(); return out;
}
/** Teks soal menjadi HTML aman. */
export const kaya = (teks) => urai(teks).map((x) => (x.p ? '<p>' + x.p.map(baris).join('<br>') + '</p>' : '<div class="gulirsoal"><table class="tsoal">' + x.tabel.map((r, k) => '<tr>' + r.map((s) => (k ? `<td>${baris(s)}</td>` : `<th>${baris(s)}</th>`)).join('') + '</tr>').join('') + '</table></div>')).join('');
/** Satu baris, untuk pilihan jawaban. */
export const kayaPendek = (t) => baris(t).replace(/\n/g, '<br>');
export const polos = (t) => String(t ?? '').replace(/\{\s*([^{}/|]+)\/([^{}/|]+)\}/g, '$1/$2').replace(/\^\{([^{}]+)\}/g, '^$1').replace(/\s+/g, ' ').trim();

// ---------- gambar ----------
const foto = (g, url, alt) => `<button type="button" class="foto" data-zoom="${e(g)}" aria-label="Perbesar ${e(alt)}">${url ? `<img src="${e(url)}" alt="${e(alt)}">` : ''}<span class="fotogagal" ${url ? 'hidden' : ''}>Gambar belum terbuka. Ketuk untuk mencoba lagi.</span><span class="kaca" aria-hidden="true">Perbesar</span></button>`;
const fotoKecil = (g, url, alt) => `<span class="fotokecil">${url ? `<img src="${e(url)}" alt="${e(alt)}">` : '<span class="fotogagal">Gambar belum terbuka</span>'}<button type="button" class="kacakecil" data-zoom="${e(g)}" aria-label="Perbesar ${e(alt)}">Perbesar</button></span>`;
const isiPilihan = (o, gm, nama) => (o.t ? `<span class="tpil">${kayaPendek(o.t)}</span>` : '') + (o.g ? fotoKecil(o.g, gm[o.g], 'gambar ' + nama) : '');

/** Bacaan, gambar, dan pertanyaan. jawab = HTML tempat menjawab: di layar lebar bacaan dan gambar di kiri, pertanyaan dan jawaban di kanan; di HP berurutan ke bawah. */
export function kepalaSoal(q, gm = {}, jawab) {
  const g = (q.gambar || []).map((x, i) => foto(x, gm[x], 'gambar soal' + (q.gambar.length > 1 ? ' ' + (i + 1) : ''))).join('');
  const bacaan = q.bacaan ? `<div class="bacaan">${kaya(q.bacaan)}</div>` : '', blokGambar = g ? `<div class="fotobaris${q.gambarAtas ? ' atas' : ''}">${g}</div>` : '', tanya = `<div class="tanya">${kaya(q.teks)}</div>`;
  if (jawab === undefined) return bacaan + (q.gambarAtas ? blokGambar : '') + tanya + (q.gambarAtas ? '' : blokGambar);
  return bacaan || blokGambar ? `<div class="belah"><div class="kiri2">${bacaan}${blokGambar}</div><div class="kanan2">${tanya}${jawab}</div></div>` : tanya + jawab;
}
export const PETUNJUK = { pgk: 'Jawaban benar lebih dari satu. Pilih semua yang benar.', bsp: 'Tentukan jawaban untuk setiap pernyataan.', jodoh: 'Ketuk kotak di bawah tiap baris, lalu pilih pasangannya.', urut: 'Ketuk satu per satu, mulai dari yang pertama.' };
export const sudahDijawab = (q, j) => (q.tipe === 'isian' ? !!String(j ?? '').trim() : !Array.isArray(j) ? false : q.tipe === 'bsp' || q.tipe === 'jodoh' ? j.filter((x) => x !== null && x !== undefined).length === q.opsi.length : q.tipe === 'urut' ? j.length === q.opsi.length : j.length > 0);
export const mulaiDijawab = (q, j) => (Array.isArray(j) ? j.some((x) => x !== null && x !== undefined) : !!String(j ?? '').trim());

/** Huruf besar kecil dibedakan, sama seperti server: di soal huruf kapital "jawa Timur" dan "Jawa Timur" bukan jawaban yang sama.
 *  Dua pilihan yang isinya persis sama (naskah asli kadang begitu) dinilai sama, jadi ditampilkan sama juga. */
export const setara = (a, b) => !!a && !!b && (a.t || '').trim() === (b.t || '').trim() && (a.g || '') === (b.g || '');
export const kunciPilihan = (q) => q.opsi.filter((o) => q.kunci.some((k) => k === o.k || setara(o, q.opsi.find((x) => x.k === k)))).map((o) => o.k);
/** Tempat menjawab. */
export function htmlJawab(q, j, gm = {}, buka = -1) {
  if (q.tipe === 'isian') return `<label class="f" for="isian">Jawabanmu<input id="isian" data-isian autocomplete="off" autocorrect="off" spellcheck="false" maxlength="200" value="${e(j ?? '')}"></label>`;
  const p = PETUNJUK[q.tipe] ? `<p class="petunjuk">${PETUNJUK[q.tipe]}</p>` : '';
  if (q.tipe === 'bsp') { const L = LABEL_BS[q.label] || LABEL_BS.bs; return p + `<div class="pernyataan"><div class="prn judulprn" aria-hidden="true"><div>Pernyataan</div><div class="dwi"><span>${L[0]}</span><span>${L[1]}</span></div></div>${q.opsi.map((o, i) => `<div class="prn"><div>${isiPilihan(o, gm, 'pernyataan ' + (i + 1))}</div><div class="dwi" role="radiogroup" aria-label="Pernyataan ${i + 1}">${[1, 0].map((v) => `<button type="button" role="radio" aria-checked="${j?.[i] === v}" aria-label="${L[v ? 0 : 1]}" data-bs="${i}.${v}"><i></i></button>`).join('')}</div></div>`).join('')}</div>`; }
  if (q.tipe === 'jodoh') return p + `<div class="jodoh">${q.opsi.map((o, i) => {
    const y = j?.[i], pas = y === null || y === undefined ? null : q.pasangan[y];
    return `<div class="jd ${buka === i ? 'buka' : ''}"><div class="kiri">${isiPilihan(o, gm, 'baris ' + (i + 1))}</div><button type="button" class="kanan ${pas ? 'ada' : ''}" data-buka="${i}" aria-expanded="${buka === i}">${pas ? isiPilihan({ ...pas, g: null }, gm, '') + (pas.g ? `<img class="mini" src="${e(gm[pas.g] || '')}" alt="gambar pasangan">` : '') : 'Pilih pasangannya'}</button>
      ${buka === i ? `<div class="jdpil">${q.pasangan.map((x) => { const dipakai = (j || []).indexOf(x.k); return `<button type="button" data-pasang="${i}.${x.k}" class="${y === x.k ? 'on' : dipakai >= 0 ? 'terpakai' : ''}">${x.t ? kayaPendek(x.t) : ''}${x.g ? `<img src="${e(gm[x.g] || '')}" alt="gambar pilihan">` : ''}${dipakai >= 0 && dipakai !== i ? `<span class="kecil">dipakai baris ${dipakai + 1}</span>` : ''}</button>`; }).join('')}${pas ? `<button type="button" class="kosong" data-pasang="${i}.x">Kosongkan</button>` : ''}</div>` : ''}</div>`; }).join('')}</div>`;
  if (q.tipe === 'urut') { const u = j || []; return p + `<div class="urut">${q.opsi.map((o) => { const n = u.indexOf(o.k); return `<button type="button" data-urut="${o.k}" class="${n >= 0 ? 'on' : ''}"><b>${n >= 0 ? n + 1 : ''}</b><span>${isiPilihan(o, gm, 'langkah').replace(/<button[^>]*class="kacakecil"[\s\S]*?<\/button>/g, '')}</span></button>`; }).join('')}</div>${u.length ? '<button type="button" class="tb halus" data-urutulang>Ulangi dari awal</button>' : ''}`; }
  return p + `<div class="opsi ${q.opsi.some((o) => o.g) ? 'bergambar' : ''}">${q.opsi.map((o, i) => `<label><input type="${q.tipe === 'pgk' ? 'checkbox' : 'radio'}" name="opsi" value="${o.k}" ${(j || []).includes(o.k) ? 'checked' : ''}><b>${H[i]}</b><span class="isiopsi">${isiPilihan(o, gm, 'pilihan ' + H[i])}</span></label>`).join('')}</div>`;
}
/** Memasang tempat menjawab di el. ambil() = jawaban sekarang; ubah(jawaban, gambarUlangNomor). */
export function pasangJawab(el, q, ambil, ubah, gm = {}) {
  let buka = -1; const gambar = () => { el.innerHTML = htmlJawab(q, ambil(), gm, buka); };
  gambar();
  el.oninput = (ev) => { if ('isian' in ev.target.dataset) ubah(ev.target.value); else if (ev.target.name === 'opsi') ubah([...el.querySelectorAll('[name=opsi]:checked')].map((x) => Number(x.value))); };
  el.onclick = (ev) => {
    const b = ev.target.closest('button'); if (!b || b.dataset.zoom) return; const x = b.dataset, j = Array.isArray(ambil()) ? ambil().slice() : [];
    if (x.bs) { const [i, v] = x.bs.split('.').map(Number), a = q.opsi.map((_, n) => j[n] ?? null); a[i] = a[i] === v ? null : v; ubah(a); } else if (x.buka) buka = buka === Number(x.buka) ? -1 : Number(x.buka);
    else if (x.pasang) { const [i, v] = x.pasang.split('.'), a = q.opsi.map((_, n) => j[n] ?? null); if (v === 'x') a[i] = null; else { const lama = a.indexOf(Number(v)); if (lama >= 0) a[lama] = null; a[i] = Number(v); } const kosong = a.findIndex((y) => y === null); buka = v === 'x' ? Number(i) : kosong; ubah(a); } else if (x.urut) { const k = Number(x.urut), n = j.indexOf(k); ubah(n >= 0 ? j.slice(0, n) : [...j, k]); } else if ('urutulang' in x) ubah([]); else return;
    const f = document.activeElement?.shadowRoot?.activeElement || document.activeElement, tanda = f && el.contains(f) ? Object.entries(f.dataset)[0] : null; gambar(); if (tanda) el.querySelector(`[data-${tanda[0]}="${tanda[1]}"]`)?.focus?.({ preventScroll: true });
    if (buka >= 0 && (x.buka || x.pasang)) el.querySelector('.jd.buka')?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  };
}

/** Soal dengan kunci (dan jawaban siswa bila ada). q = hasil tinjauSoal di server. */
export function tinjau(q, gm = {}, { jawaban = true } = {}) {
  const j = q.jawab, tanda = (benar, pilih) => (benar ? '<span class="tnd ok">Kunci</span>' : '') + (jawaban && pilih ? `<span class="tnd ${benar ? 'ok' : 'err'}">Dijawab</span>` : ''); let isi = '';
  if (q.tipe === 'isian') isi = (jawaban ? `<p>Dijawab: <b>${j ? e(j) : 'tidak dijawab'}</b></p>` : '') + `<p>Kunci: <b>${q.kunci.map(e).join('</b> atau <b>')}</b></p>`;
  else if (q.tipe === 'bsp') { const L = LABEL_BS[q.label] || LABEL_BS.bs, n = (v) => (v === 1 ? L[0] : v === 0 ? L[1] : jawaban ? 'tidak dijawab' : 'belum ditentukan'); isi = `<ul class="tjwb">${q.opsi.map((o, i) => `<li class="${jawaban ? (j?.[i] === q.kunci[i] ? 'ok' : 'err') : ''}"><span class="grow">${isiPilihan(o, gm, 'pernyataan')}</span><span class="tnd ok">Kunci: ${n(q.kunci[i])}</span>${jawaban && j?.[i] !== q.kunci[i] ? `<span class="tnd err">Dijawab: ${n(j?.[i])}</span>` : ''}</li>`).join('')}</ul>`; }
  else if (q.tipe === 'jodoh') { const p = (k) => (k === null || k === undefined || !q.pasangan[k] ? 'tidak dijawab' : isiPilihan(q.pasangan[k], gm, 'pasangan')), sama = (i) => j?.[i] === q.kunci[i] || (j?.[i] >= 0 && q.pasangan[j[i]]?.t === q.pasangan[q.kunci[i]]?.t && q.pasangan[j[i]]?.g === q.pasangan[q.kunci[i]]?.g); isi = `<ul class="tjwb">${q.opsi.map((o, i) => `<li class="${jawaban ? (sama(i) ? 'ok' : 'err') : ''}"><span class="grow">${isiPilihan(o, gm, 'baris')}</span><span><b>${p(q.kunci[i])}</b></span>${jawaban && !sama(i) ? `<span class="tnd err">Dijawab: ${p(j?.[i])}</span>` : ''}</li>`).join('')}</ul>`; }
  else if (q.tipe === 'urut') { const o = (k) => q.opsi.find((x) => x.k === k); isi = `<ol class="tjwb">${q.kunci.map((k, i) => `<li class="${jawaban ? (j?.[i] === k ? 'ok' : 'err') : ''}"><b>${i + 1}.</b> <span class="grow">${isiPilihan(o(k), gm, 'langkah')}</span>${jawaban && j?.[i] !== k ? `<span class="tnd err">Dijawab: ${o(j?.[i]) ? isiPilihan(o(j[i]), gm, 'langkah') : 'tidak dijawab'}</span>` : ''}</li>`).join('')}</ol>`; }
  else isi = `<ul class="tjwb">${q.opsi.map((o, i) => { const k = kunciPilihan(q).includes(o.k), y = (j || []).includes(o.k); return `<li class="${k ? 'ok' : jawaban && y ? 'err' : ''}"><b>${H[i]}</b><span class="grow">${isiPilihan(o, gm, 'pilihan ' + H[i])}</span>${tanda(k, y)}</li>`; }).join('')}</ul>${jawaban && !(j || []).length ? '<p class="redup">Tidak dijawab.</p>' : ''}`;
  return kepalaSoal(q, gm) + isi + (q.bahas ? `<div class="pembahasan"><b>Pembahasan</b>${kaya(q.bahas)}</div>` : '');
}
export const capHasil = (q) => (q.benar ? '<span class="cap ok">Benar</span>' : q.bagian ? `<span class="cap wrn">Benar sebagian (${angka(Math.round(q.bagian * 100))}%)</span>` : `<span class="cap err">${mulaiDijawab(q, q.jawab) ? 'Salah' : 'Tidak dijawab'}</span>`);

// ---------- perbesar gambar ----------
/** Membuka gambar sebesar layar: cubit, geser, ketuk dua kali, roda tetikus, atau tombol + dan -. */
export function bukaZoom(akar, url, alt = 'gambar soal') {
  const d = document.createElement('dialog'); d.className = 'zoom'; d.setAttribute('aria-label', 'Gambar diperbesar');
  d.innerHTML = `<div class="zpanggung"><img src="${e(url)}" alt="${e(alt)}" draggable="false"></div><div class="zalat"><button type="button" data-z="-" aria-label="Perkecil">−</button><button type="button" data-z="+" aria-label="Perbesar">+</button><button type="button" data-z="x">Tutup</button></div>`;
  akar.append(d); d.addEventListener('close', () => d.remove()); d.showModal();
  const im = d.querySelector('img'), pg = d.querySelector('.zpanggung'); let s = 1, x = 0, y = 0, jari = new Map(), awal = null, ketuk = 0, bergerak = false;
  const batas = () => { const w = pg.clientWidth, h = pg.clientHeight, mx = Math.max(0, (im.clientWidth * s - w) / 2), my = Math.max(0, (im.clientHeight * s - h) / 2); x = Math.min(mx, Math.max(-mx, x)); y = Math.min(my, Math.max(-my, y)); };
  const pakai = () => { batas(); im.style.transform = `translate(${x}px,${y}px) scale(${s})`; pg.classList.toggle('besar', s > 1.01); };
  /** Perbesar ke titik (px, py) yang diukur dari tengah panggung. */
  const ke = (baru, px = 0, py = 0) => { baru = Math.min(8, Math.max(1, baru)); const r = baru / s; x = px - (px - x) * r; y = py - (py - y) * r; s = baru; pakai(); };
  const titik = (ev) => { const r = pg.getBoundingClientRect(); return [ev.clientX - r.left - r.width / 2, ev.clientY - r.top - r.height / 2]; };
  pg.onpointerdown = (ev) => { try { pg.setPointerCapture(ev.pointerId); } catch (_) { /* jari sudah lepas */ } jari.set(ev.pointerId, titik(ev)); bergerak = false; const a = [...jari.values()]; awal = { s, x, y, a, j: a.length > 1 ? Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) : 0 }; };
  pg.onpointermove = (ev) => {
    if (!jari.has(ev.pointerId) || !awal) return; jari.set(ev.pointerId, titik(ev)); const a = [...jari.values()];
    if (a.length > 1 && awal.j) { const jr = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), t0 = [(awal.a[0][0] + awal.a[1][0]) / 2, (awal.a[0][1] + awal.a[1][1]) / 2], t1 = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2], b = Math.min(8, Math.max(1, (awal.s * jr) / awal.j)), r = b / awal.s; s = b; x = t1[0] - (t0[0] - awal.x) * r; y = t1[1] - (t0[1] - awal.y) * r; bergerak = true; pakai(); } else if (a.length === 1 && awal.a.length === 1) { const dx = a[0][0] - awal.a[0][0], dy = a[0][1] - awal.a[0][1]; if (Math.hypot(dx, dy) > 6) bergerak = true; if (s > 1) { x = awal.x + dx; y = awal.y + dy; pakai(); } }
  };
  const lepas = (ev) => { jari.delete(ev.pointerId); const a = [...jari.values()]; awal = a.length ? { s, x, y, a, j: 0 } : null; if (ev.type === 'pointerup' && !bergerak && !a.length) { const kini = Date.now(); if (kini - ketuk < 350) { ketuk = 0; const [px, py] = titik(ev); ke(s > 1.5 ? 1 : 3, px, py); } else ketuk = kini; } };
  pg.onpointerup = lepas; pg.onpointercancel = lepas; pg.addEventListener('wheel', (ev) => { ev.preventDefault(); const [px, py] = titik(ev); ke(s * (ev.deltaY < 0 ? 1.2 : 1 / 1.2), px, py); }, { passive: false });
  d.querySelector('.zalat').onclick = (ev) => { const z = ev.target.closest('button')?.dataset.z; if (z === 'x') d.close(); else if (z) ke(s * (z === '+' ? 1.5 : 1 / 1.5)); };
  return d;
}
/** Sekali pasang di akar halaman: ketukan pada gambar membukanya, gambar yang gagal bisa dicoba lagi. muatUlang() memberi tautan baru. */
export function pasangZoom(akar, tautan, muatUlang) {
  const lepas = new AbortController(), x = { capture: true, signal: lepas.signal };
  akar.addEventListener('click', async (ev) => {
    const b = ev.target.closest?.('[data-zoom]'); if (!b) return; ev.preventDefault(); ev.stopPropagation(); const im = (b.classList.contains('foto') ? b : b.parentElement).querySelector('img');
    if (im && im.complete && im.naturalWidth !== 0 && !im.hidden) return void bukaZoom(akar, im.src, im.alt);
    await muatUlang?.(); const u = tautan()[b.dataset.zoom]; if (!u) return; const baru = im || document.createElement('img'); baru.hidden = false; baru.alt ||= 'gambar soal'; baru.src = u; if (!im) b.prepend(baru); b.querySelector('.fotogagal')?.toggleAttribute('hidden', true);
  }, x);
  akar.addEventListener('error', (ev) => { const im = ev.target; if (im?.tagName !== 'IMG') return; const f = im.closest('.foto'); if (f) { im.hidden = true; f.querySelector('.fotogagal').hidden = false; } }, x);
  return () => lepas.abort();
}
