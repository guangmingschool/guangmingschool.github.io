import { pasangLatihan } from './latihan.js?v=analisis4';
pasangLatihan(document.getElementById('app'));
new MutationObserver(() => { const x = document.getElementById('pin'); if (x && !x.value) x.value = '0000'; }).observe(document.getElementById('app'), { childList: true, subtree: true });   // hanya di versi coba, untuk melihat layarnya
