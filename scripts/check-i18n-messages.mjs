import assert from 'node:assert/strict';
import fs from 'node:fs';
import { prepareMessages } from '../src/i18n/prepareMessages.js';

const hasPlaceholder = /\{[A-Za-z_][A-Za-z0-9_]*\}/;
const placeholder = /\{([A-Za-z_][A-Za-z0-9_]*)\}/g;
const locales = ['zh-Hans', 'zh-Hant', 'en'];

for (const locale of locales) {
  const raw = JSON.parse(fs.readFileSync(new URL(`../src/locale/${locale}.json`, import.meta.url), 'utf8'));
  const messages = prepareMessages(raw);
  let placeholderMessages = 0;
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value !== 'string' || !hasPlaceholder.test(value)) continue;
    placeholderMessages += 1;
    assert.equal(typeof messages[key], 'function', `${locale} placeholder message must be a function: ${key}`);
    const names = [...value.matchAll(placeholder)].map(match => match[1]);
    const sample = Object.fromEntries(names.map((name, index) => [name, index === 0 ? '1,234' : '7']));
    const actual = messages[key]({ named: name => sample[name] });
    assert.ok(actual.includes('1,234'), `${locale} interpolation lost numeric value: ${key}`);
    assert.ok(!actual.includes('{'), `${locale} interpolation left a placeholder: ${key}`);
  }
  assert.ok(placeholderMessages > 0, `${locale} should contain placeholder messages`);
  for (const key of Object.keys(raw)) {
    if (typeof raw[key] === 'string' && hasPlaceholder.test(raw[key])) {
      assert.equal(typeof messages[key], 'function', `${locale} string interpolation was not converted: ${key}`);
    }
  }
}

const zhHans = prepareMessages(JSON.parse(fs.readFileSync(new URL('../src/locale/zh-Hans.json', import.meta.url), 'utf8')));
const en = prepareMessages(JSON.parse(fs.readFileSync(new URL('../src/locale/en.json', import.meta.url), 'utf8')));
assert.equal(zhHans['{count} 人']({ named: name => (name === 'count' ? '1,234' : '') }), '1,234 人');
assert.equal(en['{count} 人']({ named: name => (name === 'count' ? '1,234' : '') }), '1,234 people');

console.log('I18N_MESSAGES_FUNCTIONS_TEST=PASS');
