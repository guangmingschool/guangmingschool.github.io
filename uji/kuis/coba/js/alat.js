// Alat kecil bersama. Semua teks dari server lewat e() sebelum masuk HTML.
export const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const angka = (n) => (n === null || n === undefined ? '' : String(n).replace('.', ','));
export const jamTeks = (ms) => { const d = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(d / 60) + ':' + String(d % 60).padStart(2, '0'); };
/** 00:14:41 */
export const jamPanjang = (ms) => { const d = Math.max(0, Math.ceil(ms / 1000)), n = (x) => String(x).padStart(2, '0'); return n(Math.floor(d / 3600)) + ':' + n(Math.floor(d / 60) % 60) + ':' + n(d % 60); };
export const tgl = (s) => new Date(s).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const kodeTeks = (k) => k.slice(0, 3) + ' ' + k.slice(3);
export function buatSimpanan(awalan) {
  let s = null; try { s = window.localStorage; s.getItem('x'); } catch (_) { s = null; }
  return { baca: (k) => { try { return JSON.parse(s.getItem(awalan + k)); } catch (_) { return null; } }, tulis: (k, v) => { try { if (v === null) s.removeItem(awalan + k); else s.setItem(awalan + k, JSON.stringify(v)); } catch (_) { /* penyimpanan penuh atau dimatikan */ } } };
}
/** Dialog bawaan halaman. isi = HTML; mengembalikan elemen dialog. */
export function dialog(akar, isi) {
  const d = document.createElement('dialog'); d.innerHTML = '<div>' + isi + '</div>'; akar.append(d);
  d.addEventListener('close', () => d.remove()); d.addEventListener('click', (ev) => { if (ev.target.closest('[data-batal]')) d.close(); }); d.showModal(); return d;
}
/** hati = pilihan yang jarang benar: tombol amannya di depan dan yang langsung terpilih. */
export function tanya(akar, judul, teks, ya, tidak = 'Batal', hati = false) {
  return new Promise((ok) => {
    const d = dialog(akar, `<h2>${e(judul)}</h2><p>${teks}</p><div class="baris">${hati ? `<button class="tb utama" data-batal>${e(tidak)}</button><button class="tb" data-ya>${e(ya)}</button>` : `<button class="tb utama" data-ya>${e(ya)}</button><button class="tb" data-batal>${e(tidak)}</button>`}</div>`); let jawab = false;
    d.querySelector('[data-ya]').onclick = () => { jawab = true; d.close(); }; d.addEventListener('close', () => ok(jawab));
  });
}
export async function salin(teks, tombol) {
  const lama = tombol.textContent; let ok = false; try { await navigator.clipboard.writeText(teks); ok = true; } catch (_) { /* ditolak browser */ }
  if (ok) { tombol.textContent = 'Tersalin'; setTimeout(() => { tombol.textContent = lama; }, 1800); return; }
  const d = dialog(tombol.closest('[data-akar]') || document.body, '<h2>Salin teks ini</h2><textarea rows="10" readonly></textarea><div class="baris"><button class="tb" data-batal>Tutup</button></div>'), t = d.querySelector('textarea'); t.value = teks; t.select();
}
const ROMAWI = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
/** "SD 6" menjadi "Kelas VI", "SMP 1" menjadi "Kelas VII", sama dengan sebutan di website. */
export const namaKelas = (k) => { const m = /^(SD|SMP) (\d+)$/.exec(k || ''); return m ? 'Kelas ' + ROMAWI[Number(m[2]) + (m[1] === 'SMP' ? 6 : 0)] : String(k || ''); };
