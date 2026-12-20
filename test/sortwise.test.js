'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const SW = require('../sortwise-core.js');

test('dataset has at least 60 items', () => {
  assert.ok(SW.ITEMS.length >= 60, 'expected >=60 items, got ' + SW.ITEMS.length);
});

test('every item has a valid category, material and positive weight', () => {
  for (const item of SW.ITEMS) {
    assert.ok(SW.CATEGORIES[item.category], item.id + ' bad category');
    assert.ok(item.material in SW.CO2_FACTOR, item.id + ' bad material');
    assert.ok(item.kg > 0, item.id + ' bad kg');
    assert.ok(item.name_id && item.name_en, item.id + ' missing names');
  }
});

test('item ids are unique', () => {
  const ids = new Set(SW.ITEMS.map((i) => i.id));
  assert.equal(ids.size, SW.ITEMS.length);
});

test('classify: PET bottle is recyclable and diverted', () => {
  const r = SW.classify('botol-pet');
  assert.equal(r.category.id, 'anorganik');
  assert.equal(r.diverted, true);
  assert.ok(r.co2PerItem > 0);
});

test('classify: battery is hazardous B3', () => {
  const r = SW.classify('baterai');
  assert.equal(r.category.id, 'b3');
  assert.equal(r.diverted, true);
});

test('classify: sachet packaging is residual, not diverted', () => {
  const r = SW.classify('kemasan-sachet');
  assert.equal(r.category.id, 'residu');
  assert.equal(r.diverted, false);
  assert.equal(r.co2PerItem, 0);
});

test('classify: unknown id returns null', () => {
  assert.equal(SW.classify('tidak-ada'), null);
});

test('search: Indonesian query finds PET bottle', () => {
  const results = SW.searchItems('botol plastik');
  assert.ok(results.some((i) => i.id === 'botol-pet'));
});

test('search: English query finds battery', () => {
  const results = SW.searchItems('battery');
  assert.ok(results.some((i) => i.id === 'baterai'));
});

test('search: typo-tolerant (levenshtein) finds cardboard', () => {
  const results = SW.searchItems('karduz');
  assert.ok(results.some((i) => i.id === 'kardus'));
});

test('search: empty query returns everything', () => {
  assert.equal(SW.searchItems('').length, SW.ITEMS.length);
});

test('search: nonsense query returns nothing', () => {
  assert.equal(SW.searchItems('xqzwkj').length, 0);
});

test('impact: empty log is all zeros', () => {
  const r = SW.estimateImpact([]);
  assert.equal(r.totalKg, 0);
  assert.equal(r.divertedKg, 0);
  assert.equal(r.co2AvoidedKg, 0);
  assert.equal(r.diversionRate, 0);
});

test('impact: 10 PET bottles = 0.3 kg diverted, 0.45 kg CO2e', () => {
  const r = SW.estimateImpact([{ itemId: 'botol-pet', qty: 10, date: '2026-12-20' }]);
  assert.equal(r.divertedKg, 0.3);
  assert.equal(r.co2AvoidedKg, 0.45);
  assert.equal(r.diversionRate, 1);
  assert.equal(r.itemCount, 10);
});

test('impact: residual lowers diversion rate', () => {
  const r = SW.estimateImpact([
    { itemId: 'botol-pet', qty: 10, date: '2026-12-20' },      // 0.30 kg diverted
    { itemId: 'kemasan-sachet', qty: 60, date: '2026-12-20' }, // 0.30 kg residual
  ]);
  assert.equal(r.totalKg, 0.6);
  assert.equal(r.divertedKg, 0.3);
  assert.equal(r.diversionRate, 0.5);
  assert.equal(r.perCategory.residu, 0.3);
});

test('impact: unknown items and bad quantities are ignored safely', () => {
  const r = SW.estimateImpact([
    { itemId: 'nope', qty: 5, date: '2026-12-20' },
    { itemId: 'botol-pet', qty: -3, date: '2026-12-20' },
  ]);
  assert.equal(r.totalKg, 0);
  assert.equal(r.itemCount, 0);
});

test('impact: aluminium can has higher CO2 factor than glass per kg', () => {
  assert.ok(SW.CO2_FACTOR.aluminium > SW.CO2_FACTOR.glass);
});

test('weekly: returns 7 buckets Mon-Sun with entries on the right day', () => {
  // 2026-12-20 is a Sunday; week Mon 2026-12-14 .. Sun 2026-12-20
  const week = SW.weeklyDiverted(
    [{ itemId: 'botol-pet', qty: 10, date: '2026-12-20' }],
    '2026-12-20'
  );
  assert.equal(week.length, 7);
  assert.equal(week[0].date, '2026-12-14');
  assert.equal(week[6].date, '2026-12-20');
  assert.equal(week[6].divertedKg, 0.3);
  assert.equal(week[0].divertedKg, 0);
});

test('normalize strips case and punctuation', () => {
  assert.equal(SW.normalize('  Botol-Plastik! '), 'botol plastik');
});

test('levenshtein basics', () => {
  assert.equal(SW.levenshtein('kardus', 'kardus'), 0);
  assert.equal(SW.levenshtein('kardus', 'karduz'), 1);
  assert.equal(SW.levenshtein('', 'abc'), 3);
});
