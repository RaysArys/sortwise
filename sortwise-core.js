'use strict';
/*
 * SortWise core logic: dataset, classification, fuzzy search, impact math.
 * Works in the browser (window.SortWise) and in Node (module.exports).
 * All code written 2026-12-20 during the Arbiter Hacks V1 event window.
 */

const CATEGORIES = {
  organik: {
    id: 'organik',
    name_id: 'Organik',
    name_en: 'Organic',
    color: '#2e7d32',
    destination_id: 'Kompos rumahan / bank sampah organik / TPS3R',
    destination_en: 'Home compost / organic waste bank / TPS3R',
    tip_id: 'Pisahkan dari plastik dan minyak berlebih agar kompos tidak bau dan tidak terkontaminasi.',
    tip_en: 'Keep plastic and excess oil out so compost stays clean and low-odour.',
  },
  anorganik: {
    id: 'anorganik',
    name_id: 'Anorganik (Daur Ulang)',
    name_en: 'Recyclable',
    color: '#1565c0',
    destination_id: 'Bank sampah / lapak rongsok / TPS3R',
    destination_en: 'Waste bank (bank sampah) / scrap dealer / TPS3R',
    tip_id: 'Bilas dan keringkan. Barang basah atau berminyak ditolak bank sampah dan menurunkan nilai jual.',
    tip_en: 'Rinse and dry. Wet or greasy items are rejected by waste banks and lose resale value.',
  },
  b3: {
    id: 'b3',
    name_id: 'B3 (Berbahaya)',
    name_en: 'Hazardous (B3)',
    color: '#b71c1c',
    destination_id: 'Drop point e-waste / pengumpulan B3 DLH / apotek (obat)',
    destination_en: 'E-waste drop point / municipal hazardous-waste collection / pharmacy (medicine)',
    tip_id: 'Jangan dibakar, jangan dicampur sampah biasa. Simpan terpisah dalam wadah tertutup sampai diserahkan.',
    tip_en: 'Never burn or mix with regular waste. Store separately in a closed container until handover.',
  },
  residu: {
    id: 'residu',
    name_id: 'Residu',
    name_en: 'Residual',
    color: '#616161',
    destination_id: 'Tempat sampah residu -> TPA (kurangi pemakaian)',
    destination_en: 'Residual bin -> landfill (reduce use)',
    tip_id: 'Tidak bisa didaur ulang di tingkat rumah tangga. Strategi terbaik: kurangi dan ganti dengan alternatif pakai ulang.',
    tip_en: 'Not recyclable at household level. Best strategy: reduce and switch to reusable alternatives.',
  },
};

/*
 * Avoided-emission factors, kg CO2e avoided per kg diverted from landfill.
 * Conservative mid-range estimates consistent with US EPA WARM model
 * (recycling vs landfilling) and IPCC AR6 waste-sector guidance.
 * These are illustrative estimates, not certified carbon accounting.
 */
const CO2_FACTOR = {
  plastic: 1.5,
  paper: 3.0,
  glass: 0.3,
  aluminium: 9.0,
  steel: 1.8,
  organic: 0.5,
  ewaste: 2.0,
  textile: 3.0,
  hazardous: 0.0,
  residual: 0.0,
};

/* item: [id, name_id, name_en, aliases, category, material, kgPerItem, prep_id, prep_en] */
const RAW_ITEMS = [
  ['kulit-buah', 'Kulit buah', 'Fruit peels', 'kulit pisang kulit jeruk fruit peel banana peel', 'organik', 'organic', 0.08, 'Pisahkan dari plastik; potong kecil agar cepat terurai.', 'Separate from plastic; chop small to decompose faster.'],
  ['sisa-nasi', 'Sisa nasi & makanan', 'Leftover rice & food scraps', 'nasi sisa makanan food scraps leftover rice', 'organik', 'organic', 0.15, 'Tiriskan kuah/minyak berlebih sebelum masuk wadah organik.', 'Drain excess sauce/oil before adding to the organic bin.'],
  ['sayur-busuk', 'Sayur & buah busuk', 'Spoiled vegetables & fruit', 'sayuran busuk spoiled vegetables rotten fruit', 'organik', 'organic', 0.2, 'Langsung ke wadah organik tertutup agar tidak mengundang lalat.', 'Put straight into a closed organic bin to avoid flies.'],
  ['daun-kering', 'Daun kering & ranting', 'Dry leaves & twigs', 'daun ranting leaves twigs garden waste', 'organik', 'organic', 0.1, 'Kumpulkan terpisah; bagus sebagai bahan coklat kompos.', 'Collect separately; great as compost "brown" material.'],
  ['ampas-kopi', 'Ampas kopi & teh', 'Coffee grounds & tea leaves', 'kopi teh coffee grounds tea', 'organik', 'organic', 0.05, 'Keluarkan dari kantong teh plastik bila ada.', 'Remove from plastic tea bags if present.'],
  ['cangkang-telur', 'Cangkang telur', 'Eggshells', 'kulit telur eggshell egg shell', 'organik', 'organic', 0.01, 'Bilas sebentar, remukkan, campur ke kompos.', 'Rinse briefly, crush, and mix into compost.'],
  ['tulang-ikan', 'Tulang ikan & ayam', 'Fish & chicken bones', 'tulang bones fish bone chicken bone', 'organik', 'organic', 0.05, 'Masuk organik tertutup; jangan untuk kompos terbuka karena bau.', 'Use a closed organic bin; avoid open compost due to odour.'],
  ['kertas-tisu-bekas', 'Tisu bekas pakai', 'Used tissue', 'tisu tissue napkin', 'organik', 'organic', 0.01, 'Tisu bekas tidak didaur ulang; masuk organik bila tidak kena bahan kimia.', 'Used tissue is not recycled; organic if free of chemicals.'],
  ['botol-pet', 'Botol plastik PET (air mineral)', 'PET plastic bottle', 'botol plastik botol aqua plastic bottle pet bottle', 'anorganik', 'plastic', 0.03, 'Kosongkan, bilas, remas/pipihkan, tutup kembali.', 'Empty, rinse, flatten, and recap.'],
  ['gelas-plastik', 'Gelas plastik minuman', 'Plastic drink cup', 'gelas plastik cup plastik plastic cup', 'anorganik', 'plastic', 0.015, 'Buang sisa minuman & es, bilas, tumpuk rapi.', 'Discard leftover drink/ice, rinse, and stack.'],
  ['botol-hdpe', 'Botol deterjen/sampo (HDPE)', 'Detergent/shampoo bottle (HDPE)', 'botol sampo botol deterjen shampoo bottle detergent', 'anorganik', 'plastic', 0.05, 'Bilas sampai tidak berbusa, keringkan.', 'Rinse until no foam remains, then dry.'],
  ['kantong-kresek', 'Kantong kresek', 'Plastic bag', 'kresek plastik kantong plastic bag', 'anorganik', 'plastic', 0.01, 'Kumpulkan kering & bersih; banyak bank sampah menerima kresek bersih.', 'Collect clean and dry; many waste banks accept clean bags.'],
  ['kemasan-sachet', 'Kemasan sachet (multilayer)', 'Sachet packaging (multilayer)', 'sachet bungkus kopi sachet packaging', 'residu', 'residual', 0.005, 'Multilayer tidak didaur ulang rumah tangga; masuk residu, kurangi pemakaian.', 'Multilayer film is not household-recyclable; residual bin, reduce use.'],
  ['styrofoam', 'Styrofoam / gabus', 'Styrofoam', 'styrofoam gabus foam', 'residu', 'residual', 0.01, 'Bersihkan sisa makanan lalu residu; hindari membeli makanan berstyrofoam.', 'Clean off food residue, then residual; avoid styrofoam food packaging.'],
  ['kardus', 'Kardus bekas', 'Cardboard box', 'kardus karton cardboard box', 'anorganik', 'paper', 0.3, 'Lepas lakban & staples, lipat rata, jaga tetap kering.', 'Remove tape/staples, flatten, keep dry.'],
  ['kertas-hvs', 'Kertas HVS / koran / majalah', 'Paper / newspaper / magazine', 'kertas koran majalah paper newspaper magazine', 'anorganik', 'paper', 0.05, 'Pisahkan dari kertas basah/berminyak; ikat rapi.', 'Keep away from wet/greasy paper; bundle neatly.'],
  ['kertas-nasi', 'Kertas nasi / kertas minyak', 'Waxed food paper', 'kertas nasi kertas minyak wax paper', 'residu', 'residual', 0.01, 'Lapisan lilin/minyak membuat tidak bisa didaur ulang; residu.', 'Wax/grease coating blocks recycling; residual bin.'],
  ['kaleng-minuman', 'Kaleng minuman (aluminium)', 'Aluminium drink can', 'kaleng soda kaleng aluminium can soda can', 'anorganik', 'aluminium', 0.015, 'Bilas, remas/pipihkan untuk hemat ruang.', 'Rinse and crush to save space.'],
  ['kaleng-sarden', 'Kaleng makanan (seng/steel)', 'Food can (tin/steel)', 'kaleng sarden kaleng makanan tin can food can', 'anorganik', 'steel', 0.05, 'Bilas sisa makanan, tekan tutup ke dalam agar tidak melukai.', 'Rinse food residue; press the lid inward to avoid cuts.'],
  ['botol-kaca', 'Botol kaca', 'Glass bottle', 'botol kaca botol sirup glass bottle', 'anorganik', 'glass', 0.3, 'Bilas; pisahkan per warna bila bank sampah meminta.', 'Rinse; sort by colour if your waste bank asks.'],
  ['pecahan-kaca', 'Pecahan kaca', 'Broken glass', 'kaca pecah broken glass shards', 'b3', 'hazardous', 0.1, 'Bungkus tebal dengan koran/kardus, beri label "kaca pecah", serahkan terpisah.', 'Wrap thickly in newspaper/cardboard, label "broken glass", hand over separately.'],
  ['baterai', 'Baterai bekas (AA/AAA/kancing)', 'Used batteries', 'baterai battery aa aaa', 'b3', 'hazardous', 0.03, 'Jangan dibuang ke sampah biasa; kumpulkan di wadah tertutup, serahkan ke drop point B3/e-waste.', 'Never bin with regular waste; collect in a closed container for B3/e-waste drop-off.'],
  ['baterai-hp', 'Baterai HP / lithium', 'Phone / lithium battery', 'baterai hp baterai lithium lithium battery phone battery', 'b3', 'ewaste', 0.05, 'Jangan ditusuk/dibakar; serahkan ke drop point e-waste atau service center.', 'Do not puncture or burn; hand to an e-waste drop point or service centre.'],
  ['lampu-neon', 'Lampu neon / TL', 'Fluorescent lamp', 'lampu neon lampu tl fluorescent lamp', 'b3', 'hazardous', 0.1, 'Mengandung merkuri; bungkus agar tidak pecah, serahkan ke pengumpulan B3.', 'Contains mercury; wrap to prevent breakage, hand to hazardous collection.'],
  ['lampu-led', 'Lampu LED rusak', 'Broken LED lamp', 'lampu led led lamp bulb', 'b3', 'ewaste', 0.05, 'Termasuk e-waste; serahkan ke drop point e-waste.', 'E-waste; hand to an e-waste drop point.'],
  ['hp-rusak', 'HP / elektronik rusak', 'Broken phone / electronics', 'hp rusak elektronik e-waste phone electronics gadget', 'b3', 'ewaste', 0.2, 'Hapus data pribadi, lepas baterai bila bisa, serahkan ke drop point e-waste.', 'Wipe personal data, remove battery if possible, hand to e-waste drop point.'],
  ['kabel', 'Kabel & charger rusak', 'Broken cables & chargers', 'kabel charger cable charger', 'b3', 'ewaste', 0.05, 'Gulung rapi; e-waste bernilai karena tembaga di dalamnya.', 'Coil neatly; e-waste has value from its copper.'],
  ['obat-kedaluwarsa', 'Obat kedaluwarsa', 'Expired medicine', 'obat expired medicine pills', 'b3', 'hazardous', 0.02, 'Jangan dibuang ke toilet/sampah; kembalikan ke apotek/puskesmas.', 'Do not flush or bin; return to a pharmacy or health centre.'],
  ['cat-kaleng', 'Kaleng cat & thinner', 'Paint & thinner cans', 'cat thinner paint can solvent', 'b3', 'hazardous', 0.2, 'Tutup rapat, jangan dibakar; serahkan ke pengumpulan B3 DLH.', 'Seal tightly, never burn; hand to municipal hazardous collection.'],
  ['minyak-jelantah', 'Minyak jelantah', 'Used cooking oil', 'jelantah minyak goreng used cooking oil', 'b3', 'hazardous', 0.5, 'Saring, simpan di botol tertutup; banyak bank sampah menerima jelantah untuk biodiesel/sabun.', 'Filter and store in a sealed bottle; many waste banks accept it for biodiesel/soap.'],
  ['popok', 'Popok sekali pakai', 'Disposable diaper', 'popok diaper pampers', 'residu', 'residual', 0.1, 'Gulung rapat dalam kantong tertutup; residu. Pertimbangkan popok kain.', 'Roll tightly in a sealed bag; residual. Consider cloth diapers.'],
  ['pembalut', 'Pembalut sekali pakai', 'Sanitary pad', 'pembalut sanitary pad', 'residu', 'residual', 0.03, 'Bungkus rapat, residu. Alternatif: pembalut kain/menstrual cup.', 'Wrap securely, residual. Alternatives: cloth pads/menstrual cup.'],
  ['masker', 'Masker sekali pakai', 'Disposable mask', 'masker mask face mask', 'residu', 'residual', 0.005, 'Gunting tali telinga agar tidak menjerat hewan, lalu residu.', 'Cut ear loops so wildlife is not trapped, then residual.'],
  ['puntung-rokok', 'Puntung rokok', 'Cigarette butt', 'puntung rokok cigarette butt', 'residu', 'residual', 0.001, 'Pastikan padam; residu. Jangan buang ke selokan.', 'Make sure it is out; residual. Never throw into drains.'],
  ['tekstil', 'Pakaian bekas layak pakai', 'Wearable used clothing', 'baju bekas pakaian clothes clothing', 'anorganik', 'textile', 0.3, 'Cuci bersih; donasikan atau jual ke bank sampah tekstil/thrift.', 'Wash clean; donate or sell via textile waste bank/thrift.'],
  ['tekstil-rusak', 'Kain perca / pakaian rusak', 'Rags / damaged clothing', 'kain perca lap rags damaged clothes', 'anorganik', 'textile', 0.2, 'Jadikan lap, atau serahkan ke bank sampah tekstil untuk daur ulang serat.', 'Use as cleaning rags, or hand to textile recycling.'],
  ['sepatu', 'Sepatu & sandal rusak', 'Damaged shoes & sandals', 'sepatu sandal shoes sandals', 'residu', 'residual', 0.4, 'Campuran material sulit didaur ulang; perbaiki bila bisa, sisanya residu.', 'Mixed materials are hard to recycle; repair if possible, else residual.'],
  ['mainan-plastik', 'Mainan plastik rusak', 'Broken plastic toy', 'mainan toy plastic toy', 'anorganik', 'plastic', 0.1, 'Lepas baterai (B3) bila ada; plastik keras diterima sebagian bank sampah.', 'Remove batteries (hazardous) if any; hard plastic accepted by some waste banks.'],
  ['ember-plastik', 'Ember/baskom plastik rusak', 'Broken plastic bucket/basin', 'ember baskom bucket basin', 'anorganik', 'plastic', 0.3, 'Plastik keras bernilai di bank sampah; bersihkan dulu.', 'Hard plastic has waste-bank value; clean it first.'],
  ['sedotan', 'Sedotan plastik', 'Plastic straw', 'sedotan straw', 'residu', 'residual', 0.001, 'Terlalu kecil untuk didaur ulang; residu. Ganti sedotan pakai ulang.', 'Too small to recycle; residual. Switch to reusable straws.'],
  ['sendok-plastik', 'Sendok/garpu plastik', 'Plastic cutlery', 'sendok plastik garpu plastik cutlery', 'residu', 'residual', 0.005, 'Umumnya residu; bawa alat makan sendiri saat jajan.', 'Usually residual; carry your own cutlery when eating out.'],
  ['bungkus-mie', 'Bungkus mie instan', 'Instant noodle wrapper', 'bungkus mie mie instan noodle wrapper', 'residu', 'residual', 0.005, 'Film multilayer; residu. Beberapa komunitas mengolah jadi ecobrick.', 'Multilayer film; residual. Some communities turn it into ecobricks.'],
  ['tetrapak', 'Kemasan susu/jus (Tetra Pak)', 'Milk/juice carton (Tetra Pak)', 'tetra pak susu kotak milk carton juice carton', 'anorganik', 'paper', 0.03, 'Bilas, pipihkan; diterima bank sampah tertentu untuk daur ulang khusus.', 'Rinse and flatten; accepted by some waste banks for special recycling.'],
  ['tutup-botol', 'Tutup botol plastik', 'Plastic bottle cap', 'tutup botol bottle cap', 'anorganik', 'plastic', 0.002, 'Kumpulkan terpisah; bernilai sebagai plastik keras.', 'Collect separately; valuable as hard plastic.'],
  ['galon', 'Galon air rusak', 'Damaged water gallon jug', 'galon gallon water jug', 'anorganik', 'plastic', 0.7, 'Kembalikan ke agen/depo; plastik PC bernilai tinggi.', 'Return to the depot/agent; PC plastic is high value.'],
  ['ban', 'Ban bekas', 'Used tyre', 'ban tyre tire', 'anorganik', 'residual', 5.0, 'Serahkan ke bengkel/lapak ban; diolah jadi kerajinan/bahan bakar alternatif.', 'Hand to a tyre shop/dealer; processed into crafts/alternative fuel.'],
  ['oli-bekas', 'Oli bekas', 'Used motor oil', 'oli oil motor oil', 'b3', 'hazardous', 1.0, 'Simpan di wadah tertutup; serahkan ke bengkel resmi, jangan buang ke tanah/selokan.', 'Store sealed; hand to an authorised workshop, never pour on soil/drains.'],
  ['aerosol', 'Kaleng aerosol (semprot)', 'Aerosol spray can', 'aerosol semprot spray can', 'b3', 'hazardous', 0.05, 'Pastikan kosong, jangan ditusuk/dibakar; serahkan bersama B3.', 'Ensure empty, never puncture/burn; hand over with hazardous waste.'],
  ['kosmetik', 'Kemasan kosmetik & skincare', 'Cosmetic & skincare packaging', 'kosmetik skincare makeup cosmetic', 'anorganik', 'plastic', 0.03, 'Bilas sisa produk; botol plastik/kaca diterima bank sampah.', 'Rinse product residue; plastic/glass bottles accepted by waste banks.'],
  ['sikat-gigi', 'Sikat gigi bekas', 'Used toothbrush', 'sikat gigi toothbrush', 'residu', 'residual', 0.01, 'Campuran plastik-karet; residu. Program daur ulang khusus di sebagian kota.', 'Mixed plastic-rubber; residual. Special take-back programmes exist in some cities.'],
  ['pecahan-keramik', 'Pecahan keramik/gelas', 'Broken ceramic/glassware', 'keramik gelas pecah ceramic mug', 'residu', 'residual', 0.2, 'Bungkus aman agar tidak melukai petugas; residu.', 'Wrap safely to protect waste workers; residual.'],
  ['kayu', 'Potongan kayu', 'Wood offcuts', 'kayu wood timber', 'anorganik', 'organic', 0.5, 'Kayu bersih bisa dipakai ulang/kerajinan; kayu berlapis cat masuk residu.', 'Clean wood can be reused/crafted; painted wood is residual.'],
  ['besi', 'Besi & logam bekas', 'Scrap iron & metal', 'besi logam scrap metal iron', 'anorganik', 'steel', 1.0, 'Bernilai tinggi di lapak rongsok; pisahkan dari material lain.', 'High value at scrap dealers; keep separate from other materials.'],
  ['aluminium-foil', 'Aluminium foil bersih', 'Clean aluminium foil', 'foil aluminium foil', 'anorganik', 'aluminium', 0.005, 'Bersihkan sisa makanan, remas jadi bola; foil kotor masuk residu.', 'Clean food residue and ball it up; dirty foil is residual.'],
  ['buku', 'Buku & kertas tebal bekas', 'Used books & thick paper', 'buku book books', 'anorganik', 'paper', 0.4, 'Donasikan bila layak baca; sisanya daur ulang kertas.', 'Donate if readable; otherwise paper recycling.'],
  ['plastik-mika', 'Plastik mika kemasan', 'PET clamshell packaging', 'mika clamshell kemasan plastik', 'anorganik', 'plastic', 0.02, 'Bilas dan keringkan; diterima sebagian bank sampah sebagai PET.', 'Rinse and dry; accepted by some waste banks as PET.'],
  ['daun-pisang', 'Daun pisang pembungkus', 'Banana leaf wrapper', 'daun pisang banana leaf', 'organik', 'organic', 0.02, 'Organik murni; komposkan bersama sisa makanan.', 'Pure organic; compost with food scraps.'],
  ['sabut-kelapa', 'Sabut & tempurung kelapa', 'Coconut husk & shell', 'kelapa sabut tempurung coconut', 'organik', 'organic', 0.15, 'Bahan kompos coklat yang baik; tempurung bisa jadi arang/kerajinan.', 'Good compost brown; shells can become charcoal/crafts.'],
  ['styrofoam-makanan', 'Wadah makanan styrofoam', 'Styrofoam food container', 'wadah styrofoam food container foam box', 'residu', 'residual', 0.015, 'Residu; bawa wadah sendiri saat membeli makanan.', 'Residual; bring your own container when buying food.'],
  ['plastik-bubble', 'Bubble wrap', 'Bubble wrap', 'bubble wrap plastik gelembung', 'anorganik', 'plastic', 0.01, 'Pakai ulang untuk pengiriman; bersih & kering bisa ke bank sampah.', 'Reuse for shipping; clean/dry pieces can go to a waste bank.'],
  ['kardus-susu', 'Dus & karton kemasan', 'Carton packaging', 'dus karton carton packaging box', 'anorganik', 'paper', 0.1, 'Pipihkan, jaga kering; nilai bagus di bank sampah.', 'Flatten and keep dry; good waste-bank value.'],
  ['permen-karet', 'Permen karet bekas', 'Used chewing gum', 'permen karet chewing gum', 'residu', 'residual', 0.001, 'Bungkus kertas, residu; jangan tempel sembarangan.', 'Wrap in paper, residual; do not stick it anywhere.'],
  ['jarum-suntik', 'Jarum suntik bekas', 'Used syringe', 'jarum suntik syringe needle', 'b3', 'hazardous', 0.01, 'Masukkan ke wadah keras tertutup (safety box); serahkan ke faskes.', 'Place in a rigid sealed container (safety box); hand to a health facility.'],
];

const ITEMS = RAW_ITEMS.map(function (r) {
  return {
    id: r[0], name_id: r[1], name_en: r[2], aliases: r[3],
    category: r[4], material: r[5], kg: r[6], prep_id: r[7], prep_en: r[8],
  };
});

function normalize(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}

function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  const dp = [];
  for (let i = 0; i <= m; i++) dp.push([i]);
  for (let j = 1; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[m][n];
}

function tokenScore(qTok, hayTokens) {
  let best = 0;
  for (const t of hayTokens) {
    if (t === qTok) return 3;
    if (t.startsWith(qTok) || qTok.startsWith(t)) best = Math.max(best, 2);
    else if (t.includes(qTok)) best = Math.max(best, 1.5);
    else if (qTok.length >= 4 && levenshtein(qTok, t) <= 2) best = Math.max(best, 1);
  }
  return best;
}

function searchItems(query, items) {
  const list = items || ITEMS;
  const q = normalize(query);
  if (!q) return list.slice();
  const qToks = q.split(' ');
  const scored = [];
  for (const item of list) {
    const hay = normalize(item.name_id + ' ' + item.name_en + ' ' + item.aliases + ' ' + item.id.replace(/-/g, ' '));
    const hayToks = hay.split(' ');
    let score = 0;
    let matched = 0;
    for (const qt of qToks) {
      const s = tokenScore(qt, hayToks);
      if (s > 0) matched++;
      score += s;
    }
    if (matched === qToks.length && score > 0) scored.push({ item: item, score: score });
  }
  scored.sort(function (a, b) { return b.score - a.score; });
  return scored.map(function (s) { return s.item; });
}

function classify(itemId, items) {
  const list = items || ITEMS;
  const item = list.find(function (i) { return i.id === itemId; });
  if (!item) return null;
  const cat = CATEGORIES[item.category];
  return {
    item: item,
    category: cat,
    co2PerItem: round3(item.kg * (CO2_FACTOR[item.material] || 0)),
    diverted: item.category !== 'residu',
  };
}

function round3(x) { return Math.round(x * 1000) / 1000; }

/* entries: [{itemId, qty, date}] date = 'YYYY-MM-DD' */
function estimateImpact(entries, items) {
  const list = items || ITEMS;
  const byId = {};
  list.forEach(function (i) { byId[i.id] = i; });
  const perCategory = { organik: 0, anorganik: 0, b3: 0, residu: 0 };
  let totalKg = 0, divertedKg = 0, co2 = 0, count = 0;
  for (const e of entries || []) {
    const item = byId[e.itemId];
    if (!item) continue;
    const qty = Math.max(0, Number(e.qty) || 0);
    const kg = item.kg * qty;
    totalKg += kg;
    perCategory[item.category] += kg;
    if (item.category !== 'residu') divertedKg += kg;
    co2 += kg * (CO2_FACTOR[item.material] || 0);
    count += qty;
  }
  return {
    totalKg: round3(totalKg),
    divertedKg: round3(divertedKg),
    co2AvoidedKg: round3(co2),
    diversionRate: totalKg > 0 ? round3(divertedKg / totalKg) : 0,
    perCategory: {
      organik: round3(perCategory.organik),
      anorganik: round3(perCategory.anorganik),
      b3: round3(perCategory.b3),
      residu: round3(perCategory.residu),
    },
    itemCount: count,
  };
}

/* Local-calendar ISO date (YYYY-MM-DD). toISOString() is UTC and shifts the
   day for timezones east of UTC (e.g. Indonesia), so format from local parts. */
function localISO(d) {
  const p = function (n) { return String(n).padStart(2, '0'); };
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

/* Returns 7 buckets (Mon..Sun) of diverted kg for the week containing refDate. */
function weeklyDiverted(entries, refDateISO, items) {
  const ref = new Date(refDateISO + 'T00:00:00');
  const day = (ref.getDay() + 6) % 7; // Mon=0
  const monday = new Date(ref);
  monday.setDate(ref.getDate() - day);
  const buckets = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const iso = localISO(d);
    const dayEntries = (entries || []).filter(function (e) { return e.date === iso; });
    buckets.push({ date: iso, divertedKg: estimateImpact(dayEntries, items).divertedKg });
  }
  return buckets;
}

const api = {
  CATEGORIES: CATEGORIES,
  CO2_FACTOR: CO2_FACTOR,
  ITEMS: ITEMS,
  normalize: normalize,
  levenshtein: levenshtein,
  searchItems: searchItems,
  classify: classify,
  estimateImpact: estimateImpact,
  weeklyDiverted: weeklyDiverted,
};

if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.SortWise = api;
