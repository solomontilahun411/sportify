import assert from 'node:assert/strict';
import test from 'node:test';
import {
  answerProductQuestion,
  createProductQuestion,
  deleteProductQuestion,
  getPaymentDisplayLabel,
  isEthiopianPaymentMethod,
  isInternationalPaymentMethod,
  parseCsvList,
  sanitizeImageUrl,
  toggleProductQuestionVisibility,
  validatePaymentReference,
} from './productQaAndPayments';

test('product Q&A supports creation, validation, answering, hiding, and deletion', () => {
  const invalid = createProductQuestion([], {
    productId: 'p1',
    authorName: 'A',
    question: 'Hi?',
  });
  assert.equal(invalid.ok, false);

  const created = createProductQuestion([], {
    productId: 'apex-retro-low',
    authorName: 'Selam',
    authorEmail: 'selam@example.com',
    question: 'Are extra shoelaces included in the box?',
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  const answered = answerProductQuestion(created.questions, created.added.id, 'Yes, white and black laces.');
  assert.equal(answered[0].answer, 'Yes, white and black laces.');
  assert.equal(answered[0].answeredBy, 'SPORTIFY Team');

  const hidden = toggleProductQuestionVisibility(answered, created.added.id);
  assert.equal(hidden[0].isPublished, false);

  const removed = deleteProductQuestion(hidden, created.added.id);
  assert.equal(removed.length, 0);
});

test('sanitizeImageUrl allows safe URLs and blocks script/HTML injection URLs', () => {
  assert.equal(sanitizeImageUrl('https://cdn.example.com/shoe.jpg'), 'https://cdn.example.com/shoe.jpg');
  assert.equal(sanitizeImageUrl('/assets/shoe.png'), '/assets/shoe.png');
  assert.equal(sanitizeImageUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeImageUrl('//evil.example.com/x.png'), null);
  assert.equal(sanitizeImageUrl('data:text/html,<script>alert(1)</script>'), null);
});

test('parseCsvList trims, splits commas/newlines, and deduplicates case-insensitively', () => {
  assert.deepEqual(parseCsvList('40, 41, 42\n41, , 43'), ['40', '41', '42', '43']);
});

test('validatePaymentReference validates Telebirr and CBE Birr transaction IDs', () => {
  assert.deepEqual(validatePaymentReference('cbe_birr', 'ft260123abc99'), {
    ok: true,
    clean: 'FT260123ABC99',
  });
  assert.equal(validatePaymentReference('telebirr', 'bad ref!').ok, false);
  assert.deepEqual(validatePaymentReference('telebirr', ''), { ok: true, clean: '' });
});

test('payment region classifiers and labels separate Ethiopian and International rails', () => {
  assert.equal(isEthiopianPaymentMethod('chapa'), true);
  assert.equal(isEthiopianPaymentMethod('telebirr'), true);
  assert.equal(isEthiopianPaymentMethod('cbe_birr'), true);
  assert.equal(isInternationalPaymentMethod('stripe_sandbox'), true);
  assert.equal(isInternationalPaymentMethod('paypal'), true);
  assert.equal(isInternationalPaymentMethod('telebirr'), false);
  assert.equal(getPaymentDisplayLabel('cbe_birr'), 'CBE Birr / Bank Transfer (ETB)');
  assert.equal(getPaymentDisplayLabel('paypal'), 'PayPal (International)');
});
