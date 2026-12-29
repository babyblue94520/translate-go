// 伺服器端渲染沒有 window，由 Node 執行：node --test src/spec/ssr.test.mjs
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { build } from 'esbuild';

const { outputFiles } = await build({
  entryPoints: ['src/translate-go/lib.ts'],
  tsconfig: 'src/translate-go/tsconfig.go.json',
  bundle: true, format: 'esm', write: false
});
const code = 'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64');

let count = 0;
/** 每次都重新執行模組 */
const load = () => import(`${code}#${count++}`);

beforeEach(() => {
  for (const name of ['window', 'document', 'navigator', 'MutationObserver', '__translateGO', 'getTranslateGO']) {
    delete globalThis[name];
  }
});

test('translates without browser globals', async () => {
  const { getTranslateGO, TranslateEvent } = await load();
  const go = getTranslateGO();
  assert.equal(getTranslateGO(), go);

  let changed = 0;
  go.addEventListener(TranslateEvent.LanguageChanged, () => changed++);
  go.loadAll({ 'en': { Hi: 'Hi {name}' }, 'zh-TW': { Hi: '{name} 您好' } });
  go.translate('zh-TW');
  assert.equal(changed, 1);
  assert.equal(go.get('{Hi}', { name: 'Clare' }), 'Clare 您好');
  assert.equal(go.get('{Hi}', { name: 'Clare' }, 'en'), 'Hi Clare');

  go.load('en', { OnlyEn: 'only-en' });
  go.setFallbackLanguage('en');
  assert.equal(go.get('{OnlyEn}'), 'only-en');

  go.start();
  assert.equal(go.isScanning(), false);
  go.stop();
  go.removeLanguage('zh-TW');
  assert.equal(go.getLanguage(), 'en');
});

test('does not scan a server document without MutationObserver', async () => {
  globalThis.window = globalThis;
  globalThis.document = {};
  const { getTranslateGO } = await load();
  const go = getTranslateGO();
  go.load('en', { A: 'a' });
  go.translate('en');
  assert.equal(go.get('{A}'), 'a');
  assert.equal(go.isScanning(), false);
});
