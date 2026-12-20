'use strict';
/* SortWise UI. All logic lives in sortwise-core.js (window.SortWise). */

const SW = window.SortWise;
const LOG_KEY = 'sortwise-log-v1';
const LANG_KEY = 'sortwise-lang';

const I18N = {
  id: {
    tagline: 'Pilah sampah rumah tangga, tanpa bingung.',
    searchHeading: 'Cari barang', searchLabel: 'Nama barang',
    searchPh: 'mis. botol plastik, baterai, kulit pisang…',
    all: 'Semua', catOrganik: 'Organik', catAnorganik: 'Daur Ulang', catB3: 'B3 Berbahaya', catResidu: 'Residu',
    noResults: 'Tidak ditemukan. Coba kata lain, misalnya “botol”, “kertas”, atau “baterai”.',
    prep: 'Cara menyiapkan', where: 'Buang / serahkan ke', impact: 'Estimasi dampak per item', tip: 'Tips anti-kontaminasi',
    qty: 'Jumlah', addLog: '+ Catat ke log minggu ini',
    dashHeading: 'Dashboard dampak (minggu ini)',
    statDiverted: 'teralihkan dari TPA', statCo2: 'CO₂e dihindari (est.)', statRate: 'tingkat pengalihan', statItems: 'item tercatat',
    logEmpty: 'Belum ada catatan. Pilih barang di atas lalu catat jumlahnya.',
    clearLog: 'Hapus semua catatan',
    labelsHeading: 'Label tempat sampah (siap cetak)',
    labelsHint: 'Tempel di wadah sampah rumah agar semua anggota keluarga konsisten memilah.',
    print: 'Cetak label',
    footer: 'SortWise — dibuat untuk Arbiter Hacks V1 (Rethinking Waste), 20 Des 2026. Estimasi CO₂e bersifat ilustratif (EPA WARM / IPCC).',
    results: function (n) { return n + ' barang ditemukan'; },
    logged: function (name, qty) { return 'Tercatat: ' + qty + ' × ' + name; },
    perItem: function (kg, co2, diverted) {
      return kg + ' kg per item · ' + (diverted ? co2 + ' kg CO₂e dihindari bila dialihkan' : 'tidak teralihkan (residu)');
    },
    remove: 'Hapus', days: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'],
  },
  en: {
    tagline: 'Sort household waste, without the confusion.',
    searchHeading: 'Find an item', searchLabel: 'Item name',
    searchPh: 'e.g. plastic bottle, battery, banana peel…',
    all: 'All', catOrganik: 'Organic', catAnorganik: 'Recyclable', catB3: 'Hazardous', catResidu: 'Residual',
    noResults: 'No match. Try another word, e.g. “bottle”, “paper”, or “battery”.',
    prep: 'How to prepare', where: 'Take it to', impact: 'Impact estimate per item', tip: 'Anti-contamination tip',
    qty: 'Quantity', addLog: '+ Log it for this week',
    dashHeading: 'Impact dashboard (this week)',
    statDiverted: 'diverted from landfill', statCo2: 'CO₂e avoided (est.)', statRate: 'diversion rate', statItems: 'items logged',
    logEmpty: 'No entries yet. Pick an item above and log its quantity.',
    clearLog: 'Clear all entries',
    labelsHeading: 'Bin labels (print-ready)',
    labelsHint: 'Stick these on your home bins so the whole family sorts consistently.',
    print: 'Print labels',
    footer: 'SortWise — built for Arbiter Hacks V1 (Rethinking Waste), 20 Dec 2026. CO₂e estimates are illustrative (EPA WARM / IPCC).',
    results: function (n) { return n + ' items found'; },
    logged: function (name, qty) { return 'Logged: ' + qty + ' × ' + name; },
    perItem: function (kg, co2, diverted) {
      return kg + ' kg per item · ' + (diverted ? co2 + ' kg CO₂e avoided if diverted' : 'not diverted (residual)');
    },
    remove: 'Remove', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  },
};

let lang = localStorage.getItem(LANG_KEY) || 'id';
let activeCat = 'all';
let selectedId = null;

const $ = function (id) { return document.getElementById(id); };

function loadLog() {
  try { return JSON.parse(localStorage.getItem(LOG_KEY)) || []; } catch (e) { return []; }
}
function saveLog(log) { localStorage.setItem(LOG_KEY, JSON.stringify(log)); }
function todayISO() {
  const d = new Date();
  const p = function (n) { return String(n).padStart(2, '0'); };
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
function itemName(item) { return lang === 'id' ? item.name_id : item.name_en; }
function catName(cat) { return lang === 'id' ? cat.name_id : cat.name_en; }

function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(function (el) {
    const key = el.getAttribute('data-i18n');
    if (I18N[lang][key]) el.textContent = I18N[lang][key];
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(function (el) {
    el.placeholder = I18N[lang][el.getAttribute('data-i18n-ph')] || '';
  });
  $('langToggle').textContent = lang === 'id' ? 'EN' : 'ID';
  renderResults();
  renderLabels();
  renderDashboard();
  if (selectedId) showDetail(selectedId);
}

function renderResults() {
  const q = $('searchInput').value;
  let items = SW.searchItems(q);
  if (activeCat !== 'all') items = items.filter(function (i) { return i.category === activeCat; });
  const ul = $('results');
  ul.innerHTML = '';
  items.forEach(function (item) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'result-btn';
    btn.style.borderLeftColor = SW.CATEGORIES[item.category].color;
    const main = document.createElement('span');
    main.textContent = itemName(item);
    const sub = document.createElement('span');
    sub.className = 'en';
    sub.textContent = (lang === 'id' ? item.name_en : item.name_id) + ' · ' + catName(SW.CATEGORIES[item.category]);
    btn.appendChild(main);
    btn.appendChild(sub);
    btn.addEventListener('click', function () { showDetail(item.id); });
    li.appendChild(btn);
    ul.appendChild(li);
  });
  $('resultCount').textContent = I18N[lang].results(items.length);
  $('noResults').classList.toggle('hidden', items.length > 0);
}

function showDetail(itemId) {
  const r = SW.classify(itemId);
  if (!r) return;
  selectedId = itemId;
  const item = r.item, cat = r.category;
  $('detail').classList.remove('hidden');
  $('detailName').textContent = itemName(item);
  $('detailEn').textContent = lang === 'id' ? item.name_en : item.name_id;
  const badge = $('detailBadge');
  badge.textContent = catName(cat);
  badge.style.background = cat.color;
  $('detailPrep').textContent = lang === 'id' ? item.prep_id : item.prep_en;
  $('detailWhere').textContent = lang === 'id' ? cat.destination_id : cat.destination_en;
  $('detailTip').textContent = lang === 'id' ? cat.tip_id : cat.tip_en;
  $('detailImpact').textContent = I18N[lang].perItem(item.kg, r.co2PerItem, r.diverted);
  $('logFeedback').textContent = '';
  $('detail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function renderDashboard() {
  const log = loadLog();
  const week = SW.weeklyDiverted(log, todayISO());
  const monday = week[0].date, sunday = week[6].date;
  const weekEntries = log.filter(function (e) { return e.date >= monday && e.date <= sunday; });
  const impact = SW.estimateImpact(weekEntries);
  $('statDiverted').textContent = impact.divertedKg + ' kg';
  $('statCo2').textContent = impact.co2AvoidedKg + ' kg';
  $('statRate').textContent = Math.round(impact.diversionRate * 100) + '%';
  $('statItems').textContent = impact.itemCount;

  const bars = $('weekBars');
  bars.innerHTML = '';
  const max = Math.max(0.001, Math.max.apply(null, week.map(function (d) { return d.divertedKg; })));
  week.forEach(function (d, i) {
    const wrap = document.createElement('div');
    wrap.className = 'bar-wrap';
    const val = document.createElement('span');
    val.className = 'bar-val';
    val.textContent = d.divertedKg > 0 ? d.divertedKg : '';
    const bar = document.createElement('div');
    bar.className = 'bar';
    bar.style.height = Math.max(3, (d.divertedKg / max) * 70) + 'px';
    bar.title = d.date + ': ' + d.divertedKg + ' kg';
    const day = document.createElement('span');
    day.className = 'bar-day';
    day.textContent = I18N[lang].days[i];
    wrap.appendChild(val); wrap.appendChild(bar); wrap.appendChild(day);
    bars.appendChild(wrap);
  });

  const list = $('logList');
  list.innerHTML = '';
  weekEntries.slice().reverse().forEach(function (e) {
    const item = SW.ITEMS.find(function (i) { return i.id === e.itemId; });
    if (!item) return;
    const li = document.createElement('li');
    const left = document.createElement('span');
    left.textContent = e.date + ' · ' + e.qty + ' × ' + itemName(item) + ' (' + Math.round(item.kg * e.qty * 1000) / 1000 + ' kg)';
    const rm = document.createElement('button');
    rm.type = 'button';
    rm.textContent = I18N[lang].remove;
    rm.addEventListener('click', function () {
      const all = loadLog();
      const idx = all.findIndex(function (x) { return x.itemId === e.itemId && x.date === e.date && x.qty === e.qty; });
      if (idx >= 0) all.splice(idx, 1);
      saveLog(all);
      renderDashboard();
    });
    li.appendChild(left); li.appendChild(rm);
    list.appendChild(li);
  });
  $('logEmpty').classList.toggle('hidden', weekEntries.length > 0);
}

function renderLabels() {
  const wrap = $('labels');
  wrap.innerHTML = '';
  Object.keys(SW.CATEGORIES).forEach(function (key) {
    const cat = SW.CATEGORIES[key];
    const examples = SW.ITEMS.filter(function (i) { return i.category === key; })
      .slice(0, 3).map(function (i) { return itemName(i); }).join(' · ');
    const card = document.createElement('div');
    card.className = 'label-card';
    card.style.borderColor = cat.color;
    const big = document.createElement('div');
    big.className = 'big';
    big.style.color = cat.color;
    big.textContent = catName(cat);
    const p = document.createElement('p');
    p.textContent = examples;
    const dest = document.createElement('p');
    dest.textContent = '→ ' + (lang === 'id' ? cat.destination_id : cat.destination_en);
    card.appendChild(big); card.appendChild(p); card.appendChild(dest);
    wrap.appendChild(card);
  });
}

$('searchInput').addEventListener('input', renderResults);
document.querySelectorAll('.chip').forEach(function (chip) {
  chip.addEventListener('click', function () {
    document.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('chip-active'); });
    chip.classList.add('chip-active');
    activeCat = chip.getAttribute('data-cat');
    renderResults();
  });
});
$('logForm').addEventListener('submit', function (ev) {
  ev.preventDefault();
  if (!selectedId) return;
  const qty = Math.max(1, Math.min(999, Number($('logQty').value) || 1));
  const log = loadLog();
  log.push({ itemId: selectedId, qty: qty, date: todayISO() });
  saveLog(log);
  const item = SW.ITEMS.find(function (i) { return i.id === selectedId; });
  $('logFeedback').textContent = I18N[lang].logged(itemName(item), qty);
  renderDashboard();
});
$('clearLog').addEventListener('click', function () { saveLog([]); renderDashboard(); });
$('printLabels').addEventListener('click', function () { window.print(); });
$('langToggle').addEventListener('click', function () {
  lang = lang === 'id' ? 'en' : 'id';
  localStorage.setItem(LANG_KEY, lang);
  applyLang();
});

applyLang();
