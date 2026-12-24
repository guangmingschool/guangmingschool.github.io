// Cetakan kuis di kertas A4. Tiap halaman disusun sebagai daftar gambar (teks, garis, kotak, foto), lalu dipakai dua kali:
// ditampilkan di layar sebagai SVG dan ditulis ke PDF, jadi yang dilihat sama dengan yang dicetak. Tidak ada yang disimpan.
import { e, dialog } from './alat.js?v=analisis2';
export const HAL = [595.92, 842.88];   // A4 dalam pt, sama dengan cetakan rapor
const bl = (v) => Math.round(v * 100) / 100;
/** jsPDF: memakai yang sudah dimuat website, selain itu salinan di folder kuis sendiri. */
export function muatPdf() {
  if (window.jspdf?.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
  return new Promise((ok, gagal) => { const s = document.createElement('script'); s.src = new URL('./jspdf.umd.min.js', import.meta.url).href; s.onload = () => (window.jspdf?.jsPDF ? ok(window.jspdf.jsPDF) : gagal(new Error('Pembuat PDF tidak terbuka.'))); s.onerror = () => { s.remove(); gagal(new Error('Pembuat PDF belum bisa dimuat. Periksa internet lalu coba lagi.')); }; document.head.append(s); });
}
/** Lembar kosong: hal = [[gambar, ...], ...]. lebar() mengukur huruf dengan jsPDF. */
export function buatLembar(jsPDF, pasangHuruf) {
  const doc = new jsPDF({ unit: 'pt', format: HAL }); pasangHuruf?.(doc); const hal = [[]], L = { hal, tambah: () => { hal.push([]); }, catat: (x) => { hal[hal.length - 1].push(x); } };
  L.lebar = (t, uk, tebal, huruf) => { if (huruf) doc.setFont(huruf, 'normal'); else doc.setFont('helvetica', tebal ? 'bold' : 'normal'); doc.setFontSize(uk); return doc.getTextWidth(t); };
  /** Satu baris teks. o: { tebal, warna, rata: kiri|tengah|kanan, muat: lebar paling besar (huruf mengecil sampai muat) } */
  L.teks = (t, x, y, uk, o = {}) => { t = String(t); let w = L.lebar(t, uk, o.tebal); if (o.muat && w > o.muat) { uk = Math.max(5, (uk * o.muat) / w); while (t.length > 1 && (w = L.lebar(t, uk, o.tebal)) > o.muat + 0.01) t = t.replace(/(\.\.\.)?$/, '').slice(0, -1).trimEnd() + (uk > 5 ? '' : '...'); } L.catat({ j: 't', t, x: o.rata === 'tengah' ? x - w / 2 : o.rata === 'kanan' ? x - w : x, y, uk, w, tebal: !!o.tebal, warna: o.warna || '#000000' }); };
  L.garis = (x1, y1, x2, y2, o = {}) => L.catat({ j: 'g', x1, y1, x2, y2, tebal: o.tebal || 0.7, warna: o.warna || '#000000', putus: !!o.putus });
  L.kotak = (x, y, w, t, o = {}) => L.catat({ j: 'k', x, y, w, t, isi: o.isi || '', warna: o.warna || '', tebal: o.tebal || 0.7 });
  L.lingkaran = (x, y, r, o = {}) => L.catat({ j: 'l', x: x - r, y: y - r, w: 2 * r, t: 2 * r, warna: o.warna || '#000000', tebal: o.tebal || 0.7 });
  L.gambar = (url, x, y, w, t) => L.catat({ j: 'i', url, x, y, w, t });
  return L;
}
export const halSvg = (isi, label) => `<svg viewBox="0 0 ${HAL.join(' ')}" class="lembar" role="img" aria-label="${e(label)}">${isi.map((x) => (x.j === 't' ? `<text x="${bl(x.x)}" y="${bl(x.y)}" font-size="${bl(x.uk)}" font-family='${x.huruf ? x.huruf + ',' : ''}Arial,"Liberation Sans",Helvetica,sans-serif' fill="${x.warna}" ${x.tebal ? 'font-weight="700"' : ''} textLength="${bl(x.w)}" lengthAdjust="spacingAndGlyphs" xml:space="preserve">${e(x.t)}</text>`
  : x.j === 'g' ? `<line x1="${bl(x.x1)}" y1="${bl(x.y1)}" x2="${bl(x.x2)}" y2="${bl(x.y2)}" stroke="${x.warna}" stroke-width="${bl(x.tebal)}" ${x.putus ? 'stroke-dasharray="4 3"' : ''}/>`
  : x.j === 'k' ? `<rect x="${bl(x.x)}" y="${bl(x.y)}" width="${bl(x.w)}" height="${bl(x.t)}" fill="${x.isi || 'none'}" ${x.warna ? `stroke="${x.warna}" stroke-width="${bl(x.tebal)}"` : ''}/>`
  : x.j === 'l' ? `<circle cx="${bl(x.x + x.w / 2)}" cy="${bl(x.y + x.w / 2)}" r="${bl(x.w / 2)}" fill="none" stroke="${x.warna}" stroke-width="${bl(x.tebal)}"/>`
  : `<image href="${e(x.url)}" x="${bl(x.x)}" y="${bl(x.y)}" width="${bl(x.w)}" height="${bl(x.t)}" preserveAspectRatio="none"/>`)).join('')}</svg>`;
/** pasangHuruf(doc) diisi bila ada teks yang memakai huruf sendiri (x.huruf). */
export function tulisPdf(jsPDF, hal, pasangHuruf) {
  const doc = new jsPDF({ unit: 'pt', format: HAL, compress: true }); pasangHuruf?.(doc);
  hal.forEach((isi, n) => {
    if (n) doc.addPage(HAL);
    for (const x of isi) {
      if (x.j === 't') { if (x.huruf) doc.setFont(x.huruf, 'normal'); else doc.setFont('helvetica', x.tebal ? 'bold' : 'normal'); doc.setFontSize(x.uk); doc.setTextColor(x.warna); doc.text(x.t, x.x, x.y); }
      else if (x.j === 'g') { doc.setLineDashPattern(x.putus ? [4, 3] : [], 0); doc.setLineWidth(x.tebal); doc.setDrawColor(x.warna); doc.line(x.x1, x.y1, x.x2, x.y2); }
      else if (x.j === 'k') { doc.setLineDashPattern([], 0); if (x.isi) doc.setFillColor(x.isi); if (x.warna) { doc.setDrawColor(x.warna); doc.setLineWidth(x.tebal); } doc.rect(x.x, x.y, x.w, x.t, x.isi && x.warna ? 'FD' : x.isi ? 'F' : 'S'); }
      else if (x.j === 'l') { doc.setLineDashPattern([], 0); doc.setDrawColor(x.warna); doc.setLineWidth(x.tebal); doc.circle(x.x + x.w / 2, x.y + x.w / 2, x.w / 2, 'S'); }
      else doc.addImage(x.url, /^data:image\/png/i.test(x.url) ? 'PNG' : 'JPEG', x.x, x.y, x.w, x.t);
    }
  });
  return doc;
}
export function unduh(blob, nama) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama.replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/ +/g, ' ').trim(); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
/** Mencetak dari halaman utama, supaya hasilnya sama di dalam website (halaman lain disembunyikan selama mencetak). */
export function cetakHalaman(hal) {
  const k = document.createElement('div'), st = document.createElement('style'); k.className = 'cetakkuis'; k.innerHTML = hal.map((x) => `<div>${halSvg(x, '')}</div>`).join('');
  st.textContent = '.cetakkuis{display:none}@media print{@page{size:A4 portrait;margin:0}html,body{margin:0!important;padding:0!important;background:#fff!important}body>*{display:none!important}body>.cetakkuis{display:block!important}.cetakkuis>div{break-after:page;height:296mm;overflow:hidden}.cetakkuis>div:last-child{break-after:auto}.cetakkuis svg{display:block;width:210mm;height:auto}}';
  document.body.append(st, k); const beres = () => { k.remove(); st.remove(); window.removeEventListener('afterprint', beres); }; window.addEventListener('afterprint', beres); window.print();
}
/** Hasil cetak dilihat dulu: { judul, hal, nama berkas, ket } dengan tombol Cetak dan Unduh PDF. */
export function layarCetak(akar, jsPDF, { judul, hal, nama, ket = '', pasangHuruf }) {
  const d = dialog(akar, `<div class="baris antara"><h2>${e(judul)}</h2><button class="tb" data-batal>Tutup</button></div>${ket ? `<p>${ket}</p>` : ''}<div class="baris"><button class="tb utama" data-cetak>Cetak</button><button class="tb" data-pdf>Unduh PDF</button><span class="kecil redup">${hal.length} halaman A4</span></div><div class="kertas">${hal.map((x, i) => halSvg(x, 'Halaman ' + (i + 1))).join('')}</div>`); d.classList.add('lebar', 'cetakan');
  d.querySelector('[data-cetak]').onclick = () => { d.dataset.dipakai = 1; cetakHalaman(hal); }; d.querySelector('[data-pdf]').onclick = () => { d.dataset.dipakai = 1; unduh(tulisPdf(jsPDF, hal, pasangHuruf).output('blob'), nama + '.pdf'); };
  return d;
}

/** Huruf yang ada di huruf cetak PDF. Tanda di atas huruf dilepas (ć jadi c), aksara lain seperti Mandarin tidak ikut. */
export const hurufCetak = (t) => [...String(t)].map((h) => (/[\x20-\x7e\xa1-\xff]/.test(h) ? h : /[‘’]/.test(h) ? "'" : h.normalize('NFD').replace(/[^\x20-\x7e]/g, ''))).join('').replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').trim();
/** Kartu PIN: 16 kartu selembar (2 lajur, 8 baris) dengan garis potong. siswa = [{ nama, pin }]. */
export function kartuPin(jsPDF, { siswa, kelas, alamat }) {
  const L = buatLembar(jsPDF), kiri = 28, atas = 33, w = (HAL[0] - 2 * kiri) / 2, t = (HAL[1] - 2 * atas) / 8;
  for (let h = 0; h * 16 < siswa.length; h++) {
    if (h) L.tambah(); const isi = siswa.slice(h * 16, h * 16 + 16), brs = Math.ceil(isi.length / 2);
    L.teks('Potong di garis putus-putus', kiri, atas - 9, 8, { warna: '#666666' });
    isi.forEach((s, i) => {
      const x = kiri + (i % 2) * w, y = atas + Math.floor(i / 2) * t, m = 13, pin = [...String(s.pin)].join(' ');
      L.teks(hurufCetak(s.nama) || 'Nomor ' + (h * 16 + i + 1), x + m, y + 25, 13, { tebal: true, muat: w - 2 * m }); L.teks(kelas, x + m, y + 41, 10.5, { warna: '#333333' });
      L.teks('PIN', x + m, y + 68, 10.5, { warna: '#333333' }); L.teks(pin, x + m + 25, y + 70, 24, { tebal: true });
      L.teks('Kuis Guang Ming', x + w - m, y + 57, 8, { warna: '#555555', rata: 'kanan' }); L.teks(alamat, x + w - m, y + 69, 8.5, { rata: 'kanan', muat: w - 130 });
      L.teks('Untuk masuk pertama kali. Setelah itu kamu membuat PIN sendiri.', x + m, y + 86, 8, { warna: '#555555', muat: w - 2 * m });
    });
    const p = { putus: true, warna: '#888888', tebal: 0.6 }, bw = atas + brs * t;
    for (let b = 0; b <= brs; b++) L.garis(kiri, atas + b * t, kiri + 2 * w, atas + b * t, p);
    for (const c of [0, 1, 2]) L.garis(kiri + c * w, atas, kiri + c * w, bw, p);
  }
  return L.hal;
}
