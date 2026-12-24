import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isLanguageCode,
  MAX_COMPARE_ITEMS,
  sanitizeCompareIds,
  toggleCompareId,
  translate,
} from './compareAndI18n';

test('toggleCompareId adds, removes, and enforces max compare limit', () => {
  const r1 = toggleCompareId([], 'p1');
  assert.deepEqual(r1, { ids: ['p1'], action: 'added' });

  const r2 = toggleCompareId(r1.ids, 'p2');
  const r3 = toggleCompareId(r2.ids, 'p3');
  assert.equal(r3.ids.length, MAX_COMPARE_ITEMS);
  assert.equal(r3.action, 'added');

  const r4 = toggleCompareId(r3.ids, 'p4');
  assert.equal(r4.action, 'limit_reached');
  assert.deepEqual(r4.ids, ['p1', 'p2', 'p3']);

  const r5 = toggleCompareId(r3.ids, 'p2');
  assert.equal(r5.action, 'removed');
  assert.deepEqual(r5.ids, ['p1', 'p3']);
});

test('sanitizeCompareIds filters non-strings, blanks, duplicates, and caps length', () => {
  assert.deepEqual(sanitizeCompareIds(['p1', '', 12, 'p1', ' p2 ', 'p3', 'p4']), [
    'p1',
    'p2',
    'p3',
  ]);
  assert.deepEqual(sanitizeCompareIds(null), []);
});

test('isLanguageCode and translate support English and Amharic', () => {
  assert.equal(isLanguageCode('en'), true);
  assert.equal(isLanguageCode('am'), true);
  assert.equal(isLanguageCode('fr'), false);

  assert.equal(translate('en', 'nav.men'), 'Men');
  assert.equal(translate('am', 'nav.men'), 'ወንዶች');
  assert.equal(translate('am', 'card.addToBag'), 'ወደ ቦርሳ ጨምር');
  assert.equal(translate('en', 'compare.title'), 'Product Compare');
});
