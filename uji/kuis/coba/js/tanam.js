// Menaruh halaman guru langsung di dalam website: tanpa jendela sendiri, satu gulungan halaman, warnanya mengikuti tema website.
// Shadow root memisahkan CSS kuis dari CSS website, jadi keduanya tidak saling mengubah.
import { pasangGuru } from './guru.js?v=analisis5';
const VERSI = new URL(import.meta.url).search;
export function tanam(wadah, panggil, opsi = {}) {
  const inang = document.createElement('div'), akar = inang.attachShadow({ mode: 'open' }), gaya = document.createElement('link'), kotak = document.createElement('div'), html = document.documentElement;
  gaya.rel = 'stylesheet'; gaya.href = new URL('../gaya.css', import.meta.url).href + VERSI; kotak.className = 'kuis tanam'; kotak.style.visibility = 'hidden';
  const tampil = () => { kotak.style.visibility = ''; }; gaya.onload = tampil; gaya.onerror = tampil; setTimeout(tampil, 3000);
  const tema = () => kotak.toggleAttribute('data-gelap', html.getAttribute('data-tema') === 'gelap'); tema(); const amati = new MutationObserver(tema); amati.observe(html, { attributes: true, attributeFilter: ['data-tema'] });
  akar.append(gaya, kotak); wadah.append(inang);
  const h = pasangGuru(kotak, panggil, { alamatSiswa: new URL('../', import.meta.url).href.split(/[?#]/)[0], ...opsi });
  return { ...h, hentikan() { amati.disconnect(); h.hentikan(); } };
}
