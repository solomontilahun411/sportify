import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatCorsOrigins,
  getInstallUiMode,
  isIosDevice,
  normalizeApiBaseUrl,
} from './pwaLogic.ts';

test('isIosDevice detects iPhone, iPad, and iPod user agents only', () => {
  assert.equal(isIosDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'), true);
  assert.equal(isIosDevice('Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X)'), true);
  assert.equal(isIosDevice('Mozilla/5.0 (Linux; Android 14; Pixel 8)'), false);
  assert.equal(isIosDevice('Mozilla/5.0 (X11; Linux x86_64) Chrome/130.0'), false);
});

test('getInstallUiMode prioritizes standalone hidden, then prompt, then ios', () => {
  assert.equal(
    getInstallUiMode({ isInstalled: true, hasDeferredPrompt: true, isIOS: true }),
    'hidden'
  );
  assert.equal(
    getInstallUiMode({ isInstalled: false, hasDeferredPrompt: true, isIOS: true }),
    'prompt'
  );
  assert.equal(
    getInstallUiMode({ isInstalled: false, hasDeferredPrompt: false, isIOS: true }),
    'ios'
  );
  assert.equal(
    getInstallUiMode({ isInstalled: false, hasDeferredPrompt: false, isIOS: false }),
    'hidden'
  );
});

test('normalizeApiBaseUrl trims slashes and appends /api for bare Render origins', () => {
  assert.equal(normalizeApiBaseUrl(''), '');
  assert.equal(normalizeApiBaseUrl('   '), '');
  assert.equal(
    normalizeApiBaseUrl('https://sportify-api.onrender.com/'),
    'https://sportify-api.onrender.com/api'
  );
  assert.equal(
    normalizeApiBaseUrl('https://sportify-api.onrender.com/api///'),
    'https://sportify-api.onrender.com/api'
  );
  assert.equal(
    normalizeApiBaseUrl('http://localhost:8000/api'),
    'http://localhost:8000/api'
  );
});

test('formatCorsOrigins deduplicates and strips trailing slashes', () => {
  assert.deepEqual(
    formatCorsOrigins(
      'https://sportify-eosin-five.vercel.app/, http://localhost:3000, https://sportify-eosin-five.vercel.app'
    ),
    ['https://sportify-eosin-five.vercel.app', 'http://localhost:3000']
  );
});
