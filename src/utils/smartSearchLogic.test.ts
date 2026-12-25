import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addRecentSearch,
  MAX_RECENT_SEARCHES,
  POPULAR_SEARCH_TERMS,
  removeRecentSearch,
  sanitizeRecentSearches,
} from './smartSearchLogic';

test('addRecentSearch ignores short terms, deduplicates case-insensitively, and caps length', () => {
  assert.deepEqual(addRecentSearch([], 'a'), []);
  assert.deepEqual(addRecentSearch([], '   '), []);

  let list = addRecentSearch([], 'Carbon');
  list = addRecentSearch(list, 'Hoodie');
  list = addRecentSearch(list, 'carbon  ');
  assert.deepEqual(list, ['carbon', 'Hoodie']);

  for (let i = 0; i < 10; i += 1) {
    list = addRecentSearch(list, `term ${i}`);
  }
  assert.equal(list.length, MAX_RECENT_SEARCHES);
  assert.equal(list[0], 'term 9');
});

test('removeRecentSearch and sanitizeRecentSearches handle invalid inputs cleanly', () => {
  assert.deepEqual(removeRecentSearch(['Carbon', 'Trail', 'Hoodie'], 'trail'), [
    'Carbon',
    'Hoodie',
  ]);
  assert.deepEqual(sanitizeRecentSearches(null), []);
  assert.deepEqual(sanitizeRecentSearches(['  Black ', 'x', 42, 'BLACK', 'Running']), [
    'Black',
    'Running',
  ]);
  assert.ok(POPULAR_SEARCH_TERMS.length >= 4);
});
