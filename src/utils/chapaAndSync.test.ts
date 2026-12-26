import assert from 'node:assert/strict';
import test from 'node:test';
import { isAllowedChapaCheckoutUrl } from './paymentGuards';

test('isAllowedChapaCheckoutUrl accepts official HTTPS Chapa checkout URLs', () => {
  assert.equal(isAllowedChapaCheckoutUrl('https://checkout.chapa.co/checkout/payment/abc123'), true);
  assert.equal(isAllowedChapaCheckoutUrl('https://api.chapa.co/v1/hosted/pay'), true);
});

test('isAllowedChapaCheckoutUrl blocks insecure, non-HTTP, and lookalike URLs', () => {
  assert.equal(isAllowedChapaCheckoutUrl('http://checkout.chapa.co/checkout/payment/abc'), false);
  assert.equal(isAllowedChapaCheckoutUrl('javascript:alert(1)'), false);
  assert.equal(isAllowedChapaCheckoutUrl('https://chapa.co.evil.com/pay'), false);
  assert.equal(isAllowedChapaCheckoutUrl('https://evilchapa.co/pay'), false);
  assert.equal(isAllowedChapaCheckoutUrl('not-a-url'), false);
});
